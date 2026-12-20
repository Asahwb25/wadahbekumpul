"""Dashboard analitik penjualan UMKM Wadah Berkumpul.

Jalankan dari folder utama proyek:
    streamlit run dashboard/dashboard.py

Data bawaan: struk POS 1 Sep - 9 Nov 2026. Data baru bisa diunggah dari sidebar (workbook POS atau
template data/template_unggah_struk.xlsx), dan semua grafik serta prediksi ikut diperbarui.
"""
import datetime as dt
import io
import os
import sys
import zipfile

import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import numpy as np
import pandas as pd
import seaborn as sns
import streamlit as st
from matplotlib.colors import LinearSegmentedColormap

# Jika file ini dijalankan dengan "python dashboard.py" (misalnya tombol Run di VS Code),
# otomatis dijalankan ulang dengan "streamlit run" agar dashboard terbuka di browser.
if __name__ == '__main__':
    from streamlit import runtime
    if not runtime.exists():
        import subprocess
        print('Membuka dashboard dengan Streamlit... (tekan Ctrl + C untuk berhenti)')
        subprocess.run([sys.executable, '-m', 'streamlit', 'run', os.path.abspath(__file__)])
        sys.exit(0)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
AKAR = os.path.dirname(BASE_DIR)
DATA_DIR = os.path.join(AKAR, 'data')
sys.path.insert(0, AKAR)
from wadah.olah_data import DataTidakValid, kualitas_data, proses_data, simpan_untuk_dashboard  # noqa: E402

st.set_page_config(page_title='Dashboard Wadah Berkumpul', page_icon='☕', layout='wide')

# ----------------------------------------------------------------------------
# Gaya grafik (sama dengan notebook)
# ----------------------------------------------------------------------------
COKLAT, ORANYE, KREM, HIJAU, MERAH, ABU = '#6f4e37', '#e07b39', '#d9c2a7', '#3a8a5c', '#c0392b', '#8c8c8c'
INK, INK_2, GRID, SURFACE = '#1f1b16', '#55504a', '#e6e1d8', '#fcfbf8'
plt.rcParams.update({
    'figure.dpi': 110, 'figure.facecolor': SURFACE, 'axes.facecolor': SURFACE,
    'axes.spines.top': False, 'axes.spines.right': False,
    'axes.edgecolor': '#c9c2b6', 'axes.labelcolor': INK_2,
    'axes.titlesize': 12, 'axes.titleweight': 'bold', 'axes.titlelocation': 'left',
    'xtick.color': INK_2, 'ytick.color': INK_2,
    'axes.grid': True, 'axes.grid.axis': 'y', 'axes.axisbelow': True,
    'grid.color': GRID, 'grid.linewidth': 0.8,
})

URUTAN_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
URUTAN_JAM = list(range(9, 24)) + [0, 1]
URUTAN_KATEGORI = ['Kopi', 'Non-kopi', 'Camilan', 'PlayBox', 'Lainnya']
WARNA_KATEGORI = {'Kopi': COKLAT, 'Non-kopi': ORANYE, 'Camilan': HIJAU, 'PlayBox': '#4a6fa5', 'Lainnya': ABU}
BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']


def angka(x, desimal=0):
    """Format angka gaya Indonesia: 23.637.737 atau 46,9"""
    teks = f'{x:,.{desimal}f}'
    return teks.replace(',', '§').replace('.', ',').replace('§', '.')


def rp(x):
    return f'Rp{angka(x)}' if x >= 0 else f'-Rp{angka(-x)}'


def rp_singkat(x):
    """Rp23,64 jt untuk angka besar agar muat di kartu ringkasan."""
    if abs(x) >= 1e6:
        return f'Rp{angka(x / 1e6, 2)} jt'
    return rp(x)


def persen_ubah(baru, lama):
    if not lama:
        return None
    return f'{angka((baru - lama) / abs(lama) * 100, 1)}%'


def tgl_id(d):
    return f'{d.day} {BULAN_ID[d.month - 1]}'


format_rb = mtick.FuncFormatter(lambda v, _: f'{angka(v / 1000)} rb')


def tampilkan(fig):
    plt.tight_layout()
    st.pyplot(fig)
    plt.close(fig)


# ----------------------------------------------------------------------------
# Data: bawaan atau unggahan
# ----------------------------------------------------------------------------
@st.cache_data
def muat_bawaan():
    item = pd.read_csv(os.path.join(BASE_DIR, 'main_data.csv'), parse_dates=['tanggal'])
    struk = pd.read_csv(os.path.join(BASE_DIR, 'struk_data.csv'), parse_dates=['tanggal'])
    menu = pd.read_csv(os.path.join(BASE_DIR, 'menu_hpp.csv'))
    resep = pd.read_csv(os.path.join(BASE_DIR, 'resep_bahan.csv'))
    return item, struk, menu, resep


class _FileMemori(io.BytesIO):
    def __init__(self, nama, isi):
        super().__init__(isi)
        self.name = nama


@st.cache_data(show_spinner='Mengolah data yang diunggah...')
def olah_unggahan(berkas, pakai_bawaan, bahan_bytes, resep_bytes):
    """berkas: tuple (nama, bytes). Hasil disimpan di cache agar tidak diolah ulang setiap klik."""
    sumber = [os.path.join(DATA_DIR, 'dataset_wadah_berkumpul.xlsx')] if pakai_bawaan else []
    sumber += [_FileMemori(n, b) for n, b in berkas]
    bahan = pd.read_csv(io.BytesIO(bahan_bytes)) if bahan_bytes else None
    resep = pd.read_csv(io.BytesIO(resep_bytes)) if resep_bytes else None
    return proses_data(sumber, DATA_DIR, bahan_df=bahan, resep_df=resep)


def zip_hasil(hasil):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for nama, kunci in [('main_data.csv', 'item'), ('struk_data.csv', 'struk'), ('menu_hpp.csv', 'menu'),
                            ('resep_bahan.csv', 'resep_bahan'), ('ringkasan_harian.csv', 'harian'),
                            ('dataset_jam_ramai.csv', 'dataset_jam')]:
            d = hasil[kunci].copy()
            for k in ('tanggal', 'tanggal_struk'):
                if k in d:
                    d[k] = pd.to_datetime(d[k]).dt.strftime('%Y-%m-%d')
            z.writestr(nama, d.to_csv(index=False))
    return buf.getvalue()


st.sidebar.header('Sumber Data')
sumber_data = st.sidebar.radio('Data yang ditampilkan', ['Data bawaan (1 Sep – 9 Nov 2026)', 'Unggah data baru'],
                               label_visibility='collapsed')
