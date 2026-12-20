# Panduan Penggunaan Data untuk Tim Gen AI, Back End, dan Full-stack

Folder ini berisi hasil analisis tim Data Science yang siap dipakai tim lain. Arti setiap kolom ada di `../kamus_data.md`.

**Format umum semua CSV:** pemisah koma, desimal titik, tanggal `YYYY-MM-DD`, jam `HH:MM`, uang dalam rupiah (angka bulat tanpa titik ribuan), encoding UTF-8.

**Sebelum memakai data**, pastikan data sudah lolos pemeriksaan: buka `laporan_cek_data.csv` (semua baris kolom `lolos` harus `True`), atau jalankan `python -m wadah.cek_data` dari folder utama proyek.

---

## 1. Tim Gen AI

### Tugas 3: Model prediksi jam ramai

| Pakai file | Kenapa |
|---|---|
| `dataset_jam_ramai_fitur.csv` | **Disarankan.** Sudah berisi 10 fitur tanpa kebocoran, label `ramai`, kolom `split`, dan `boleh_latih` |
| `dataset_jam_ramai.csv` | Bila ingin membuat fitur sendiri dari awal |

Aturan yang wajib diikuti:
1. Latih hanya dengan baris `split == 'train'` dan `boleh_latih == 1`. Data `test` hanya untuk evaluasi akhir.
2. **Jangan** memakai `qty_item`, `omzet_rp`, atau `jumlah_struk` sebagai fitur. Ketiganya adalah target (jawaban).
3. Fitur buatan sendiri hanya boleh dihitung dari tanggal **sebelum** baris itu. Contoh yang **salah**: rata-rata `jumlah_struk` per jam dihitung dari seluruh data, termasuk data uji.
4. Model dianggap berguna bila MAE di data uji **lebih kecil dari 0,967** (baseline rata-rata historis jam x tipe hari). Hasil DS saat ini: Ridge 0,969 (setara baseline), Gradient Boosting Poisson 0,914. Untuk klasifikasi jam ramai, Random Forest mendapat PR-AUC 0,219 (baseline 0,123).
5. Data memakai **hari operasional**: slot jam 00 dan 01 pada sebuah tanggal adalah lanjutan malam tanggal itu (kedai kadang buka melewati 24.00).

```python
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error

df = pd.read_csv('dataset_jam_ramai_fitur.csv', parse_dates=['tanggal'])
FITUR = ['urutan_jam', 'dow', 'is_weekend', 'rata_jam_tipe', 'rata_jam', 'porsi_jam',
         'rata_jam_7hari', 'lag_jam_hari_lalu', 'rata_struk_harian_7', 'struk_hari_lalu']
latih = df[(df['split'] == 'train') & (df['boleh_latih'] == 1)]
uji = df[df['split'] == 'test']
model = Ridge(alpha=3).fit(latih[FITUR], latih['jumlah_struk'])
print('MAE uji:', mean_absolute_error(uji['jumlah_struk'], model.predict(uji[FITUR]).clip(0)))   # sekitar 1,07
# Tanpa one-hot dan standarisasi hasilnya lebih buruk dari baseline. Versi lengkap (MAE 0,969) ada di wadah/model.py
# Klasifikasi: target = kolom 'ramai' (1 bila >= 3 struk dalam jam itu)
```

Untuk ide model lain dan hasil pembandingnya, lihat `../notebook_model.ipynb` dan `../model/metrik_model.csv`.

### Tugas 4: Layanan rekomendasi promo

- `menu_hpp.csv`: harga, HPP, laba per porsi, margin per menu. Hanya pakai baris `hpp_status == 'LENGKAP'`.
- `rekomendasi_promo.csv`: kuadran per minuman dan simulasi diskon 10%.
- Rumus (sudah disepakati): margin setelah diskon = `(harga x (1 - d) - hpp) / (harga x (1 - d))`; kenaikan qty impas = `laba_per_porsi / laba_setelah_diskon - 1`.
- Mocha ada di kuadran *Kandidat promo* karena marginnya tepat di batas median. Sebaiknya jangan disarankan untuk didiskon, tetapi dimasukkan ke paket bundling. Di API, menu seperti ini ditandai `tepat_di_batas_median = true`.
- Untuk diskon selain 10%, panggil API `/promo?diskon=15` atau hitung ulang dengan rumus di atas.

### Bonus: pelabelan pengeluaran

`pengeluaran_berlabel.csv` berisi 70 nota September yang sudah diberi label `kategori` (Bahan baku/Perlengkapan/Transportasi) dan `masuk_hpp`. Data ini bisa menjadi contoh (few-shot) atau data uji untuk fitur pelabelan otomatis.

---

## 2. Tim Back End

### Impor ke database (tanpa mengubah skema)

