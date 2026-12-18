# Dokumentasi Preprocessing Data AI Engineering

Dokumen ini merangkum transformasi yang dapat diverifikasi dari `wadah_berkumpul.sql` dan kode AI dalam repository. File `Data_Science/wadah/olah_data.py` serta `fitur.py` tidak tersedia di workspace; detail khusus dari kedua script itu belum bisa dipastikan.

## Alur data

```text
Wadah_Berkumpul_Terbaru.xlsx
  -> impor workbook ke PostgreSQL (skrip pemetaan tidak tersedia)
  -> tabel operasional
  -> refresh_ai_daily_summary(p_from, p_to)
  -> ai_daily_summary
  -> API / layanan AI (bergantung layanan)
```

Dump SQL membuktikan transformasi database, tetapi tidak menunjukkan pemetaan sheet/kolom workbook atau bagaimana fungsi refresh dijalankan.

## Preprocessing di database

Fungsi `public.refresh_ai_daily_summary(p_from, p_to)` mengunci proses, menghapus ringkasan lama pada rentang, menghitung ulang, lalu menyimpan satu baris per tanggal ke `public.ai_daily_summary`. Rentang default dimulai 1900-01-01 dan berakhir pada tanggal hari ini menurut `Asia/Makassar`.

| Sumber | Transformasi |
|---|---|
| Transaksi (`v_transaction_totals`) | Hanya status `SELESAI` dihitung ke jumlah transaksi, gelas, penjualan, HPP, dan laba kotor. |
| Add-on transaksi | `qty * unit_price` dijumlahkan untuk transaksi selesai. |
| Penyewaan playbox | Hanya status `SELESAI`; jumlah sewa, jam, dan omzet dihitung per hari. |
| Pengeluaran | Hanya status `AKTIF`; dipisah menurut kategori `in_hpp`. |
| Transaksi/pengeluaran batal | Tidak dihitung sebagai transaksi aktif; jumlah dan rinciannya disimpan terpisah untuk audit. |
| Tutup kas | Jumlah penutupan, nilai sistem, nilai hitung, selisih, flag, dan rincian disimpan per hari. |
| Item menu | Item dari transaksi selesai dikelompokkan per hari/menu; kuantitas dan omzet digabung dengan costing/resep dari `v_menu_costing`. Menu terlaris dipilih dari kuantitas tertinggi. |
| Pemakaian bahan | Diambil dari `v_daily_ingredient_usage` dan disimpan sebagai rincian JSON. |
| Performa staf | Transaksi, playbox, dan pengeluaran digabung serta dihitung per staf/hari; status aktif/selesai dan batal dipisahkan. |
| Log AI | Panggilan sukses/gagal serta keputusan klasifikasi diringkas per hari. |
| Resep dan stok | Snapshot memuat resep tidak lengkap, stok tersisa, risiko bahan, estimasi porsi, serta status menu. Pergerakan stok dihitung sejak tanggal mulai pelacakan. |

Timestamp dikonversi ke tanggal `Asia/Makassar`; hari, nama hari, dan penanda akhir pekan ikut disimpan. Nilai agregasi kosong umumnya menjadi nol, `false`, array JSON kosong, atau objek JSON kosong. `ai_daily_summary` menyimpan metrik harian transaksi, penjualan, playbox, HPP/laba, pengeluaran, kas, menu, bahan, staf, audit AI, resep, dan stok.

## Hubungan dengan layanan AI

- **Busy Hours** mengambil histori dari API kafe (`/dashboard/hourly`) atau sumber transaksi, lalu mengolah data per jam di `Ai_Engginer/busy-hours/app/forecast.py`. README layanan menjelaskan alur modelnya. Dump SQL tidak membuktikan layanan ini membaca `ai_daily_summary`.
- **Promo Recommender** memproses data penjualan melalui API kafe; lihat `app/sales.py`, `app/recommender.py`, dan README layanan.
- **Chatbot Lokal** melatih classifier dari `Ai_Engginer/Data_Train/translated_final1.csv` melalui `train.py`; ini dataset berbeda dari dump transaksi.

Karena itu, tabel ringkasan di SQL tidak boleh dianggap sebagai input semua layanan AI tanpa verifikasi kode masing-masing.

## Bagian yang perlu dilengkapi

Untuk mendokumentasikan preprocessing dari Excel sampai fitur model secara utuh, perlu tersedia `olah_data.py`, `fitur.py`, dan bila ada skrip impor workbook. Dari file-file itu dokumentasi dapat memetakan sheet/kolom, pembersihan, tipe data, nilai kosong/duplikat, transformasi fitur, serta tabel/API tujuan. Detail tersebut tidak disimpulkan dari SQL saja.