hasil_unggah = None
if sumber_data == 'Unggah data baru':
    with open(os.path.join(DATA_DIR, 'template_unggah_struk.xlsx'), 'rb') as f:
        st.sidebar.download_button('Unduh template Data Struk (.xlsx)', f.read(), 'template_unggah_struk.xlsx')
    unggahan = st.sidebar.file_uploader('Workbook POS atau template Data Struk (.xlsx/.csv)', type=['xlsx', 'csv'],
                                        accept_multiple_files=True,
                                        help='Bisa beberapa file sekaligus. Struk dengan nomor sama diambil dari '
                                             'file yang paling akhir, jadi tidak terhitung ganda.')
    pakai_bawaan = st.sidebar.checkbox('Gabungkan dengan data bawaan', value=True,
                                       help='Centang bila file berisi struk baru (misalnya mulai 10 November).')
    with st.sidebar.expander('Perbarui harga bahan / resep (opsional)'):
        f_bahan = st.file_uploader('bahan_baku.csv', type=['csv'], key='bahan')
        f_resep = st.file_uploader('resep.csv', type=['csv'], key='resep')
    if unggahan or f_bahan or f_resep:
        try:
            hasil_unggah = olah_unggahan(tuple((u.name, u.getvalue()) for u in unggahan),
                                         pakai_bawaan or not unggahan,
                                         f_bahan.getvalue() if f_bahan else None,
                                         f_resep.getvalue() if f_resep else None)
        except (DataTidakValid, ValueError, KeyError) as e:
            st.sidebar.error(f'Data tidak bisa diolah: {e}')
    else:
        st.sidebar.info('Unggah file untuk memperbarui dashboard. Sementara ini dashboard memakai data bawaan.')

if hasil_unggah is not None:
    item, struk = hasil_unggah['item'].copy(), hasil_unggah['struk'].copy()
    menu, resep = hasil_unggah['menu'].copy(), hasil_unggah['resep_bahan'].copy()
    item['tanggal'], struk['tanggal'] = pd.to_datetime(item['tanggal']), pd.to_datetime(struk['tanggal'])
    st.sidebar.success(f"Data unggahan dipakai: {angka(len(struk))} struk, "
                       f"{tgl_id(struk['tanggal'].min())} – {tgl_id(struk['tanggal'].max())} {struk['tanggal'].max().year}.")
    for pesan in hasil_unggah['peringatan']:
        st.sidebar.warning(pesan)
    st.sidebar.download_button('Unduh data hasil olahan (.zip)', zip_hasil(hasil_unggah),
                               'data_wadah_berkumpul_terbaru.zip', mime='application/zip')
    if st.sidebar.button('Simpan permanen sebagai data bawaan dashboard',
                         help='File lama disalin dulu ke dashboard/cadangan/. Prediksi di folder model ikut dilatih ulang.'):
        cadangan = os.path.join(BASE_DIR, 'cadangan', dt.datetime.now().strftime('%Y%m%d_%H%M%S'))
        os.makedirs(cadangan, exist_ok=True)
        for f in ('main_data.csv', 'struk_data.csv', 'menu_hpp.csv', 'resep_bahan.csv'):
            if os.path.exists(os.path.join(BASE_DIR, f)):
                os.replace(os.path.join(BASE_DIR, f), os.path.join(cadangan, f))
        simpan_untuk_dashboard(hasil_unggah, BASE_DIR)
        from wadah.model import latih_semua
        latih_semua(AKAR, simpan=True, hasil_olah=hasil_unggah, verbose=False)
        st.cache_data.clear()
        st.sidebar.success(f'Tersimpan. Data lama ada di dashboard/cadangan/{os.path.basename(cadangan)}.')
else:
    item, struk, menu, resep = muat_bawaan()
DATA_BAWAAN = hasil_unggah is None

# ----------------------------------------------------------------------------
# Sidebar: filter
# ----------------------------------------------------------------------------
st.sidebar.header('Filter Data')
tgl_min, tgl_maks = item['tanggal'].min().date(), item['tanggal'].max().date()
rentang = st.sidebar.date_input('Rentang tanggal (hari operasional)', value=(tgl_min, tgl_maks),
                                min_value=tgl_min, max_value=tgl_maks,
                                help='Hari operasional: transaksi 00.00–05.59 dihitung sebagai malam sebelumnya, '
                                     'karena kedai kadang buka melewati 24.00.')
if not isinstance(rentang, (tuple, list)) or len(rentang) != 2:
    st.sidebar.info('Pilih tanggal awal dan tanggal akhir.')
    st.stop()
awal, akhir = pd.Timestamp(rentang[0]), pd.Timestamp(rentang[1])

kasir_tersedia = sorted(item['kasir'].unique())
kasir_pilihan = st.sidebar.multiselect('Staff / kasir', kasir_tersedia, default=kasir_tersedia)
shift_tersedia = [s for s in ['Pagi', 'Sore'] if s in item['shift'].unique()]
shift_pilihan = st.sidebar.multiselect('Shift', shift_tersedia, default=shift_tersedia,
                                       help='Pagi = transaksi 09.00–17.59 (kedai buka 10.00). '
                                            'Sore = 18.00–tutup, termasuk transaksi 00.00–01.59 (kedai kadang buka melewati 24.00).')

kategori_tersedia = [k for k in URUTAN_KATEGORI if k in item['kategori_label'].unique()]
kategori_pilihan = st.sidebar.multiselect('Kategori menu', kategori_tersedia, default=kategori_tersedia)

menu_tersedia = (menu[menu['kategori_label'].isin(kategori_pilihan)]
                 .sort_values(['kategori_label', 'nama_menu'])['nama_menu'].tolist())
menu_pilihan = st.sidebar.multiselect('Menu', menu_tersedia, default=menu_tersedia,
                                      help='Kosongkan lalu pilih beberapa menu untuk membandingkan menu tertentu.')
st.sidebar.caption('Staf kedai: Galang Abiyu Akmal Sugiyanto (owner), Riyan, Diqy, Nayla. POS baru mencatat '
                   'terminal kasir (Kasir 1-3), belum nama staf. Jam operasional 10.00-24.00.')


def saring(a, b):
    """Data item, basis (semua menu), dan struk untuk rentang tanggal a-b dengan filter sidebar."""
    bs = item[item['tanggal'].between(a, b) & item['kasir'].isin(kasir_pilihan) & item['shift'].isin(shift_pilihan)]
    st_ = struk[struk['tanggal'].between(a, b) & struk['kasir'].isin(kasir_pilihan) & struk['shift'].isin(shift_pilihan)]
    return bs[bs['nama_menu'].isin(menu_pilihan)], bs, st_


item_f, basis, struk_f = saring(awal, akhir)
# Periode pembanding: rentang dengan panjang sama tepat sebelum rentang terpilih
panjang = (akhir - awal).days + 1
item_lalu, basis_lalu, _ = saring(awal - pd.Timedelta(days=panjang), awal - pd.Timedelta(days=1))

# ----------------------------------------------------------------------------
# Header dan ringkasan
# ----------------------------------------------------------------------------
st.title('☕ Dashboard Analitik Wadah Berkumpul')
judul_data = 'Data struk POS 1 September – 9 November 2026' if DATA_BAWAAN else 'Data unggahan terbaru'
st.caption(f'{judul_data} | Tim Data Science Capstone A26-CS095')

if item_f.empty:
    st.warning('Tidak ada data untuk kombinasi filter ini. Ubah rentang tanggal, staff, kategori, atau menu.')
    st.stop()


