# Analisis Data Penjualan UMKM Wadah Berkumpul

Tugas Data Science Capstone **A26-CS095** (Elmy dan Anindtya Puji Astari): analisis data struk POS kedai **Wadah Berkumpul** periode 1 September – 9 November 2026, dashboard analitik Streamlit (dengan unggah data baru dan prediksi), model prediksi jam ramai dan kebutuhan gelas, API untuk tim Full-stack, workflow Orange, serta data hasil analisis untuk tim Gen AI dan Back End.

> **Mulai dari mana?** Baca bagian 3 (temuan), lalu jalankan dashboard (bagian 6). Pemetaan ke checklist capstone ada di bagian 14.

## 1. Masalah UMKM dan Peran Data

Wadah Berkumpul adalah warung kopi di bawah Karang Taruna yang memakai gedung posyandu sebagai tempat usaha dan buka sejak **30 Agustus 2026**. Owner sekaligus pengelola operasional adalah **Galang Abiyu Akmal Sugiyanto**.

- **Staf:** Galang Abiyu Akmal Sugiyanto, Riyan, Diqy, dan Nayla.
- **Jam operasional:** 10.00–24.00 (shift pagi 10.00–18.00, shift sore 18.00–24.00). Di data, shift **Pagi = transaksi 09.00–17.59** (ada 1 struk pukul 09.55) dan **Sore = 18.00–tutup**, termasuk transaksi 00.00–01.59. Kedai kadang tetap buka melewati 24.00 (transaksi terakhir 01.06), terutama Sabtu malam, dan transaksi ini adalah **penjualan nyata**. Karena itu semua analisis per hari memakai **hari operasional**: transaksi 00.00–05.59 dihitung sebagai malam sebelumnya (struk Minggu 00.30 = Sabtu malam). Tanggal asli di struk tetap disimpan di kolom `tanggal_struk` untuk dicocokkan dengan rekap POS dan kas.
- **Harga:** semua minuman **Rp15.000**; camilan titipan Rp5.000–Rp8.000; tambahan shot Rp5.000 dan sirup Rp3.000 (di luar menu); sewa PlayStation (PlayBox) Rp10.000/jam.
- **Pencatatan:** kasir memakai aplikasi Loyverse, sedangkan HPP dan pengeluaran dicatat manual di Excel (`record_wadah_berkumpul.xlsx`).
- **Pasar:** menengah ke bawah, jadi pelanggan sangat memperhatikan harga.

| Masalah (wawancara owner) | Dampak | Peran data |
|---|---|---|
| Pencatatan sering salah: lupa input, salah QRIS/tunai, PlayBox kadang tidak dicatat | Angka aplikasi dan uang nyata tidak sama | Pemeriksaan kualitas data, validasi dengan keterangan owner |
| HPP per menu sulit dihitung, gelas dihitung manual | Tidak tahu laba per gelas | HPP otomatis dari resep x harga bahan, jumlah gelas otomatis |
| Belum tahu menu paling untung dan menu yang aman dipromosikan | Promo bisa menggerus untung | Margin per menu, matriks promo, simulasi diskon |
| Rasa belum konsisten, belum ada SOP | HPP nyata berbeda dari hitungan | Resep per menu sebagai dasar SOP takaran |
| Jam ramai belum terukur | Kru dan stok disiapkan tanpa dasar | Pola hari, jam, dan shift ramai |

## 2. Pertanyaan Bisnis

Diambil dari dokumen *Perumusan Pertanyaan Bisnis Capstone Wadah Berkumpul*:

1. Menu apa yang paling banyak dan paling sedikit terjual? (termasuk kontribusi PlayBox)
2. Pada hari, jam, dan shift apa penjualan paling ramai?
3. Menu apa yang menghasilkan keuntungan dan margin paling tinggi?
4. Menu apa yang berpotensi diberikan promo berdasarkan pola penjualan dan margin keuntungan?
5. Bagaimana perkembangan penjualan berdasarkan hari dan periode waktu?

## 3. Ringkasan Temuan dan Rekomendasi

