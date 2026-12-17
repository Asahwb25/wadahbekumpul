# Skenario dan hasil pengujian

Dokumen ini mencatat pengujian yang benar-benar dijalankan pada workspace serta
cek lanjutan yang belum dilakukan. Build atau unit test bukan pengganti uji
integrasi maupun uji manual aplikasi.

## Pengujian yang dijalankan

| Area | Perintah | Hasil |
|---|---|---|
| Frontend | `npm run build` dari root | Lulus; Vite menghasilkan build produksi. Vite juga memberi peringatan bahwa satu bundle JavaScript melebihi 500 kB setelah minifikasi. |
| Data Science | `cd Data_Science; python -m pytest tests -q` | Lulus: 2 test. |
| Pemeriksaan integritas Data Science | `cd Data_Science; python -m wadah.cek_data` | Terhenti sebelum seluruh pemeriksaan berjalan: file `Data_Science/data_untuk_tim/dataset_jam_ramai.csv` tidak ditemukan. Ini bukan hasil lulus. |

Dua test Data Science yang lulus:

1. `test_database_replaces_overlapping_csv_dates_and_fills_missing_days`
   memeriksa bahwa agregat database menggantikan tanggal CSV yang beririsan,
   tanggal yang hilang diisi nol, dan data per jam tetap membentuk grid lengkap.
2. `test_rejects_incomplete_database_coverage_metadata` memeriksa bahwa
   metadata cakupan database yang tidak lengkap ditolak.

## Menjalankan test Data Science

Dari root repository:

```powershell
cd Data_Science
python -m pytest tests -q
```

Dependensi test/API tercantum di `Data_Science/requirements.txt`.

## Cek manual dan integrasi yang belum dijalankan

Status di bawah ini **belum diuji** dalam validasi yang tercatat:

- Menjalankan backend dengan PostgreSQL dan memeriksa `/api/v1/health`.
- Memastikan backend dapat meneruskan permintaan prediksi ke API Data Science
  melalui `POST /prediksi/mingguan` dengan API key yang valid.
- Memeriksa respons autentikasi API Data Science: `/health` tanpa key,
  endpoint bisnis dengan key valid, key salah, dan konfigurasi key yang belum
  tersedia.
- Memeriksa prediksi satu tanggal pada batas maksimum 30 hari, pilihan basis
  `terkini` dan `pencatatan_normal`, serta tampilan laporan di browser.
- Menjalankan alur aplikasi web secara manual untuk transaksi, stok, laporan,
  dan fitur AI.


### Prasyarat pemeriksaan integritas

`python -m wadah.cek_data` saat ini mengharapkan
`Data_Science/data_untuk_tim/dataset_jam_ramai.csv`, tetapi file tersebut tidak
ada di workspace yang diuji. Sediakan/generate artefak yang hilang sesuai
pipeline proyek, lalu jalankan ulang pemeriksaan sebelum mencatat hasilnya
sebagai lulus.