def ringkasan(it, bs):
    jual = it[it['jenis'] == 'Penjualan']
    hari = bs.loc[bs['jenis'] == 'Penjualan', 'tanggal'].nunique()
    omzet = it['omzet_bersih_rp'].sum()
    omzet_hpp = it.loc[it['hpp_rp'].notna(), 'omzet_bersih_rp'].sum()
    n_struk = jual['no_struk'].nunique()
    return {'omzet': omzet, 'struk': n_struk, 'gelas': it['cup'].sum(), 'laba': it['laba_kotor_rp'].sum(),
            'margin': it['laba_kotor_rp'].sum() / omzet_hpp * 100 if omzet_hpp else None, 'hari': hari,
            'omzet_hari': omzet / hari if hari else 0, 'nilai_struk': jual['omzet_bersih_rp'].sum() / n_struk if n_struk else 0}


r = ringkasan(item_f, basis)
r0 = ringkasan(item_lalu, basis_lalu) if not item_lalu.empty else None
jual = item_f[item_f['jenis'] == 'Penjualan']
hari_op = r['hari']
omzet = r['omzet']
jam_valid = jual[jual['jam_tidak_pasti'] == 0]
jam_puncak = (jam_valid.groupby('jam')['no_struk'].nunique().idxmax() if not jam_valid.empty else None)


def delta(kunci):
    return persen_ubah(r[kunci], r0[kunci]) if r0 and r0[kunci] else None


k1, k2, k3, k4 = st.columns(4)
k1.metric('Omzet bersih', rp_singkat(omzet), delta('omzet'), help=rp(omzet))
k2.metric('Rata-rata omzet per hari beroperasi', rp_singkat(r['omzet_hari']), delta('omzet_hari'))
k3.metric('Laba kotor (omzet - HPP)', rp_singkat(r['laba']), delta('laba'), help=rp(r['laba']))
k4.metric('Margin kotor', f"{angka(r['margin'], 1)}%" if r['margin'] is not None else '-')
k5, k6, k7, k8 = st.columns(4)
k5.metric('Struk penjualan', angka(r['struk']), delta('struk'))
k6.metric('Rata-rata nilai struk', rp(r['nilai_struk']), delta('nilai_struk'))
k7.metric('Gelas terpakai', angka(r['gelas']), delta('gelas'), help=f"{angka(item_f['qty_bersih'].sum())} item terjual")
k8.metric('Jam tersibuk', f'{jam_puncak:02d}.00' if jam_puncak is not None else '-')
teks_banding = (f'Panah hijau/merah membandingkan dengan {panjang} hari sebelumnya '
                f'({tgl_id(awal - pd.Timedelta(days=panjang))} – {tgl_id(awal - pd.Timedelta(days=1))}).'
                if r0 else 'Tidak ada data periode sebelumnya untuk pembanding.')
st.caption(f'{hari_op} hari beroperasi dalam rentang {tgl_id(awal)} – {tgl_id(akhir)} {akhir.year}. '
           f'Omzet sudah dikurangi pengembalian dana. {teks_banding}')

tab1, tab2, tab3, tab4, tab5, tab6, tab7, tab8 = st.tabs([
    'Penjualan Menu', 'Jam & Hari Ramai', 'Margin & Laba', 'Rekomendasi Promo', 'Tren Penjualan',
    'Pemakaian Bahan', 'Prediksi', 'Kualitas Data'])

# ----------------------------------------------------------------------------
# Tab 1: penjualan per menu
# ----------------------------------------------------------------------------
with tab1:
    st.subheader('Menu apa yang paling banyak dan paling sedikit terjual?')
    per_menu = (item_f.groupby(['nama_menu', 'kategori_label'])
                .agg(qty=('qty_bersih', 'sum'), omzet=('omzet_bersih_rp', 'sum')).reset_index()
                .sort_values('qty'))
    kol_a, kol_b = st.columns([3, 2])
    with kol_a:
        fig, ax = plt.subplots(figsize=(7, max(3, 0.32 * len(per_menu) + 1)))
        batang = ax.barh(per_menu['nama_menu'], per_menu['qty'],
                         color=per_menu['kategori_label'].map(WARNA_KATEGORI), height=0.65)
        for b, v in zip(batang, per_menu['qty']):
            ax.text(v + per_menu['qty'].max() * 0.01, b.get_y() + b.get_height() / 2, angka(v),
                    va='center', fontsize=8.5, color=INK)
        ax.set_xlim(0, max(per_menu['qty'].max() * 1.12, 1))
        ax.grid(axis='y', visible=False)
        ax.grid(axis='x', visible=True)
        ax.set_xlabel('Porsi terjual (bersih)')
        ax.set_title('Jumlah terjual per menu')
        tampilkan(fig)
    with kol_b:
        kat = item_f.groupby('kategori_label')['omzet_bersih_rp'].sum()
        kat = kat[kat > 0].reindex([k for k in URUTAN_KATEGORI if k in kat.index])
        if kat.sum() > 0:
            porsi = kat / kat.sum() * 100
            fig, ax = plt.subplots(figsize=(5, 3.4))
            batang = ax.barh(porsi.index[::-1], porsi.values[::-1],
                             color=[WARNA_KATEGORI[k] for k in porsi.index[::-1]], height=0.55)
            for b, v in zip(batang, porsi.values[::-1]):
                ax.text(v + 1, b.get_y() + b.get_height() / 2, f'{angka(v, 1)}%', va='center', fontsize=9)
            ax.set_xlim(0, max(porsi.max() * 1.25, 1))
            ax.xaxis.set_major_formatter(mtick.PercentFormatter(decimals=0))
            ax.grid(axis='y', visible=False)
            ax.grid(axis='x', visible=True)
            ax.set_title('Porsi omzet per kategori')
            tampilkan(fig)
        teratas = per_menu.sort_values('qty', ascending=False)
        st.success(f"**Terlaris:** {', '.join(teratas['nama_menu'].head(3))}")
        st.error(f"**Paling sedikit:** {', '.join(teratas['nama_menu'].tail(3)[::-1])}")
        ps = item_f.loc[item_f['kategori_label'] == 'PlayBox']
        if not ps.empty:
            porsi_ps = f" ({angka(ps['omzet_bersih_rp'].sum() / omzet * 100, 1)}% omzet)" if omzet > 0 else ''
            st.info(f"Kontribusi PlayBox: {angka(ps['qty_bersih'].sum())} jam sewa, "
                    f"{rp(ps['omzet_bersih_rp'].sum())}{porsi_ps}.")