| Pertanyaan | Temuan utama |
|---|---|
| 1. Menu terlaris | Kopi Aren (311 porsi), Salted Caramel (271), Kopi Signature (216) = 46,9% item, sama dengan keterangan owner. Paling sedikit: Kopi Nakal (6), Mocha (9), Sparkline Orange (10). Kopi = 73,3% omzet, PlayBox 1,0% |
| 2. Hari, jam, shift ramai | Puncak pukul **23.00**; 58,9% struk terjadi pukul 20.00–23.59; **shift Sore = 81,4% omzet**. **Sabtu** omzet tertinggi (median Rp552.500) dan paling sering buka lewat tengah malam, **Kamis** paling sepi |
| 3. Margin | HPP dari record owner: Kopi Aren **Rp10.088** (margin 32,7%). Margin rata-rata **39,0%**, laba kotor **Rp9,19 juta**. Non-kopi paling untung per gelas (Sparkline Orange 58%, Red Velvet 55,5%, Chocoo 54,1%); kopi susu hanya 31–38%. Laba total terbesar: Kopi Aren, Salted Caramel, Chocoo. Camilan titipan sekitar 20% |
| 4. Promo | Kandidat: **Sparkline Orange, Vanilla, Signature Peach** (margin 44,7–53,4% setelah diskon 10%, impas jika penjualan naik 21–25%). **Mocha** juga masuk kuadran kandidat karena marginnya (37,5%) tepat di batas median, tetapi butuh kenaikan penjualan 36% untuk impas, jadi lebih cocok masuk paket bundling. Kopi terlaris jangan didiskon (impas baru tercapai jika penjualan naik 41–48%) |
| 5. Tren | Omzet stabil ±Rp3 juta/minggu pada September, turun sejak pertengahan Oktober (Rp413 ribu → Rp368 ribu per hari), bersamaan dengan memburuknya pencatatan |
| Bahan & gelas | 1.499 gelas (25,0 per hari), kopi 21,0 kg, susu UHT 141 liter. Biaya terbesar: biji kopi (28,4%), susu UHT (21,6%), gelas cup + tutup (14,6%) |
| HPP & pengeluaran | HPP 12 menu sama dengan catatan owner. Belanja bahan September Rp8,34 juta, 13,8% di atas pemakaian teoretis (Rp7,33 juta). Arus kas September Rp3,43 juta |
| Validasi | Data mencatat 14,9 struk/hari tetapi 25,0 gelas/hari, sedangkan owner memperkirakan 20–35 pelanggan/hari. Ada pesanan yang digabung atau tidak tercatat |
| Model prediksi | Klasifikasi jam ramai (Random Forest) **PR-AUC 0,219, hampir dua kali aturan sederhana** (0,123). Regresi struk per jam (Ridge, MAE 0,969) setara pola historis (0,967). Forecasting gelas harian masih kasar (MAE 14,7) dan belum mengalahkan rata-rata 7 hari (10,8). Feature engineering menurunkan MAE Poisson 6% |

**Harga:** pertahankan Rp15.000 untuk minuman dan Rp12.000 untuk Americano (marginnya masih 57,4%, lebih tinggi dari semua kopi susu); jaga takaran kopi 18 g dan bandingkan supplier biji kopi; dorong minuman non-kopi yang labanya hampir dua kali kopi susu.
**Menu:** tonjolkan tiga menu terlaris; evaluasi Kopi Nakal, Banana Coffe, Butterscotch; lengkapi resep 5 menu yang belum ada di record owner.
**Promo:** diskon 10% shift pagi (14.00–17.00) untuk Sparkline Orange, Vanilla, Signature Peach; paket 1 kopi + 1 non-kopi Rp28.000 (misalnya Kopi Aren + Chocoo, margin 39%); paket PlayBox + minuman di Senin/Kamis malam; hindari diskon 20%.
**Operasional:** lebih banyak staf di shift Sore sampai jam tutup sebenarnya (terutama Sabtu, Minggu, Rabu; Sabtu malam sering berlanjut sampai sekitar 01.00); satu pesanan = satu struk dan input saat transaksi; akun kasir per staf; catat setiap sewa PlayBox.

Rincian angka, grafik, dan alasan ada di `notebook.ipynb` (analisis) dan `notebook_model.ipynb` (model prediksi).

## 4. Sumber Data dan Library

| Berkas | Isi | Status |
|---|---|---|
| `data/dataset_wadah_berkumpul.xlsx` | Workbook POS gabungan: `Data Struk` (906 struk, sumber utama), `Master_Menu_Bersih`, `Harian_Bersih`, `PlayBox_Bersih`, dan lain-lain | ASLI |
| `data/record_wadah_berkumpul.xlsx` | Catatan keuangan owner: HPP per menu (`hpp galang`, `HPP Menu`) dan 70 nota pengeluaran September (`Pengeluaran`) | ASLI |
| `data/bahan_baku.csv` | 24 bahan (B01–B24): satuan (gram/ml/pcs), harga beli per kemasan, isi kemasan | 17 ASLI (record owner), 7 ESTIMASI (Sprite, Sunquick, sirup butterscotch, air mineral, 3 camilan titipan) |
| `data/resep.csv` | Takaran bahan per gelas untuk 20 menu dan 2 tambahan | 12 menu + 2 tambahan ASLI, 8 menu ESTIMASI |
| `data/tambahan.csv` | Harga tambahan shot (Rp5.000) dan sirup (Rp3.000) | ASLI (wawancara) |
| `data/referensi_sop_menu_lima.pdf` | SOP menu dari kedai lain, acuan takaran menu yang belum ada di record owner | Referensi |
| `data/template_unggah_struk.xlsx` | Template untuk mengunggah struk baru ke dashboard (format sama dengan sheet `Data Struk`) | Template |

