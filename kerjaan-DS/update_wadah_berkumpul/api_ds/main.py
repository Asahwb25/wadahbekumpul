"""API Wadah Berkumpul untuk tim Full-stack (FastAPI).

Menjalankan (dari folder utama proyek):
    pip install fastapi uvicorn
    uvicorn api_ds.main:app --reload --port 8001

Dokumentasi interaktif (bisa dicoba langsung di browser): http://localhost:8001/docs

Semua angka berasal dari file yang sama dengan dashboard (folder dashboard/ dan model/), jadi API,
dashboard, dan notebook selalu konsisten.
"""
import os
import sys
from datetime import date, timedelta
from functools import lru_cache
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, AKAR)
from wadah import fitur as F  # noqa: E402
from wadah.model import muat_paket, prediksi_ke_depan, rasio_bahan_per_gelas  # noqa: E402
from wadah.olah_data import buat_dataset_jam, buat_harian  # noqa: E402

DASH = os.path.join(AKAR, 'dashboard')
MAKS_HARI_KE_DEPAN = 30

app = FastAPI(
    title='API Wadah Berkumpul',
    description='Ringkasan penjualan, HPP & margin menu, rekomendasi promo, dan prediksi jam ramai / kebutuhan gelas '
                'untuk aplikasi web Wadah Berkumpul (Capstone A26-CS095, tim Data Science).',
    version='1.0.0',
)
# Izinkan frontend (React/Vue/Next.js di port lain) memanggil API ini saat pengembangan
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['GET'], allow_headers=['*'])


# ---------------------------------------------------------------------------
# Data dan model (dimuat sekali, lalu disimpan di memori)
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def data():
    item = pd.read_csv(os.path.join(DASH, 'main_data.csv'), parse_dates=['tanggal'])
    struk = pd.read_csv(os.path.join(DASH, 'struk_data.csv'), parse_dates=['tanggal'])
    menu = pd.read_csv(os.path.join(DASH, 'menu_hpp.csv'))
    resep = pd.read_csv(os.path.join(DASH, 'resep_bahan.csv'))
    item_h = item.copy()
    harian = buat_harian(item_h, struk)
    return {'item': item, 'struk': struk, 'menu': menu, 'resep': resep, 'harian': harian,
            'dataset_jam': buat_dataset_jam(struk, harian)}


@lru_cache(maxsize=1)
def paket():
    return muat_paket(AKAR)


def _bersih(df):
    """DataFrame -> list of dict yang aman untuk JSON (tanggal jadi teks, NaN jadi null)."""
    d = df.copy()
    for c in d.columns:
        if pd.api.types.is_datetime64_any_dtype(d[c]):
            d[c] = d[c].dt.strftime('%Y-%m-%d')
    d = d.astype(object).where(pd.notna(d), None)
    return [{k: (v.item() if isinstance(v, np.generic) else v) for k, v in r.items()} for r in d.to_dict('records')]


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------
@app.get('/', summary='Info API')
def info():
    h = data()['harian']
    return {'nama': 'API Wadah Berkumpul', 'dokumentasi': '/docs',
            'data_dari': h['tanggal'].min().strftime('%Y-%m-%d'), 'data_sampai': h['tanggal'].max().strftime('%Y-%m-%d'),
            'endpoint': ['/ringkasan', '/harian', '/menu', '/promo', '/pola-jam', '/prediksi/jam', '/prediksi/mingguan']}


@app.get('/kesehatan', summary='Cek apakah API dan model siap')
def kesehatan():
    p = paket()
    return {'status': 'ok', 'model_regresi': p['regresi']['nama'], 'model_klasifikasi': p['klasifikasi']['nama'],
            'model_harian': p['harian']['nama'], 'model_dilatih_dengan_data_sampai': p['data_sampai']}