# ----------------------------------------------------------------------------
# Tab 2: jam dan hari ramai
# ----------------------------------------------------------------------------
with tab2:
    st.subheader('Pada hari dan jam berapa penjualan paling ramai?')
    n_jam_ragu = int(struk_f['jam_tidak_pasti'].sum())
    st.caption(f'Rata-rata dihitung per hari beroperasi. {n_jam_ragu} struk berjam tepat 00.00 '
               '(diduga jam bawaan sistem) tidak dipakai pada grafik jam.')
    hari_basis = (basis.loc[basis['jenis'] == 'Penjualan', ['tanggal']].drop_duplicates()
                  .assign(tipe=lambda d: np.where(d['tanggal'].dt.dayofweek >= 5, 'Akhir pekan', 'Hari kerja'),
                          hari=lambda d: d['tanggal'].dt.dayofweek.map(dict(enumerate(URUTAN_HARI)))))
    struk_jam = jam_valid.drop_duplicates('no_struk')[['no_struk', 'tanggal', 'jam']].copy()
    struk_jam['tipe'] = np.where(struk_jam['tanggal'].dt.dayofweek >= 5, 'Akhir pekan', 'Hari kerja')
    struk_jam['hari'] = struk_jam['tanggal'].dt.dayofweek.map(dict(enumerate(URUTAN_HARI)))

    if struk_jam.empty:
        st.info('Tidak ada struk dengan jam yang valid pada filter ini.')
    else:
        n_tipe = hari_basis['tipe'].value_counts()
        pola = (struk_jam.pivot_table(index='jam', columns='tipe', values='no_struk', aggfunc='count')
                .reindex(URUTAN_JAM).fillna(0))
        pola = pola.div(n_tipe.reindex(pola.columns))
        kol_a, kol_b = st.columns([3, 2])
        with kol_a:
            fig, ax = plt.subplots(figsize=(7.5, 4.2))
            x = np.arange(len(URUTAN_JAM))
            for tipe, warna in [('Hari kerja', COKLAT), ('Akhir pekan', ORANYE)]:
                if tipe not in pola.columns:
                    continue
                seri = pola[tipe].values
                ax.plot(x, seri, color=warna, lw=2.4, marker='o', ms=4, label=f'{tipe} ({n_tipe.get(tipe, 0)} hari)')
                j = int(np.argmax(seri))
                ax.annotate(f'{URUTAN_JAM[j]:02d}.00 | {angka(seri[j], 1)}', xy=(j, seri[j]), xytext=(0, 8),
                            textcoords='offset points', ha='center', fontsize=8.5, color=warna, fontweight='bold')
            ax.set_xticks(x)
            ax.set_xticklabels([f'{j:02d}' for j in URUTAN_JAM], fontsize=8.5)
            ax.set_ylim(0, max(pola.max().max() * 1.2, 0.5))
            ax.set_xlabel('Jam (00 dan 01 = lewat tengah malam)')
            ax.set_ylabel('Rata-rata struk per hari')
            ax.grid(axis='x', visible=False)
            ax.set_title('Pola jam ramai')
            ax.legend(frameon=False, loc='upper left', fontsize=9)
            tampilkan(fig)
        with kol_b:
            omzet_hari = (item_f.groupby('tanggal')['omzet_bersih_rp'].sum()
                          .reindex(hari_basis['tanggal']).fillna(0).reset_index())
            omzet_hari['hari'] = omzet_hari['tanggal'].dt.dayofweek.map(dict(enumerate(URUTAN_HARI)))
            rata_hari = omzet_hari.groupby('hari')['omzet_bersih_rp'].mean().reindex(URUTAN_HARI).dropna()
            fig, ax = plt.subplots(figsize=(5, 4.2))
            warna = [ORANYE if h == rata_hari.idxmax() else COKLAT for h in rata_hari.index[::-1]]
            batang = ax.barh(rata_hari.index[::-1], rata_hari.values[::-1], color=warna, height=0.6)
            for b, v in zip(batang, rata_hari.values[::-1]):
                ax.text(v * 1.01, b.get_y() + b.get_height() / 2, f'{angka(v / 1000)} rb', va='center', fontsize=8.5)
            ax.xaxis.set_major_formatter(format_rb)
            ax.set_xlim(0, max(rata_hari.max() * 1.3, 1))
            ax.grid(axis='y', visible=False)
            ax.grid(axis='x', visible=True)
            ax.set_title('Rata-rata omzet per hari')
            tampilkan(fig)

        peta = (struk_jam.pivot_table(index='hari', columns='jam', values='no_struk', aggfunc='count')
                .reindex(index=URUTAN_HARI, columns=URUTAN_JAM).fillna(0))
        peta = peta.div(hari_basis['hari'].value_counts().reindex(URUTAN_HARI), axis=0).dropna(how='all')
        fig, ax = plt.subplots(figsize=(12, 0.45 * len(peta) + 1.2))
        cmap = LinearSegmentedColormap.from_list('kopi', ['#f6efe6', '#c79a6b', '#5a3a22'])
        sns.heatmap(peta, cmap=cmap, annot=True, fmt='.1f', annot_kws={'fontsize': 8}, cbar=False,
                    linewidths=1, linecolor=SURFACE, ax=ax)
        ax.set_xticklabels([f'{j:02d}' for j in URUTAN_JAM], rotation=0)
        ax.set_xlabel('Jam')
        ax.set_ylabel('')
        ax.tick_params(axis='y', rotation=0)
        ax.grid(False)
        ax.set_title('Rata-rata struk per jam dan hari')
        tampilkan(fig)

        shift = (struk_f[struk_f['jenis'] == 'Penjualan'].groupby('shift')
                 .agg(struk=('no_struk', 'count'), omzet=('nominal_bersih_rp', 'sum')))
        if len(shift):
            shift['porsi_omzet'] = shift['omzet'] / shift['omzet'].sum() * 100
            teks = ' | '.join(f"Shift {s}: {angka(v['struk'])} struk, {rp(v['omzet'])} ({angka(v['porsi_omzet'], 1)}% omzet)"
                              for s, v in shift.iterrows())
            st.info(teks)
        lewat = struk_f[(struk_f['jenis'] == 'Penjualan') & (struk_f['jam'] <= 1) & (struk_f['jam_tidak_pasti'] == 0)]
        if len(lewat):
            st.caption(f"{len(lewat)} transaksi terjadi lewat tengah malam (00.01–01.59, terakhir pukul "
                       f"{lewat['waktu'].max()}) senilai {rp(lewat['nominal_bersih_rp'].sum())}, karena kedai kadang "
                       'buka melewati 24.00. Transaksi ini nyata, dihitung di shift Sore, dan masuk ke hari '
                       'operasional sebelumnya (struk Minggu 00.30 dihitung sebagai Sabtu malam).')