> **Tentang HPP.** Workbook POS tidak memuat harga bahan atau resep, jadi harga beli dan takaran disalin dari catatan owner (`record_wadah_berkumpul.xlsx`). HPP hitungan notebook untuk 12 menu di catatan owner **sama persis** dengan HPP owner (selisih maksimal Rp1 karena pembulatan). Americano, Banana Coffe, Butterscotch, Kopi Nakal, Vanilla, dan camilan titipan belum ada di catatan owner, jadi takarannya `ESTIMASI` (mengikuti menu sejenis dan SOP referensi). Bila owner melengkapinya, ubah angka di `bahan_baku.csv`/`resep.csv`, ganti `data_status` menjadi `ASLI`, lalu jalankan ulang notebook. Dashboard ikut berubah otomatis.
>
> **Tentang harga.** Semua minuman dijual Rp15.000, kecuali **Americano yang harganya sudah diubah menjadi Rp12.000**. Semua transaksi Americano di data dibayar Rp12.000, jadi omzet, margin, dan simulasi promo Americano memakai Rp12.000.

Struktur ketiga CSV input mengikuti tabel `ingredients`, `recipe_items`, dan `addons` di skema database tim, sehingga data yang sama bisa dipakai aplikasi tanpa mengubah skema.

**Library:** pandas, numpy (olah data), matplotlib, seaborn (grafik), streamlit (dashboard), openpyxl (membaca Excel), scikit-learn dan joblib (model prediksi), fastapi dan uvicorn (API untuk tim Full-stack). Daftar lengkap ada di `requirements.txt`. Workflow pembanding memakai aplikasi **Orange**. Tidak ada API eksternal.

## 5. Struktur Folder

```
wadah_berkumpul
├───notebook.ipynb            (wrangling, EDA, visualisasi, validasi, cek angka, kesimpulan)
├───notebook_model.ipynb      (feature engineering, pembagian data, model, evaluasi, prediksi)
├───README.md                 (dokumen ini)
├───kamus_data.md             (arti setiap kolom)
├───requirements.txt          (daftar library)
├───dashboard
|   ├───dashboard.py          (aplikasi Streamlit: 8 tab, unggah data baru, prediksi)
|   ├───main_data.csv         (transaksi per item, data utama dashboard)
|   ├───struk_data.csv        (transaksi per struk)
|   ├───menu_hpp.csv          (harga, HPP, margin per menu)
|   └───resep_bahan.csv       (resep x harga bahan, untuk pemakaian bahan)
├───data
|   ├───dataset_wadah_berkumpul.xlsx   (data POS)
|   ├───record_wadah_berkumpul.xlsx    (catatan HPP dan pengeluaran owner)
|   ├───template_unggah_struk.xlsx     (template unggah data baru)
|   ├───referensi_sop_menu_lima.pdf
|   ├───bahan_baku.csv
|   ├───resep.csv
|   └───tambahan.csv
├───wadah                     (modul Python yang dipakai notebook model, dashboard, dan API)
|   ├───olah_data.py          (pipeline: workbook/struk POS -> tabel bersih)
|   ├───fitur.py              (pelabelan, feature engineering, cek kebocoran data)
|   ├───model.py              (perbandingan model, model final, prediksi 7 hari)
|   └───cek_data.py           (29 pemeriksaan ketepatan data otomatis)
├───model                     (model terlatih, metrik, dan file prediksi)
├───api_ds
|   ├───main.py               (API FastAPI untuk tim Full-stack)
|   └───README.md             (daftar endpoint, contoh pemanggilan, cara integrasi web)
├───data_untuk_tim            (data hasil analisis untuk tim Gen AI / Back End + PANDUAN_PENGGUNAAN.md)
|   └───impor_database        (data siap impor, kolom = tabel di skema database)
└───orange                    (workflow Orange prediksi jam ramai)
    ├───prediksi_jam_ramai.ows
    ├───jam_ramai_train.csv
    └───jam_ramai_test.csv
```

## 6. Cara Menjalankan Dashboard