@app.get('/ringkasan', summary='Indikator bisnis untuk rentang tanggal')
def ringkasan(mulai: Optional[date] = Query(None, description='YYYY-MM-DD, default awal data'),
              akhir: Optional[date] = Query(None, description='YYYY-MM-DD, default akhir data')):
    d = data()
    item, struk = d['item'], d['struk']
    a = pd.Timestamp(mulai) if mulai else item['tanggal'].min()
    b = pd.Timestamp(akhir) if akhir else item['tanggal'].max()
    it = item[item['tanggal'].between(a, b)]
    st = struk[struk['tanggal'].between(a, b) & (struk['jenis'] == 'Penjualan')]
    if it.empty:
        raise HTTPException(404, 'Tidak ada transaksi pada rentang tanggal ini.')
    omzet = int(it['omzet_bersih_rp'].sum())
    hari = int(st['tanggal'].nunique())
    omzet_hpp = it.loc[it['hpp_rp'].notna(), 'omzet_bersih_rp'].sum()
    per_menu = it.groupby('nama_menu')['qty_bersih'].sum().sort_values(ascending=False)
    jam = st[st['jam_tidak_pasti'] == 0].groupby('jam').size()
    return {
        'mulai': a.strftime('%Y-%m-%d'), 'akhir': b.strftime('%Y-%m-%d'), 'hari_beroperasi': hari,
        'omzet_bersih_rp': omzet, 'rata_omzet_per_hari_rp': round(omzet / hari) if hari else 0,
        'struk_penjualan': int(len(st)), 'item_terjual': int(it['qty_bersih'].sum()), 'gelas': int(it['cup'].sum()),
        'laba_kotor_rp': round(float(it['laba_kotor_rp'].sum())),
        'margin_kotor_pct': round(float(it['laba_kotor_rp'].sum() / omzet_hpp * 100), 1) if omzet_hpp else None,
        'jam_tersibuk': int(jam.idxmax()) if len(jam) else None,
        'menu_terlaris': per_menu.head(3).index.tolist(),
        'porsi_omzet_shift_pct': (st.groupby('shift')['nominal_bersih_rp'].sum() / st['nominal_bersih_rp'].sum() * 100)
        .round(1).to_dict(),
    }


@app.get('/harian', summary='Omzet, struk, dan gelas per tanggal (termasuk hari tanpa transaksi)')
def harian(mulai: Optional[date] = None, akhir: Optional[date] = None):
    h = data()['harian']
    if mulai:
        h = h[h['tanggal'] >= pd.Timestamp(mulai)]
    if akhir:
        h = h[h['tanggal'] <= pd.Timestamp(akhir)]
    return _bersih(h)


@app.get('/menu', summary='Harga jual, HPP, laba, dan margin per menu')
def menu(kategori: Optional[str] = Query(None, description='Kopi, Non-kopi, Camilan, PlayBox, Lainnya')):
    m = data()['menu']
    if kategori:
        m = m[m['kategori_label'].str.lower() == kategori.lower()]
    return _bersih(m)


@app.get('/promo', summary='Matriks menu (popularitas x margin) dan simulasi diskon')
def promo(diskon: float = Query(10, ge=0, lt=100, description='Persen diskon yang disimulasikan')):
    d = data()
    qty = d['item'].groupby('id_menu')['qty_bersih'].sum().rename('qty').reset_index()
    m = d['menu'].merge(qty, on='id_menu')
    m = m[m['kategori_label'].isin(['Kopi', 'Non-kopi']) & m['hpp_rp'].notna()].copy()
    bq, bm = m['qty'].median(), m['margin_pct'].median()
    m['kuadran'] = np.select([(m['qty'] >= bq) & (m['margin_pct'] >= bm), (m['qty'] < bq) & (m['margin_pct'] >= bm),
                              m['qty'] >= bq], ['Andalan', 'Kandidat promo', 'Laris, margin tipis'], 'Perlu evaluasi')
    harga = m['harga_jual_rp'] * (1 - diskon / 100)
    laba = harga - m['hpp_rp']
    m['margin_setelah_diskon_pct'] = (laba / harga * 100).round(1)
    m['kenaikan_qty_impas_pct'] = np.where(laba > 0, ((m['laba_per_porsi_rp'] / laba - 1) * 100).round(1), None)
    m['tepat_di_batas_median'] = (m['margin_pct'] - bm).abs() < 0.05
    kolom = ['nama_menu', 'kategori_label', 'qty', 'harga_jual_rp', 'hpp_rp', 'margin_pct', 'kuadran',
             'margin_setelah_diskon_pct', 'kenaikan_qty_impas_pct', 'tepat_di_batas_median']
    return {'diskon_pct': diskon, 'batas_median_qty': float(bq), 'batas_median_margin_pct': round(float(bm), 2),
            'catatan': 'Menu kandidat promo yang marginnya tepat di batas median (tepat_di_batas_median=true) '
                       'lebih cocok dimasukkan ke paket bundling daripada didiskon.',
            'menu': _bersih(m.sort_values(['kuadran', 'margin_pct'], ascending=[True, False])[kolom])}