# ----------------------------------------------------------------------------
# Tab 3: margin dan laba
# ----------------------------------------------------------------------------
with tab3:
    st.subheader('Menu apa yang menghasilkan margin dan laba paling tinggi?')
    st.caption('HPP per gelas = takaran resep x harga bahan dari catatan owner (record_wadah_berkumpul.xlsx). '
               '12 menu ASLI (sama dengan HPP owner); Americano, Banana Coffe, Butterscotch, Kopi Nakal, Vanilla, '
               'dan camilan masih ESTIMASI. Harga jual mengikuti harga POS: semua minuman Rp15.000, '
               'kecuali Americano Rp12.000 (harga terbaru).')
    laba_menu = (item_f.groupby(['nama_menu', 'kategori_label'])
                 .agg(qty=('qty_bersih', 'sum'), omzet=('omzet_bersih_rp', 'sum'), laba=('laba_kotor_rp', 'sum'))
                 .reset_index()
                 .merge(menu[['nama_menu', 'harga_jual_rp', 'hpp_rp', 'laba_per_porsi_rp', 'margin_pct']], on='nama_menu'))
    laba_menu = laba_menu[laba_menu['hpp_rp'].notna()]       # Item Lainnya: HPP tidak lengkap
    if laba_menu.empty:
        st.info('Menu yang dipilih belum punya HPP lengkap (resep belum diisi), jadi margin belum bisa dihitung.')
    else:
        kol_a, kol_b = st.columns(2)
        with kol_a:
            d = laba_menu.sort_values('margin_pct')
            fig, ax = plt.subplots(figsize=(6.5, max(3, 0.3 * len(d) + 1)))
            ax.barh(d['nama_menu'], d['hpp_rp'], color=KREM, height=0.65, label='HPP bahan')
            ax.barh(d['nama_menu'], d['laba_per_porsi_rp'], left=d['hpp_rp'], color=COKLAT, height=0.65,
                    label='Laba per porsi')
            for i, (_, rr) in enumerate(d.iterrows()):
                ax.text(rr['harga_jual_rp'] + 200, i, f"{angka(rr['margin_pct'])}%", va='center', fontsize=8)
            ax.set_xlim(0, d['harga_jual_rp'].max() * 1.18)
            ax.xaxis.set_major_formatter(mtick.FuncFormatter(lambda v, _: angka(v)))
            ax.grid(axis='y', visible=False)
            ax.grid(axis='x', visible=True)
            ax.set_title('Harga jual = HPP + laba per porsi')
            ax.legend(frameon=False, loc='lower right', fontsize=8.5)
            tampilkan(fig)
        with kol_b:
            d = laba_menu.sort_values('laba')
            fig, ax = plt.subplots(figsize=(6.5, max(3, 0.3 * len(d) + 1)))
            batang = ax.barh(d['nama_menu'], d['laba'], color=d['kategori_label'].map(WARNA_KATEGORI), height=0.65)
            for b, v in zip(batang, d['laba']):
                ax.text(v + d['laba'].max() * 0.01, b.get_y() + b.get_height() / 2, f'{angka(v / 1000)} rb',
                        va='center', fontsize=8)
            ax.set_xlim(min(0, d['laba'].min() * 1.2), max(d['laba'].max() * 1.2, 1))
            ax.xaxis.set_major_formatter(format_rb)
            ax.grid(axis='y', visible=False)
            ax.grid(axis='x', visible=True)
            ax.set_title('Total laba kotor per menu (omzet - HPP bahan)')
            tampilkan(fig)
        tabel = laba_menu.sort_values('laba', ascending=False).rename(columns={
            'nama_menu': 'Menu', 'kategori_label': 'Kategori', 'qty': 'Terjual', 'omzet': 'Omzet (Rp)',
            'laba': 'Laba kotor (Rp)', 'harga_jual_rp': 'Harga (Rp)', 'hpp_rp': 'HPP (Rp)',
            'laba_per_porsi_rp': 'Laba/porsi (Rp)', 'margin_pct': 'Margin (%)'})
        st.dataframe(tabel.round(1), hide_index=True)

# ----------------------------------------------------------------------------
# Tab 4: rekomendasi promo
# ----------------------------------------------------------------------------
with tab4:
    st.subheader('Menu apa yang berpotensi diberi promo?')
    diskon = st.slider('Simulasi diskon (%)', min_value=5, max_value=30, value=10, step=5)
    # Hanya minuman: camilan adalah barang titipan sehingga tidak didiskon
    kandidat = laba_menu[laba_menu['kategori_label'].isin(['Kopi', 'Non-kopi'])].copy()
    if len(kandidat) < 3:
        st.info('Pilih minimal 3 menu minuman (kopi/non-kopi) untuk membuat matriks promo. '
                'Camilan titipan tidak dinilai karena harganya mengikuti penitip.')
    else:
        batas_qty, batas_margin = kandidat['qty'].median(), kandidat['margin_pct'].median()

        def kuadran(rr):
            if rr['qty'] >= batas_qty and rr['margin_pct'] >= batas_margin:
                return 'Andalan (laris & untung)'
            if rr['qty'] < batas_qty and rr['margin_pct'] >= batas_margin:
                return 'Kandidat promo (untung, kurang laku)'
            if rr['qty'] >= batas_qty:
                return 'Laris, margin tipis'
            return 'Perlu evaluasi'

        kandidat['kuadran'] = kandidat.apply(kuadran, axis=1)
        harga_baru = kandidat['harga_jual_rp'] * (1 - diskon / 100)
        laba_baru = harga_baru - kandidat['hpp_rp']
        kandidat['margin_setelah_diskon'] = laba_baru / harga_baru * 100
        kandidat['tambahan_qty_impas'] = np.where(laba_baru > 0,
                                                  (kandidat['laba_per_porsi_rp'] / laba_baru - 1) * 100, np.nan)
        warna_kuadran = {'Andalan (laris & untung)': COKLAT, 'Kandidat promo (untung, kurang laku)': HIJAU,
                         'Laris, margin tipis': ORANYE, 'Perlu evaluasi': ABU}
        kol_a, kol_b = st.columns([3, 2])
        with kol_a:
            fig, ax = plt.subplots(figsize=(7.5, 5))
            for k, g in kandidat.groupby('kuadran'):
                ax.scatter(g['qty'].clip(lower=1), g['margin_pct'], s=80, color=warna_kuadran[k], label=k,
                           edgecolor='white', zorder=3)
                for _, rr in g.iterrows():
                    kiri = rr['nama_menu'] == 'Vanilla'
                    ax.annotate(rr['nama_menu'], (max(rr['qty'], 1), rr['margin_pct']), xytext=(-4 if kiri else 4, 4),
                                textcoords='offset points', fontsize=8, ha='right' if kiri else 'left')
            ax.axvline(max(batas_qty, 1), color=ABU, ls='--', lw=1)
            ax.axhline(batas_margin, color=ABU, ls='--', lw=1)
            ax.set_xscale('log')
            ax.xaxis.set_major_formatter(mtick.FuncFormatter(lambda v, _: angka(v)))
            ax.set_xlabel('Porsi terjual (skala log)')
            ax.set_ylabel('Margin per porsi (%)')
            ax.grid(axis='x', visible=True)
            ax.set_title('Matriks menu: popularitas vs margin')
            ax.legend(frameon=False, fontsize=8, loc='lower left')
            tampilkan(fig)
        with kol_b:
            promo = kandidat[kandidat['kuadran'].str.startswith('Kandidat')].sort_values('margin_pct', ascending=False)
            if promo.empty:
                st.info('Tidak ada menu di kuadran kandidat promo untuk filter ini.')
            else:
                st.markdown(f'**Kandidat promo dengan diskon {diskon}%**')
                for _, rr in promo.iterrows():
                    tepat_batas = abs(rr['margin_pct'] - batas_margin) < 0.05
                    catatan = (' — marginnya tepat di batas median, lebih cocok dimasukkan ke paket bundling '
                               'daripada didiskon' if tepat_batas else '')
                    st.markdown(f"- **{rr['nama_menu']}**: margin {angka(rr['margin_pct'], 1)}% → "
                                f"{angka(rr['margin_setelah_diskon'], 1)}%, perlu penjualan naik "
                                f"{angka(rr['tambahan_qty_impas'], 0)}% agar laba tidak turun{catatan}")
            st.caption(f'Garis putus-putus = median porsi terjual ({angka(batas_qty)} porsi) dan median margin '
                       f'({angka(batas_margin, 1)}%). Jam 10.00–17.00 adalah jam sepi, cocok untuk promo jam '
                       'tertentu. Menu andalan sebaiknya tidak didiskon; pakai sebagai bagian paket bundling.')
        tabel = kandidat.sort_values(['kuadran', 'margin_pct'], ascending=[True, False])[
            ['nama_menu', 'qty', 'harga_jual_rp', 'hpp_rp', 'margin_pct', 'kuadran', 'margin_setelah_diskon',
             'tambahan_qty_impas']].rename(columns={
                 'nama_menu': 'Menu', 'qty': 'Terjual', 'harga_jual_rp': 'Harga (Rp)', 'hpp_rp': 'HPP (Rp)',
                 'margin_pct': 'Margin (%)', 'kuadran': 'Kuadran',
                 'margin_setelah_diskon': f'Margin diskon {diskon}% (%)',
                 'tambahan_qty_impas': 'Kenaikan qty untuk impas (%)'})
        st.dataframe(tabel.round(1), hide_index=True)
        st.caption('Tambahan di luar menu: shot Rp5.000 (HPP Rp3.510, laba Rp1.490) dan sirup Rp3.000 '
                   '(HPP Rp1.500, laba Rp1.500). Keduanya menambah laba sekitar Rp1.500 per tambahan.')