File di `impor_database/` memakai nama kolom yang sama dengan tabel di skema database. Urutan impor agar relasi terpenuhi:

1. `expense_categories.csv`, `menus.csv`, `ingredients.csv`, `addons.csv`
2. `recipe_items.csv` (relasi `menu_code` → `menus.code`, `ingredient_name` → `ingredients.name`, `addon_name` → `addons.name`)
3. `transactions.csv` (petakan `staff_name` Kasir 1/2/3 → `staff.id`)
4. `transaction_items.csv` (`transaction_code` → `transactions.code`), `playbox_rentals.csv`
5. `expenses.csv` (`category_name` → `expense_categories.name`)

Contoh dengan PostgreSQL (tabel bantu `stg_*` lalu dipetakan ke id):

```sql
\copy stg_transactions FROM 'impor_database/transactions.csv' WITH (FORMAT csv, HEADER true);

INSERT INTO transactions (code, staff_id, payment_method, occurred_at, status, cancel_reason, note, data_status)
SELECT s.code, st.id, s.payment_method, s.occurred_at::timestamptz, s.status, s.cancel_reason, s.note, s.data_status
FROM stg_transactions s JOIN staff st ON st.name = s.staff_name;
```

Pemeriksaan setelah impor: jumlah `qty x unit_price` transaksi `SELESAI` + `amount` PlayBox `SELESAI` = **Rp23.622.737** (ditambah Rp15.000 selisih 3 struk harga khusus = omzet POS Rp23.637.737).

### Data untuk halaman laporan

| Halaman aplikasi | File / endpoint |
|---|---|
| Grafik tren | `ringkasan_harian.csv` atau `GET /harian` |
| Laporan menu | `ringkasan_menu_margin.csv` atau `GET /menu` |
| Jam ramai (historis) | `pola_jam.csv` atau `GET /pola-jam` |
| Jam ramai (prediksi) | `prediksi_jam_7hari.csv`, `../model/prediksi.json`, atau `GET /prediksi/mingguan` |
| Rencana belanja | `prediksi_harian_7hari.csv` (gelas, biji kopi, susu UHT, krimer per hari) dan `pemakaian_bahan.csv` |

---

## 3. Tim Full-stack

- **API:** jalankan `uvicorn api_ds.main:app --port 8001` dari folder utama, lalu buka `http://localhost:8001/docs`. Daftar endpoint dan contoh `fetch` ada di `../api_ds/README.md`.
- **Dashboard di dalam aplikasi:** tanamkan dengan `<iframe src="https://.../?embed=true">` (langkah lengkap di `../api_ds/README.md` bagian C).
- **Tanpa server Python:** pakai `../model/prediksi.json` sebagai file statis.

---

## 4. Daftar file

| File | Baris | Isi singkat |
|---|---|---|
| `transaksi_item_bersih.csv` | 1.430 | 1 menu dalam 1 struk, lengkap dengan shift, gelas, HPP, laba |
| `struk_bersih.csv` | 906 | 1 struk |
| `ringkasan_harian.csv` | 71 | 1 hari operasional, termasuk hari tanpa transaksi |
| `ringkasan_menu_margin.csv` | 21 | Qty, omzet, HPP, laba per menu (HPP lengkap) |
| `menu_hpp.csv` | 22 | Harga, HPP, margin per menu |
| `tambahan_hpp.csv` | 2 | HPP dan margin shot/sirup |
| `hpp_vs_catatan_owner.csv` | 12 | HPP notebook vs HPP owner |
| `rekomendasi_promo.csv` | 17 | Kuadran minuman dan simulasi diskon 10% |
| `pola_jam.csv` | 17 | Total dan rata-rata struk per jam |
| `pemakaian_bahan.csv` | 24 | Pemakaian teoretis dan biaya bahan |
| `pengeluaran_berlabel.csv` | 70 | Nota September berlabel kategori |
| `validasi_wawancara.csv` | 9 | Temuan data vs keterangan owner |
| `hasil_cek_angka.csv` | 11 | Pencocokan angka di notebook |
| `laporan_cek_data.csv` | 36 | 29 pemeriksaan otomatis + 7 catatan kualitas pencatatan |
| `dataset_jam_ramai.csv` | 1.020 | Grid hari operasional x 17 jam (target + split) |
| `dataset_jam_ramai_fitur.csv` | 1.020 | Grid jam + 10 fitur + label `ramai` |
| `dataset_harian_fitur.csv` | 60 | Hari beroperasi + fitur forecasting gelas |
| `prediksi_jam_7hari.csv` | 238 | 7 hari x 17 jam x 2 skenario |
| `prediksi_harian_7hari.csv` | 14 | 7 hari x 2 skenario: gelas, struk, jam puncak, bahan |
| `impor_database/*.csv` | – | 9 tabel siap impor database |