@app.get('/pola-jam', summary='Rata-rata struk per jam per hari beroperasi (data historis)')
def pola_jam():
    dj = data()['dataset_jam']
    g = dj.groupby(['is_weekend', 'jam'])['jumlah_struk'].mean().round(3).reset_index()
    g['tipe_hari'] = np.where(g['is_weekend'] == 1, 'Akhir pekan', 'Hari kerja')
    return _bersih(g[['tipe_hari', 'jam', 'jumlah_struk']].rename(columns={'jumlah_struk': 'rata_struk'}))


def _prediksi(tanggal_list, basis):
    d = data()
    rasio = rasio_bahan_per_gelas(d['item'], d['resep'])
    return prediksi_ke_depan(paket(), d['dataset_jam'], d['harian'], tanggal_list, rasio, basis=basis)


def _cek_basis(basis):
    if basis not in ('terkini', 'pencatatan_normal'):
        raise HTTPException(422, "basis harus 'terkini' atau 'pencatatan_normal'.")


@app.get('/prediksi/jam', summary='Prediksi struk per jam dan peluang ramai untuk satu tanggal')
def prediksi_jam(tanggal: date = Query(..., description='Tanggal setelah data terakhir, YYYY-MM-DD'),
                 basis: str = Query('pencatatan_normal', description="'terkini' atau 'pencatatan_normal'")):
    _cek_basis(basis)
    akhir = data()['harian']['tanggal'].max().date()
    if not akhir < tanggal <= akhir + timedelta(days=MAKS_HARI_KE_DEPAN):
        raise HTTPException(422, f'Tanggal harus antara {akhir + timedelta(days=1)} dan '
                                 f'{akhir + timedelta(days=MAKS_HARI_KE_DEPAN)} (maksimal {MAKS_HARI_KE_DEPAN} hari setelah data terakhir).')
    per_jam, per_hari = _prediksi([pd.Timestamp(tanggal)], basis)
    h = _bersih(per_hari)[0]
    h['per_jam'] = _bersih(per_jam.drop(columns=['basis', 'tanggal', 'hari']))
    return h


@app.get('/prediksi/mingguan', summary='Prediksi 7 hari setelah data terakhir (gelas, jam puncak, bahan)')
def prediksi_mingguan(basis: str = Query('pencatatan_normal', description="'terkini' atau 'pencatatan_normal'"),
                      hari: int = Query(7, ge=1, le=MAKS_HARI_KE_DEPAN)):
    _cek_basis(basis)
    akhir = data()['harian']['tanggal'].max()
    tanggal = pd.date_range(akhir + pd.Timedelta(days=1), periods=hari)
    per_jam, per_hari = _prediksi(tanggal, basis)
    return {'basis': basis, 'ambang_ramai_struk_per_jam': F.AMBANG_RAMAI,
            'total_gelas': round(float(per_hari['prediksi_gelas'].sum()), 1),
            'harian': _bersih(per_hari.drop(columns='basis')),
            'jam_ramai': _bersih(per_jam.loc[per_jam['ramai'] == 1, ['tanggal', 'hari', 'jam', 'prediksi_struk',
                                                                       'peluang_ramai']])}