# ----------------------------------------------------------------------------
# Tab 5: tren penjualan
# ----------------------------------------------------------------------------
with tab5:
    st.subheader('Bagaimana perkembangan penjualan dari waktu ke waktu?')
    kalender = pd.date_range(awal, akhir)
    harian = item_f.groupby('tanggal')['omzet_bersih_rp'].sum().reindex(kalender, fill_value=0)
    beroperasi = pd.Series(kalender.isin(basis.loc[basis['jenis'] == 'Penjualan', 'tanggal'].unique()), index=kalender)
    rata7 = harian.where(beroperasi).rolling(7, min_periods=3).mean()

    fig, ax = plt.subplots(figsize=(12, 4.3))
    ax.bar(harian.index, harian.values, color=np.where(beroperasi, KREM, '#f0d0cc'), width=0.8, label='Omzet harian')
    ax.plot(rata7.index, rata7.values, color=COKLAT, lw=2.3, label='Rata-rata 7 hari beroperasi')
    kosong = harian.index[~beroperasi.values]
    if len(kosong):
        ax.scatter(kosong, np.full(len(kosong), max(harian.max(), 1) * 0.015), marker='x', color=MERAH, s=28,
                   label='Tanpa transaksi', zorder=3)
    ax.yaxis.set_major_formatter(format_rb)
    ax.grid(axis='x', visible=False)
    ax.set_title('Omzet harian')
    ax.legend(frameon=False, loc='upper right', fontsize=9)
    tampilkan(fig)

    mingguan = pd.DataFrame({'omzet': harian, 'hari_op': beroperasi.astype(int)})
    mingguan['minggu'] = mingguan.index - pd.to_timedelta(mingguan.index.dayofweek, unit='D')
    mingguan = mingguan.groupby('minggu').agg(omzet=('omzet', 'sum'), hari_op=('hari_op', 'sum'))
    kol_a, kol_b = st.columns([3, 1])
    with kol_a:
        fig, ax = plt.subplots(figsize=(9, 3.6))
        label = [tgl_id(max(d, awal)) for d in mingguan.index]
        batang = ax.bar(label, mingguan['omzet'], color=COKLAT, width=0.6)
        for b, (_, rr) in zip(batang, mingguan.iterrows()):
            ax.text(b.get_x() + b.get_width() / 2, rr['omzet'] + mingguan['omzet'].max() * 0.02,
                    f"{angka(rr['omzet'] / 1e6, 2)} jt\n{int(rr['hari_op'])} hari", ha='center', fontsize=8)
        ax.set_ylim(0, max(mingguan['omzet'].max() * 1.25, 1))
        ax.yaxis.set_major_formatter(format_rb)
        ax.tick_params(axis='x', labelsize=8.5)
        ax.grid(axis='x', visible=False)
        ax.set_title('Omzet mingguan (minggu mulai Senin)')
        tampilkan(fig)
    with kol_b:
        bulanan = pd.DataFrame({'omzet': harian, 'op': beroperasi.astype(int)})
        bulanan = bulanan.groupby(bulanan.index.to_period('M')).agg(omzet=('omzet', 'sum'), hari=('op', 'sum'))
        for periode, rr in bulanan.iterrows():
            per_hari = rr['omzet'] / rr['hari'] if rr['hari'] else 0
            st.metric(f"{BULAN_ID[periode.month - 1]} {periode.year} ({int(rr['hari'])} hari beroperasi)",
                      rp_singkat(rr['omzet']), help=rp(rr['omzet']))
            st.caption(f'Rata-rata {rp(per_hari)} per hari beroperasi')
    if DATA_BAWAAN:
        st.caption('Sejak 9 Oktober banyak pesanan diinput dalam satu struk dan 1–7 November tidak ada transaksi. '
                   'Penurunan omzet perlu dibaca bersama masalah pencatatan ini (lihat tab Kualitas Data). '
                   'Lonjakan 10 Oktober berasal dari satu struk Rp1.320.000.')

# ----------------------------------------------------------------------------
# Tab 6: pemakaian bahan
# ----------------------------------------------------------------------------
with tab6:
    st.subheader('Berapa banyak bahan baku yang terpakai?')
    st.caption('Pemakaian teoretis = porsi terjual x takaran resep, bukan stok gudang. '
               'Berguna untuk memperkirakan kebutuhan belanja dan menggantikan hitungan gelas manual.')
    g1, g2, g3 = st.columns(3)
    g1.metric('Gelas cup + tutup terpakai', f"{angka(item_f['cup'].sum())} pcs")
    g2.metric('Rata-rata gelas per hari', angka(item_f['cup'].sum() / max(hari_op, 1), 1))
    g3.metric('Estimasi biaya bahan', rp_singkat(item_f['hpp_total_rp'].sum()), help=rp(item_f['hpp_total_rp'].sum()))
    qty_menu = item_f.groupby('id_menu')['qty_bersih'].sum().rename('qty').reset_index()
    pakai = qty_menu.merge(resep, on='id_menu')
    pakai['jumlah'] = pakai['qty'] * pakai['takaran_per_porsi']
    pakai['biaya'] = pakai['qty'] * pakai['biaya_rp']
    bahan = (pakai.groupby(['nama_bahan', 'satuan_pakai']).agg(jumlah=('jumlah', 'sum'), biaya=('biaya', 'sum'))
             .reset_index().sort_values('biaya'))
    konversi = {'gram': ('kg', 1000), 'ml': ('liter', 1000)}
    bahan['satuan'] = bahan['satuan_pakai'].map(lambda s: konversi.get(s, (s, 1))[0])
    bahan['jumlah_tampil'] = bahan.apply(lambda rr: rr['jumlah'] / konversi.get(rr['satuan_pakai'], ('', 1))[1], axis=1)
    bahan['per_hari'] = bahan['jumlah_tampil'] / max(hari_op, 1)

    if bahan.empty:
        st.info('Menu yang dipilih tidak memakai bahan baku (misalnya sewa PlayBox) atau resepnya belum diisi.')
    else:
        fig, ax = plt.subplots(figsize=(11, max(3, 0.28 * len(bahan) + 1)))
        batang = ax.barh(bahan['nama_bahan'], bahan['biaya'], color=COKLAT, height=0.65)
        for b, (_, rr) in zip(batang, bahan.iterrows()):
            ax.text(rr['biaya'] + bahan['biaya'].max() * 0.01, b.get_y() + b.get_height() / 2,
                    f"{rp(rr['biaya'])} | {angka(rr['jumlah_tampil'], 1)} {rr['satuan']}", va='center', fontsize=8)
        ax.set_xlim(0, max(bahan['biaya'].max() * 1.3, 1))
        ax.xaxis.set_major_formatter(format_rb)
        ax.grid(axis='y', visible=False)
        ax.grid(axis='x', visible=True)
        ax.set_xlabel('Estimasi biaya bahan')
        ax.set_title('Pemakaian dan biaya bahan baku (label = biaya | jumlah terpakai)')
        tampilkan(fig)
        tabel = bahan.sort_values('biaya', ascending=False)[['nama_bahan', 'jumlah_tampil', 'satuan', 'per_hari', 'biaya']]
        tabel = tabel.rename(columns={'nama_bahan': 'Bahan', 'jumlah_tampil': 'Total terpakai', 'satuan': 'Satuan',
                                      'per_hari': 'Rata-rata per hari beroperasi', 'biaya': 'Estimasi biaya (Rp)'})
        st.dataframe(tabel.round(2), hide_index=True)