Kebutuhan: Python 3.9 atau lebih baru (https://www.python.org/downloads/). Saat memasang di Windows, centang **Add Python to PATH**.

1. **Ekstrak ZIP.** Klik kanan berkas ZIP, pilih **Extract All** (Windows) atau klik dua kali (Mac). Buka folder hasil ekstraksi sampai terlihat folder `dashboard`, `data`, dan berkas `notebook.ipynb`.
2. **Buka terminal di folder tersebut.**
   - Windows: klik kolom alamat di File Explorer, ketik `cmd`, tekan Enter.
   - Mac: klik kanan folder di Finder, pilih **New Terminal at Folder**.
3. **Pasang library** (cukup sekali):
   ```
   pip install -r requirements.txt
   ```
   Jika `pip` tidak dikenali, awali perintah dengan `python -m` (Windows) atau `python3 -m` (Mac).
4. **Jalankan dashboard:**
   ```
   streamlit run dashboard/dashboard.py
   ```
   Browser terbuka otomatis. Jika tidak, buka `http://localhost:8501`. Tekan `Ctrl + C` di terminal untuk berhenti.

Di VS Code, dashboard juga bisa dijalankan dengan membuka `dashboard/dashboard.py` lalu menekan tombol **▷ Run**.

**Cara memakai dashboard**
- Panel **Filter Data** di kiri: rentang tanggal, staff/kasir, **shift** (Pagi/Sore), kategori menu, dan menu. Semua angka dan grafik ikut berubah.
- **Delapan indikator** di bagian atas: omzet, rata-rata omzet per hari, laba kotor, margin, jumlah struk, rata-rata nilai struk, gelas, dan jam tersibuk. Panah hijau/merah membandingkan dengan periode sebelumnya yang sama panjang (misalnya Oktober dibanding 30 hari sebelumnya).
- Delapan tab: **Penjualan Menu**, **Jam & Hari Ramai** (termasuk porsi shift), **Margin & Laba**, **Rekomendasi Promo** (dengan slider simulasi diskon), **Tren Penjualan**, **Pemakaian Bahan** (termasuk jumlah gelas), **Prediksi** (jam ramai dan kebutuhan gelas 7 hari ke depan), dan **Kualitas Data** (hari tanpa transaksi, pesanan digabung, jam diragukan).
- Data yang sedang ditampilkan bisa diunduh sebagai CSV dari bagian **Lihat data transaksi** di bawah.
- Filter staff memakai terminal kasir POS (Kasir 1/2/3). Staf kedai adalah Galang, Riyan, Diqy, dan Nayla, tetapi POS belum mencatat nama staf per struk.

### Memperbarui data lewat unggah file

1. Di sidebar, pilih **Unggah data baru**.
2. Klik **Unduh template Data Struk** bila data baru belum berformat sheet `Data Struk`. Isi template sesuai petunjuk di sheet `Petunjuk`. Workbook POS asli juga bisa langsung diunggah.
3. Unggah satu atau beberapa file `.xlsx`/`.csv`. Centang **Gabungkan dengan data bawaan** bila file hanya berisi struk baru (misalnya mulai 10 November). Struk dengan nomor yang sama diambil dari file terakhir, jadi tidak terhitung dua kali.
4. (Opsional) Buka **Perbarui harga bahan / resep** dan unggah `bahan_baku.csv` atau `resep.csv` versi terbaru bila harga bahan berubah. HPP dan margin langsung dihitung ulang.
5. Semua tab langsung memakai data baru. Di tab **Prediksi**, klik **Latih ulang model dengan data unggahan** agar prediksi memakai data terbaru.
6. **Unduh data hasil olahan (.zip)** untuk dibagikan ke tim lain, atau klik **Simpan permanen sebagai data bawaan dashboard** (data lama otomatis disalin ke `dashboard/cadangan/`).

Bila ada menu baru yang belum ada di master menu, dashboard menampilkan peringatan. Menu tersebut tetap dihitung omzetnya, tetapi masuk kategori Lainnya dan HPP-nya belum lengkap.

## 7. Menjalankan Ulang Notebook

`notebook.ipynb` sudah dijalankan dan berisi seluruh output. Untuk menjalankan ulang:

**VS Code / Jupyter**
1. Buka **seluruh folder proyek** (VS Code: **File > Open Folder**, pilih folder `wadah_berkumpul`), lalu buka `notebook.ipynb`.
2. Pilih kernel Python yang sudah terpasang library pada langkah 3 di atas (untuk Jupyter, pasang juga `pip install notebook`).
3. Klik **Run All**.

**Google Colab**
1. Buka `notebook.ipynb` di Colab (**File > Upload notebook**).
2. Klik **Runtime > Run all**.
3. Pada sel kedua akan muncul tombol **Choose Files**. Klik, lalu pilih `wadah_berkumpul.zip` (file ZIP-nya, bukan file Excel saja). Tunggu sampai unggahan 100%.
4. Notebook mengekstrak ZIP sendiri dan melanjutkan semua sel.

Menjalankan notebook akan menimpa CSV di folder `dashboard`, `data_untuk_tim`, dan `orange`, tetapi tidak pernah mengubah isi folder `data`.

**Urutan yang disarankan:** `notebook.ipynb` dulu (membuat data bersih), lalu `notebook_model.ipynb` (melatih model dan membuat prediksi), lalu `python -m wadah.cek_data` (memastikan semua file konsisten). Di Google Colab, `notebook_model.ipynb` butuh folder `wadah`, jadi unggah ZIP proyek lalu jalankan `!unzip -o wadah_berkumpul.zip` dan `%cd wadah_berkumpul` sebelum **Run all**.

## 8. Workflow Orange: Prediksi Jam Ramai

Folder `orange` berisi workflow siap pakai untuk membandingkan model prediksi jumlah struk per jam. Model resmi tetap dibuat tim Gen AI; workflow ini sebagai pembanding.

1. Buka aplikasi **Orange**, pilih **File > Open**, lalu pilih `orange/prediksi_jam_ramai.ows`. Kedua widget **File** otomatis membaca `jam_ramai_train.csv` dan `jam_ramai_test.csv` dari folder yang sama (ketiga file harus tetap satu folder).
2. Klik dua kali **Test and Score** dan lihat kolom **MAE**. Mode penilaian sudah diatur ke **Test on test data** (data uji dipisah menurut waktu, bukan acak).
3. Klik dua kali **Predictions** atau **Tabel Prediksi** untuk melihat tebakan tiap jam di data uji.

Target: `jumlah_struk`. Fitur: `jam`, `urutan_jam`, `hari`, `is_weekend` (tanpa informasi dari masa depan). Hasil saat dibuat (MAE di data uji, makin kecil makin baik): Constant (rata-rata keseluruhan) 1,086; **Linear Regression 0,998** (dihitung ulang di Python dengan data hari operasional terbaru; jalankan ulang **Test and Score** di Orange untuk melihat skor Tree dan Random Forest). Pembanding dari notebook: rata-rata historis per jam x tipe hari = 1,006.

Workflow Orange hanya memakai fitur kalender. Versi Python di `notebook_model.ipynb` menambahkan fitur profil historis dan tren terbaru (MAE Ridge 0,969, Gradient Boosting Poisson 0,914) pada data uji yang sama.

## 9. Data untuk Tim Lain dan Cara Pakainya

Panduan lengkap per tim (dengan contoh kode Python, JavaScript, dan SQL) ada di **`data_untuk_tim/PANDUAN_PENGGUNAAN.md`**. Semua file ada di folder `data_untuk_tim`, format CSV (pemisah koma, desimal titik, tanggal `YYYY-MM-DD`, uang dalam rupiah tanpa titik ribuan). Arti setiap kolom ada di `kamus_data.md`.

| File | Untuk apa | Contoh pemakaian |
|---|---|---|
| `transaksi_item_bersih.csv` | 1 baris = 1 menu dalam 1 struk, lengkap dengan shift, gelas, HPP, laba | Analisis lanjutan, contoh nama menu untuk fitur catatan → draf transaksi |
| `struk_bersih.csv` | 1 baris = 1 struk | Analisis per transaksi, metode bayar, kasir, shift |
| `ringkasan_harian.csv` | 71 hari operasional (31 Agu–9 Nov), termasuk hari tanpa transaksi | Grafik tren di aplikasi web |
| `ringkasan_menu_margin.csv` | Qty, omzet, HPP, laba per menu | Halaman laporan menu |
| `menu_hpp.csv` | Harga, HPP, margin per gelas, status HPP | **Layanan rekomendasi promo** (Gen AI tugas 4) |
| `tambahan_hpp.csv` | HPP dan margin shot/sirup | Acuan harga menu custom |
| `hpp_vs_catatan_owner.csv` | HPP notebook vs HPP owner, laba setelah alokasi operasional Rp1.000/gelas | Bukti HPP sesuai catatan owner |
| `pengeluaran_berlabel.csv` | 70 nota pengeluaran September yang sudah dirapikan dan diberi label kategori (masuk HPP atau tidak) | **Contoh data pelabelan pengeluaran** (Gen AI, bonus) |
| `rekomendasi_promo.csv` | Kuadran menu, margin setelah diskon 10%, kenaikan qty impas | Masukan langsung untuk API promo |
| `pola_jam.csv` | Total dan rata-rata struk per jam | Tampilan jam ramai |
| `dataset_jam_ramai.csv` | Grid hari beroperasi x jam dengan kolom `split` (train/test) | **Model prediksi jam ramai** (Gen AI tugas 3) |
| `pemakaian_bahan.csv` | Pemakaian teoretis dan biaya bahan | Perencanaan belanja bahan |
| `validasi_wawancara.csv` | Perbandingan temuan data dengan keterangan owner | Bahan presentasi dan laporan |
| `hasil_cek_angka.csv` | Hasil pencocokan angka | Bukti angka sudah diverifikasi |
| `dataset_jam_ramai_fitur.csv` | Grid jam + 10 fitur hasil engineering + label `ramai` + `split` + `boleh_latih` | **Melatih model jam ramai tanpa menghitung fitur sendiri** |
| `dataset_harian_fitur.csv` | 60 hari beroperasi + fitur forecasting gelas | Model kebutuhan gelas/bahan |
| `prediksi_jam_7hari.csv`, `prediksi_harian_7hari.csv` | Prediksi 7 hari ke depan (2 skenario) | Tampilan jam ramai dan rencana belanja di aplikasi |
| `laporan_cek_data.csv` | Hasil 29 pemeriksaan ketepatan data | Bukti data siap dipakai |
| `impor_database/*.csv` | `menus`, `ingredients`, `addons`, `recipe_items`, `transactions`, `transaction_items`, `playbox_rentals`, `expense_categories`, `expenses` | **Impor ke database aplikasi** (Back End) |

### Data siap impor database (tanpa mengubah skema)

Nama kolom di `impor_database/` sama dengan kolom tabel di skema database tim. Yang perlu dilakukan Back End saat impor:
- **Staff:** kolom `staff_name` / `canceled_by_name` berisi nama terminal kasir (Kasir 1/2/3). Petakan ke `staff.id`.
- **Relasi:** `menu_code` → `menus.code`, `ingredient_name` → `ingredients.name`, `addon_name` → `addons.name`, `transaction_code` → `transactions.code`.
- **Waktu:** `occurred_at` sudah dalam zona WITA (`+08:00`, Asia/Makassar).
- **Refund:** database tidak punya pengembalian. 7 refund penuh → struk asal `status = BATAL` (beserta alasan, kasir, dan waktu). 2 refund sebagian → baris menu yang dikembalikan sudah dikurangi dari struk asal.
- **PlayBox** dipisah ke `playbox_rentals.csv`. **Kategori** mengikuti `Kopi`, `Non-kopi`, `Camilan`. **Metode bayar** hanya `QRIS` atau `Tunai`.
- **`data_status`** wajib dipertahankan: transaksi, menu, dan pengeluaran `ASLI`; bahan dan resep sesuai kolomnya (ASLI dari record owner atau ESTIMASI); "Item Lainnya" `ESTIMASI` (nama produk belum dikonfirmasi, HPP `TIDAK_LENGKAP`).
- **Harga:** `menus.price` dan `transaction_items.unit_price` memakai harga POS (semua minuman Rp15.000, Americano Rp12.000).
- **Tanggal:** `occurred_at` memakai waktu asli di struk. Untuk laporan per hari di aplikasi, transaksi 00.00–05.59 sebaiknya dihitung ke hari operasional sebelumnya (seperti `ringkasan_harian.csv`).
- **Pengeluaran:** `expenses.staff_name` berisi yang membayar (Galang); `category_name` → `expense_categories.name`. Metode bayar tidak dicatat owner, jadi kosong.
- **Kode transaksi** memakai nomor struk POS (misalnya `#1-0585`), karena kode `WB-...` dibuat server untuk transaksi baru.
- Total transaksi `SELESAI` + PlayBox `SELESAI` = Rp23.622.737. Ditambah Rp15.000 selisih 3 struk berharga khusus, hasilnya sama dengan omzet POS Rp23.637.737.

### Kesepakatan format data dengan tim Gen AI

- **Pembagian latih/uji berdasarkan waktu**, bukan acak: 48 hari operasional pertama (31 Agu–19 Okt) = `train`, 12 hari terakhir (20 Okt–9 Nov) = `test`. Fitur turunan wajib dihitung hanya dari data `train`.
- **Target model jam ramai:** `jumlah_struk` per tanggal x jam. Baseline rata-rata historis menghasilkan **MAE 1,01 struk per jam** (0,967 bila diperbarui setiap hari); model ML perlu lebih baik dari angka ini.
- **Jam operasional resmi 10.00–24.00.** Grid model memakai 17 slot jam per **hari operasional** (09.00 sampai 01.59 malam berikutnya) agar 1 struk pukul 09.55 dan 34 transaksi lewat tengah malam (00.01–01.59, kedai kadang buka melewati 24.00) tetap terhitung. 11 struk berjam tepat 00.00 dikeluarkan karena diduga jam bawaan sistem.
- **Promo:** margin setelah diskon = `(harga x (1 - diskon) - hpp) / (harga x (1 - diskon))`. Kenaikan qty impas = `laba_per_porsi / laba_setelah_diskon - 1`. Hanya minuman yang dinilai; camilan titipan tidak didiskon.
- **Nama menu** mengikuti master (contoh: "Salted Caramel", bukan "Kopi Salted").

## 10. Pemeriksaan Ketepatan Angka

Pemeriksaan dilakukan di dua tempat:
1. **Di notebook** (`notebook.ipynb`, bagian Pemeriksaan Ketepatan Angka): 11 indikator dicocokkan dengan angka workbook, record owner, dan hitungan manual.
2. **Otomatis** dengan `python -m wadah.cek_data` dari folder utama. Skrip ini menjalankan **29 pemeriksaan** dan menyimpan hasilnya ke `data_untuk_tim/laporan_cek_data.csv`:
   - *Konsistensi pipeline*: modul `wadah/olah_data.py` (yang dipakai dashboard dan API) menghasilkan data yang sama persis dengan notebook.
   - *Validitas data*: nomor struk unik, tidak ada nilai kosong, pengembalian negatif, jam 0–23, metode bayar hanya Tunai/QRIS, shift sesuai jam, total item = nominal struk, gelas = qty minuman, margin = (harga − HPP)/harga, omzet = Rp23.637.737.
   - *Konsistensi antar file*: data untuk tim, data impor database, rekomendasi promo, dan `hasil_cek_angka.csv` saling cocok; omzet per tanggal struk sama dengan rekap harian POS; hari operasional hanya menggeser transaksi 00.01–05.59.
   - *Data model*: fitur tidak memakai informasi masa depan, tanggal latih selalu sebelum tanggal uji, dan file prediksi lengkap.
   - Ditambah 7 catatan kualitas pencatatan (hari tanpa transaksi, pesanan digabung, jam diragukan, dan lain-lain).

   Hasil saat dibuat: **29 dari 29 lolos.** Jika ada yang gagal, skrip berhenti dengan kode 1 sehingga data tidak terkirim ke tim lain sebelum diperbaiki.

Indikator di notebook (semua 11 cocok):

| Indikator | Hasil | Pembanding |
|---|---|---|
| Total struk | 906 | Ringkasan Eksekutif: 906 |
| Struk pengembalian | 9 | Ringkasan Eksekutif: 9 |
| Omzet bersih | Rp23.637.737 | README_Gabungan: Rp23.637.737 |
| Hari beroperasi (tanggal struk) | 59 | Log_Anomali: 59 |
| Omzet harian berbeda | 0 dari 70 tanggal | Harian_Bersih kolom X |
| Jumlah struk harian berbeda | 0 dari 70 tanggal | Harian_Bersih kolom J |
| Total item | 1.728 | Kolom Jumlah Item: 1.728 |
| Jam PlayBox | 24 | PlayBox_Bersih: 24 |
| Total data impor database + selisih harga khusus | Rp23.637.737 | Omzet bersih |
| Menu dengan HPP sama dengan catatan owner | 12 | Record owner: 12 menu |
| Total pengeluaran September | Rp8.636.400 | Record owner: baris Total sheet Pengeluaran |

Hitungan manual tambahan: omzet 5 September (21 struk dijumlah satu per satu = Rp342.000), HPP Kopi Aren dari resep owner (= Rp10.088, sama dengan catatan owner), dan qty Kopi Aren dari teks rincian (319 − 8 pengembalian = 311).

## 11. Keterbatasan

- HPP 12 menu memakai data asli owner; 5 minuman (Americano, Banana Coffe, Butterscotch, Kopi Nakal, Vanilla) dan camilan titipan masih memakai takaran `ESTIMASI`.
- Pemakaian bahan bersifat teoretis (penjualan x resep), bukan stok gudang.
- Sejak 9 Oktober banyak pesanan diinput dalam satu struk, sehingga jumlah struk periode itu kurang mencerminkan jumlah pelanggan.
- 11 hari tanpa transaksi (termasuk 1–7 November) tidak bisa dibedakan antara kedai tutup atau tidak tercatat. PlayBox kemungkinan tercatat lebih rendah dari kenyataan.
- Tambahan shot/sirup tidak tercatat terpisah di struk, sehingga penjualannya tidak bisa dianalisis.
- Data pengeluaran baru tersedia untuk September, sehingga perbandingan belanja vs pemakaian bahan belum bisa dilakukan untuk Oktober–November.
- POS mencatat terminal kasir, bukan nama staf, sehingga kinerja per staf belum bisa dianalisis.
- Model prediksi dilatih dengan 48 hari data latih, dan data uji (20 Okt–9 Nov) jatuh pada periode pencatatan yang menurun. Skor uji kemungkinan lebih buruk dari kinerja model saat pencatatan rapi. Rincian keterbatasan model ada di `notebook_model.ipynb` bagian 8.

## 12. Model Prediksi untuk Fitur Aplikasi

Dikerjakan di `notebook_model.ipynb` dengan modul `wadah/fitur.py` dan `wadah/model.py`.

| Fitur aplikasi | Jenis model | Model terpilih | Hasil di data uji (20 Okt–9 Nov) | Baseline |
|---|---|---|---|---|
| Jam ramai besok | Regresi (struk per jam) | Linear Regression (Ridge) | MAE **0,969** (setara baseline) | Rata-rata historis jam x tipe hari 0,967 |
| Notifikasi jam ramai (≥ 3 struk) | Klasifikasi | Random Forest | PR-AUC **0,219**, F1 0,256, recall 55,6% | Aturan "jam 20–23 ramai": PR-AUC 0,123, F1 0,246 |
| Kebutuhan gelas & bahan | Forecasting (gelas per hari) | Random Forest | MAE 14,7 gelas | Rata-rata 7 hari: 10,8 (lebih baik) |

- **Pelabelan & feature engineering:** label `ramai` (≥ 3 struk/jam), 10 fitur dalam 3 kelompok (kalender, profil historis, tren terbaru). Setiap fitur untuk tanggal D hanya dihitung dari hari sebelum D.
- **Hari operasional:** satu baris hari berisi jam 09.00 sampai 01.59 malam berikutnya, sehingga jam 00 dan 01 benar-benar lanjutan malam yang sama.
- **Pembagian data & anti-kebocoran:** latih 31 Agu–19 Okt, uji 20 Okt–9 Nov (menurut waktu). Model dan ambang dipilih dengan walk-forward cross validation di data latih saja. Data uji dipakai sekali di akhir. `cek_kebocoran` menghitung ulang fitur dengan data yang dipotong untuk membuktikan tidak ada informasi masa depan.
- **Pengaruh feature engineering:** pada Poisson Regression, MAE uji turun dari 1,109 (fitur kalender) ke 1,092 (+ profil) ke 1,042 (+ tren). Pada Random Forest, fitur tambahan tidak membantu. Fitur paling berpengaruh: `porsi_jam`, `rata_jam`, `urutan_jam`, `rata_jam_tipe`.
- **Model dibandingkan** dengan 2–3 baseline per tugas, termasuk Random Forest, Gradient Boosting, Poisson, Ridge, dan Logistic Regression. Keterbatasan dijelaskan di notebook bagian 8.
- **Prediksi 7 hari** dibuat dalam dua skenario: `terkini` (pola sampai data terakhir) dan `pencatatan_normal` (pola 1 Sep–8 Okt, saat satu pesanan = satu struk).
- **Melatih ulang** setelah data baru masuk: `python -m wadah.model` (sekitar 10 detik), atau tombol **Latih ulang model** di tab Prediksi dashboard.

## 13. API dan Integrasi ke Aplikasi Web

Folder `api_ds` berisi API **FastAPI** agar tim Full-stack bisa memakai hasil analisis dan prediksi langsung dari aplikasi web:

```
pip install -r requirements.txt
uvicorn api_ds.main:app --reload --port 8001
```

Buka `http://localhost:8001/docs` untuk mencoba setiap endpoint di browser. Endpoint utama: `/ringkasan`, `/harian`, `/menu`, `/promo?diskon=10`, `/pola-jam`, `/prediksi/jam?tanggal=2026-11-14`, dan `/prediksi/mingguan`. Contoh pemanggilan dari JavaScript, cara menanamkan dashboard ke halaman web (iframe), dan cara deploy ada di **`api_ds/README.md`**.

Selain API, prediksi juga tersedia sebagai file statis `model/prediksi.json` (bisa langsung dibaca frontend tanpa server Python) dan CSV di `data_untuk_tim`.

## 14. Pemetaan ke Checklist Capstone

| Checklist | Tempat di proyek |
|---|---|
| **Data Science** | |
| Identifikasi masalah UMKM dan peran data | README bagian 1, `notebook.ipynb` Latar Belakang |
| Pertanyaan bisnis | README bagian 2, `notebook.ipynb` |
| Data wrangling | `notebook.ipynb` Gathering/Assessing/Cleaning, `wadah/olah_data.py` |
| Analisis untuk menjawab pertanyaan bisnis | `notebook.ipynb` EDA dan Visualization |
| Temuan dan rekomendasi | README bagian 3, `notebook.ipynb` Conclusion dan Rekomendasi |
| Data/hasil analisis untuk tim lain + cara penggunaan | `data_untuk_tim/` + `PANDUAN_PENGGUNAAN.md`, `kamus_data.md`, API |
| Memeriksa ketepatan data dan hasil analisis | `notebook.ipynb` Pemeriksaan Ketepatan Angka, `python -m wadah.cek_data` (29 pemeriksaan) |
| **Dasbor** | |
| Dasbor interaktif Streamlit | `dashboard/dashboard.py` (8 tab) |
| Indikator bisnis dan filter | 8 indikator dengan perbandingan periode sebelumnya; filter tanggal, kasir, shift, kategori, menu |
| Pembaruan data lewat unggah file | Sidebar **Unggah data baru** + `data/template_unggah_struk.xlsx` |
| Prioritas data primer UMKM | Data POS asli dan record owner; data estimasi diberi label `ESTIMASI` |
| Integrasi dasbor ke aplikasi web | `api_ds/README.md` (iframe `?embed=true`, deploy Streamlit Community Cloud) dan API |
| **Penyediaan data untuk model AI** | |
| Kesepakatan format data dengan tim Gen AI | README bagian 9 |
| Pelabelan, transformasi, feature engineering | `wadah/fitur.py`, `notebook_model.ipynb` bagian 2, `dataset_jam_ramai_fitur.csv` |
| Kamus data | `kamus_data.md` |
| Pembagian latih/uji dan pencegahan kebocoran | `notebook_model.ipynb` bagian 3, `cek_kebocoran`, kolom `split` |
| **Model prediksi** | |
| Model regresi, klasifikasi, forecasting | `notebook_model.ipynb` bagian 4, 6, 7 |
| Feature engineering dan pengaruhnya | `notebook_model.ipynb` bagian 5 (ablation dan permutation importance) |
| Uji pada data yang tidak dipakai melatih | Data uji 20 Okt–9 Nov + walk-forward CV |
| Perbandingan model dan keterbatasan | `notebook_model.ipynb` bagian 8, `model/metrik_model.csv` |
| Integrasi prediksi ke aplikasi web | `api_ds/main.py` (`/prediksi/...`), `model/prediksi.json`, tab Prediksi di dashboard |