# ----------------------------------------------------------------------------
# Tab 7: prediksi (model dari notebook_model.ipynb)
# ----------------------------------------------------------------------------
@st.cache_data
def muat_prediksi_tersimpan():
    mdir = os.path.join(AKAR, 'model')
    try:
        pj = pd.read_csv(os.path.join(mdir, 'prediksi_jam_7hari.csv'), parse_dates=['tanggal'])
        ph = pd.read_csv(os.path.join(mdir, 'prediksi_harian_7hari.csv'), parse_dates=['tanggal'])
        mt = pd.read_csv(os.path.join(mdir, 'metrik_model.csv'))
        return pj, ph, mt
    except FileNotFoundError:
        return None


@st.cache_data(show_spinner='Melatih ulang model dengan data terbaru (sekitar 15 detik)...')
def latih_ulang(_hasil, kunci):
    from wadah.model import latih_semua
    h = latih_semua(AKAR, simpan=False, hasil_olah=_hasil, verbose=False)
    return h['per_jam'], h['per_hari'], h['metrik']


with tab7:
    st.subheader('Kapan jam ramai dan berapa gelas yang dibutuhkan minggu depan?')
    if hasil_unggah is not None:
        kunci = (len(hasil_unggah['struk']), str(hasil_unggah['struk']['tanggal'].max()),
                 int(hasil_unggah['item']['omzet_bersih_rp'].sum()))
        if st.button('Latih ulang model dengan data unggahan'):
            st.session_state['prediksi_unggahan'] = latih_ulang(hasil_unggah, kunci)
        pred = st.session_state.get('prediksi_unggahan')
        if pred is None:
            st.info('Klik tombol di atas agar prediksi dihitung dari data unggahan. Sementara ini ditampilkan '
                    'prediksi dari data bawaan.')
            pred = muat_prediksi_tersimpan()
    else:
        pred = muat_prediksi_tersimpan()

    if pred is None:
        st.warning('File prediksi belum ada. Jalankan notebook_model.ipynb atau `python -m wadah.model` terlebih dahulu.')
    else:
        pj, ph, mt = pred
        pj, ph = pj.copy(), ph.copy()
        pj['tanggal'], ph['tanggal'] = pd.to_datetime(pj['tanggal']), pd.to_datetime(ph['tanggal'])
        pilihan = st.radio('Skenario', ['Pencatatan normal', 'Data terkini'], horizontal=True,
                           help='Data terkini: memakai pola sampai hari terakhir, ikut terpengaruh pesanan yang '
                                'digabung dalam satu struk sejak 9 Okt. Pencatatan normal: memakai pola 1 Sep–8 Okt, '
                                'saat satu pesanan = satu struk.')
        basis_pred = 'pencatatan_normal' if pilihan == 'Pencatatan normal' else 'terkini'
        pj, ph = pj[pj['basis'] == basis_pred], ph[ph['basis'] == basis_pred]

        p1, p2, p3 = st.columns(3)
        p1.metric('Perkiraan gelas 7 hari', f"{angka(ph['prediksi_gelas'].sum())} gelas",
                  help='Total seminggu lebih bisa diandalkan daripada angka per hari.')
        p2.metric('Jam paling sering jadi puncak', f"{int(ph['jam_puncak'].mode().iloc[0]):02d}.00")
        p3.metric('Jam berlabel ramai (7 hari)', angka(int(pj['ramai'].sum())),
                  help='Ramai = model klasifikasi memperkirakan ≥ 3 struk dalam jam itu.')

        peta = (pj.assign(tgl=pj['hari'].str[:3] + ' ' + pj['tanggal'].dt.strftime('%d/%m'))
                .pivot_table(index='tgl', columns='jam', values='prediksi_struk', sort=False)
                .reindex(columns=URUTAN_JAM))
        label = (pj.assign(tgl=pj['hari'].str[:3] + ' ' + pj['tanggal'].dt.strftime('%d/%m'))
                 .pivot_table(index='tgl', columns='jam', values='ramai', sort=False).reindex(columns=URUTAN_JAM))
        anotasi = peta.round(1).astype(str).where(label == 0, peta.round(1).astype(str) + '★')
        fig, ax = plt.subplots(figsize=(12, 0.45 * len(peta) + 1.4))
        cmap = LinearSegmentedColormap.from_list('kopi', ['#f6efe6', '#c79a6b', '#5a3a22'])
        sns.heatmap(peta, cmap=cmap, annot=anotasi, fmt='', annot_kws={'fontsize': 8}, cbar=False, vmin=0,
                    linewidths=1, linecolor=SURFACE, ax=ax)
        ax.set_xticklabels([f'{j:02d}' for j in URUTAN_JAM], rotation=0)
        ax.set_xlabel('Jam')
        ax.set_ylabel('')
        ax.tick_params(axis='y', rotation=0)
        ax.grid(False)
        ax.set_title('Prediksi jumlah struk per jam (★ = diprediksi ramai, siapkan staf tambahan)')
        tampilkan(fig)
        st.caption('Angka di kotak = perkiraan jumlah struk dari model regresi. ★ = model klasifikasi memperkirakan '
                   'peluang jam itu ramai (≥ 3 struk) cukup tinggi. Kedua model dilatih terpisah, jadi sesekali '
                   'jam berangka di bawah 3 tetap diberi ★ sebagai peringatan dini.')

        kolom_bahan = [c for c in ph.columns if c.startswith('perkiraan_')]
        tampil = ph[['tanggal', 'hari', 'prediksi_gelas', 'prediksi_struk_harian', 'jam_puncak', 'jumlah_jam_ramai']
                    + kolom_bahan].copy()
        tampil['tanggal'] = tampil['tanggal'].dt.strftime('%d-%m-%Y')
        tampil['jam_puncak'] = tampil['jam_puncak'].map(lambda j: f'{int(j):02d}.00')
        st.dataframe(tampil.rename(columns={
            'tanggal': 'Tanggal', 'hari': 'Hari', 'prediksi_gelas': 'Perkiraan gelas',
            'prediksi_struk_harian': 'Perkiraan struk', 'jam_puncak': 'Jam puncak', 'jumlah_jam_ramai': 'Jam ramai',
            'perkiraan_biji_kopi_gram': 'Biji kopi (g)', 'perkiraan_susu_uht_ml': 'Susu UHT (ml)',
            'perkiraan_krimer_bubuk_gram': 'Krimer (g)'}), hide_index=True)
        if kolom_bahan:
            total = ph[kolom_bahan].sum()
            nama_bahan = {'perkiraan_biji_kopi_gram': 'biji kopi', 'perkiraan_susu_uht_ml': 'susu UHT',
                          'perkiraan_krimer_bubuk_gram': 'krimer bubuk'}
            st.info('Perkiraan belanja 7 hari: '
                    + ', '.join(f"{nama_bahan.get(n, n)} {angka(v / 1000, 1)} {'kg' if n.endswith('gram') else 'liter'}"
                                for n, v in total.items())
                    + f", gelas cup + tutup {angka(ph['prediksi_gelas'].sum())} pcs.")
        with st.expander('Kinerja model di data uji (20 Okt – 9 Nov 2026) dan keterbatasannya'):
            st.dataframe(mt[['tugas', 'model', 'MAE_CV_latih', 'MAE_uji', 'F1_uji', 'Recall_uji', 'PR-AUC_uji']]
                         .round(3), hide_index=True)
            m = mt.set_index(['tugas', 'model'])

            def ambil(tugas, kolom):
                bagian = m.loc[tugas]
                klas = 'Klasifikasi' in tugas
                pilih = bagian[~bagian.index.str.startswith('Baseline')].sort_values(
                    'F1_CV_latih' if klas else 'MAE_CV_latih', ascending=not klas)
                return pilih.index[0], pilih.iloc[0][kolom], bagian

            nr, mae_r, br = ambil('Regresi: struk per jam', 'MAE_uji')
            nk, prauc_k, bk = ambil('Klasifikasi: jam ramai', 'PR-AUC_uji')
            nh, mae_h, bh = ambil('Forecasting: gelas per hari', 'MAE_uji')
            st.markdown(
                f"- **Regresi ({nr})** meleset rata-rata {angka(mae_r, 3)} struk per jam; baseline pola historis "
                f"{angka(br.loc['Baseline: rata-rata historis jam x tipe hari', 'MAE_uji'], 3)}.\n"
                f"- **Klasifikasi jam ramai ({nk})**: PR-AUC {angka(prauc_k, 3)}, dibanding aturan jam 20–23 "
                f"{angka(bk.loc['Baseline: aturan jam 20.00-23.59', 'PR-AUC_uji'], 3)}. Masih sering memberi alarm palsu.\n"
                f"- **Forecasting gelas ({nh})** meleset sekitar {angka(mae_h, 1)} gelas per hari; rata-rata 7 hari "
                f"terakhir {angka(bh.loc['Baseline: rata-rata 7 hari terakhir', 'MAE_uji'], 1)}. Gunakan angka total "
                'seminggu sebagai perkiraan belanja.\n'
                '- Data masih sedikit dan pencatatan menurun sejak 9 Oktober. Latih ulang model setiap minggu '
                'setelah data baru diunggah. Rincian lengkap ada di `notebook_model.ipynb`.')

# ----------------------------------------------------------------------------
# Tab 8: kualitas data
# ----------------------------------------------------------------------------
with tab8:
    st.subheader('Seberapa rapi pencatatan kasir?')
    st.caption('Indikator ini membantu membaca angka di tab lain dengan hati-hati. Pencatatan yang rapi '
               '(satu pesanan = satu struk, input langsung saat transaksi) membuat analisis dan prediksi lebih akurat.')
    kd = kualitas_data(item_f, struk_f)
    kol = st.columns(4)
    for i, (k, v) in enumerate(list(kd.items())[1:]):
        kol[i % 4].metric(k, v)
    s_jual = struk_f[struk_f['jenis'] == 'Penjualan']
    per_hari = s_jual.groupby('tanggal').agg(item=('jumlah_item', 'sum'), struk=('no_struk', 'count'))
    per_hari = per_hari.reindex(pd.date_range(awal, akhir), fill_value=0)
    per_hari['item_per_struk'] = np.where(per_hari['struk'] > 0, per_hari['item'] / per_hari['struk'].replace(0, 1), np.nan)
    fig, ax = plt.subplots(figsize=(12, 3.6))
    warna = np.where(per_hari['item_per_struk'] > 3, MERAH, COKLAT)
    ax.bar(per_hari.index, per_hari['item_per_struk'].fillna(0), color=warna, width=0.8)
    ax.axhline(3, color=ABU, ls='--', lw=1)
    kosong = per_hari.index[per_hari['struk'] == 0]
    if len(kosong):
        ax.scatter(kosong, np.full(len(kosong), 0.1), marker='x', color=MERAH, s=28, label='Tanpa transaksi', zorder=3)
        ax.legend(frameon=False, loc='upper left', fontsize=9)
    ax.set_ylabel('Item per struk')
    ax.grid(axis='x', visible=False)
    ax.set_title('Rata-rata item per struk per hari (merah = > 3, diduga beberapa pesanan digabung)')
    tampilkan(fig)
    if len(kosong):
        st.warning('Tanggal tanpa transaksi: ' + ', '.join(tgl_id(d) for d in kosong)
                   + '. Pastikan apakah kedai tutup atau penjualan lupa diinput.')

# ----------------------------------------------------------------------------
# Tabel data dan sumber
# ----------------------------------------------------------------------------
with st.expander('Lihat data transaksi yang sedang ditampilkan'):
    tampil = item_f[['tanggal', 'tanggal_struk', 'waktu', 'no_struk', 'kasir', 'jenis', 'nama_menu', 'kategori_label', 'qty_bersih',
                     'omzet_bersih_rp', 'hpp_total_rp', 'laba_kotor_rp']].copy()
    tampil['tanggal'] = tampil['tanggal'].dt.strftime('%Y-%m-%d')
    tampil['tanggal_struk'] = pd.to_datetime(tampil['tanggal_struk']).dt.strftime('%Y-%m-%d')
    st.dataframe(tampil.rename(columns={
        'tanggal': 'Hari operasional', 'tanggal_struk': 'Tanggal di struk', 'waktu': 'Jam', 'no_struk': 'No. struk', 'kasir': 'Kasir', 'jenis': 'Jenis',
        'nama_menu': 'Menu', 'kategori_label': 'Kategori', 'qty_bersih': 'Qty', 'omzet_bersih_rp': 'Omzet (Rp)',
        'hpp_total_rp': 'HPP (Rp)', 'laba_kotor_rp': 'Laba kotor (Rp)'}), hide_index=True)
    st.download_button('Unduh data yang sedang ditampilkan (.csv)', tampil.to_csv(index=False),
                       'transaksi_terfilter.csv', mime='text/csv')

st.caption('Sumber data: dataset_wadah_berkumpul.xlsx (sheet Data Struk, Master_Menu_Bersih), serta bahan_baku.csv dan '
           'resep.csv yang disalin dari catatan HPP owner (record_wadah_berkumpul.xlsx). Prediksi dari notebook_model.ipynb.')
