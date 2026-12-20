# Kamus Data

Format umum semua CSV: pemisah koma, desimal titik, tanggal `YYYY-MM-DD`, jam `HH:MM`, nilai uang dalam rupiah (angka bulat tanpa titik ribuan). Kolom berakhiran `_rp` = rupiah, `_pct` = persen (0–100).

Kamus ini menjelaskan **file CSV** proyek. Arti kolom sheet `Harian_Bersih` di dalam Excel ada di sheet `Kamus_Data` pada workbook.

---

## A. Data input (folder `data/`)

Struktur ketiga file CSV mengikuti tabel `ingredients`, `recipe_items`, dan `addons` di skema database tim. Harga beli dan takaran disalin dari catatan owner `record_wadah_berkumpul.xlsx`. Saat mengubah data, pertahankan nama kolom dan ID.

### record_wadah_berkumpul.xlsx (catatan keuangan owner, dibaca notebook)
| Sheet | Isi | Dipakai untuk |
|---|---|---|
| `hpp galang` | Harga beli bahan, takaran, dan HPP per gelas (bagian B termasuk alokasi biaya operasional Rp1.000/gelas) | Mencocokkan HPP notebook |
| `HPP Menu` | Biaya tiap bahan per menu (termasuk Kopi Cream dan vanilla Coffee) | Mencocokkan HPP notebook |
| `Pengeluaran` | Nota belanja September: Tanggal, Kategori, Keterangan, Jenis Biaya, qty, Jumlah, Dibayar Oleh | Analisis pengeluaran, data `expenses` |

Sheet lain (`Setup`, `Penjualan Harian`, `Dashboard`) tidak dipakai karena penjualan sudah lebih lengkap di data POS.

### bahan_baku.csv (tabel ingredients)
| Kolom | Tipe | Arti |
|---|---|---|
| id_bahan | teks | ID bahan (B01–B24) |
| nama_bahan | teks | Nama bahan |
| satuan | teks | `gram`, `ml`, atau `pcs` (satu bahan = satu satuan) |
| harga_beli_rp | int | Harga beli satu kemasan |
| isi_kemasan | angka | Isi satu kemasan dalam `satuan`. Harga per satuan = harga_beli_rp / isi_kemasan |
| data_status | teks | `ASLI` / `ESTIMASI` |
| sumber | teks | Asal angka (rencana proyek, estimasi tim DS, nota pembelian) |

### resep.csv (tabel recipe_items)
| Kolom | Tipe | Arti |
|---|---|---|
| pemilik | teks | Kode menu (`M001`…) atau nama tambahan (`Shot`, `Sirup`) |
| jenis_pemilik | teks | `menu` atau `tambahan` |
| id_bahan | teks | Bahan yang dipakai |
| takaran | angka | Jumlah bahan per gelas/porsi dalam satuan bahan |
| peran | teks | `utama` (resep menu) atau `tambahan` (resep shot/sirup) |
| data_status, sumber | teks | Sama seperti di bahan_baku.csv |

Setiap minuman memakai 1 `Gelas cup 14 oz + tutup`. Menu tanpa baris resep dianggap HPP `TIDAK_LENGKAP`.

### template_unggah_struk.xlsx (unggah data baru di dashboard)
Sheet `Data Struk` dengan kolom yang sama seperti workbook POS: `No. Struk`, `Terminal`, `Tanggal`, `Hari`, `Waktu`, `Metode`, `Jenis`, `Nominal Kotor`, `Nominal Bersih`, `Keterangan`, `Rincian Menu`, `Kategori Menu`, `Jumlah Item`. Kolom wajib: No. Struk, Terminal, Tanggal, Waktu, Metode, Jenis, Nominal Kotor, Rincian Menu. Format `Rincian Menu`: `2x Kopi Aren, 1x Cookies (@Rp7.950)`. Petunjuk lengkap ada di sheet `Petunjuk`.

### tambahan.csv (tabel addons)
| Kolom | Tipe | Arti |
|---|---|---|
| nama_tambahan | teks | `Shot` / `Sirup` (tidak tertulis di menu) |
| harga_rp | int | Harga jual tambahan |
| data_status, sumber | teks | Asal angka (wawancara owner) |

---

## B. Data hasil notebook

### transaksi_item_bersih.csv / dashboard/main_data.csv
1 baris = 1 menu di dalam 1 struk (1.430 baris).

| Kolom | Tipe | Arti |
|---|---|---|
| no_struk | teks | Nomor struk POS, misalnya `#1-0585` (angka depan = nomor terminal kasir) |
| tanggal | tanggal | **Tanggal operasional**: transaksi 00.00–05.59 dihitung ke malam sebelumnya (struk Minggu 00.30 = Sabtu). Dipakai untuk semua analisis per hari |
| tanggal_struk | tanggal | Tanggal asli di struk POS. Dipakai untuk mencocokkan dengan rekap harian POS dan kas |
| hari | teks | Senin … Minggu (dari tanggal operasional) |
| waktu | teks | Jam:menit transaksi |
| jam | int | Jam transaksi 0–23 |
| shift | teks | `Pagi` = transaksi 09.00–17.59 (kedai buka 10.00; 1 struk tercatat 09.55) atau `Sore` = 18.00–tutup, termasuk transaksi 00.00–01.59 (kedai kadang buka melewati 24.00; transaksi ini nyata). Sesuai shift owner: pagi 10.00–18.00, sore 18.00–24.00 |
| kasir | teks | Terminal kasir (Kasir 1/2/3), dipakai sebagai filter staff |
| metode_bayar | teks | `Tunai` / `QRIS` ("Kartu" di Loyverse = QRIS) |
| jenis | teks | `Penjualan` / `Pengembalian` |
| id_menu | teks | ID menu dari master (M001–M020, PS01 = PlayBox, X001 = Item Lainnya) |
| nama_menu | teks | Nama menu standar (nama master, bukan nama POS) |
| kategori_label | teks | `Kopi`, `Non-kopi`, `Camilan`, `PlayBox`, `Lainnya` |
| qty | int | Jumlah porsi seperti tercatat di struk (selalu positif) |
| qty_bersih | int | `qty`, negatif untuk pengembalian. Jumlahkan kolom ini untuk penjualan bersih |
| cup | int | Gelas cup + tutup terpakai (= qty_bersih untuk minuman, 0 untuk lainnya) |
| harga_satuan_rp | int | Harga per porsi yang dibayar saat transaksi (harga POS atau harga khusus di struk) |
| omzet_bersih_rp | int | Nilai item setelah dicocokkan dengan nominal struk; negatif untuk pengembalian |
| hpp_rp | float | HPP per porsi dari resep x harga bahan (kosong bila HPP tidak lengkap) |
| hpp_status | teks | `LENGKAP` / `TIDAK_LENGKAP` |
| hpp_total_rp | float | `qty_bersih x hpp_rp` |
| laba_kotor_rp | float | `omzet_bersih_rp - hpp_total_rp` |
| jam_tidak_pasti | 0/1 | 1 bila jam tercatat tepat 00:00 (diduga jam bawaan sistem). Dikeluarkan dari analisis jam |
| flag_harga_disesuaikan | 0/1 | 1 bila nilai item dialokasikan proporsional karena subtotal harga daftar ≠ nominal struk (3 struk) |
| flag_struk_besar | 0/1 | 1 bila nominal struk > Rp500.000 (struk #3-0009, Rp1.320.000) |

### struk_bersih.csv / dashboard/struk_data.csv
1 baris = 1 struk (906 baris). Kolom yang sama dengan tabel di atas tidak diulang.

| Kolom | Tipe | Arti |
|---|---|---|
| nominal_kotor_rp | int | Nominal struk seperti tercatat (positif) |
| nominal_bersih_rp | int | Nominal bersih; negatif untuk pengembalian |
| keterangan | teks | Nomor struk yang dikembalikan dananya (hanya untuk pengembalian) |
| rincian_menu | teks | Teks asli rincian menu, misalnya `2x Kopi Aren, 1x Chocoo` |
| kategori_struk | teks | Kategori struk dari POS (coffe, non coffe, makanan, ps, Campuran, …) |
| jumlah_item | int | Total item dalam struk |

### ringkasan_harian.csv
1 baris = 1 **hari operasional** (71 baris, 31 Agu – 9 Nov 2026). Transaksi 00.00–05.59 dihitung ke malam sebelumnya. 31 Agustus hanya berisi 2 struk yang tercatat 1 September pukul 01.05.

| Kolom | Tipe | Arti |
|---|---|---|
| omzet_bersih_rp | int | Omzet bersih hari itu (0 bila tanpa transaksi) |
| qty_item | int | Item terjual bersih |
| laba_kotor_rp | int | Estimasi laba kotor (HPP estimasi) |
| jumlah_struk | int | Struk penjualan (tanpa pengembalian) |
| beroperasi | 0/1 | 1 bila ada struk penjualan |

### menu_hpp.csv (folder dashboard dan data_untuk_tim)
| Kolom | Tipe | Arti |
|---|---|---|
| is_cup | bool | True untuk minuman (memakai gelas cup + tutup) |
| harga_jual_rp | int | Harga jual per porsi di POS (minuman Rp15.000, Americano Rp12.000; per jam untuk PlayBox) |
| hpp_rp | float | Harga pokok per porsi (kosong bila TIDAK_LENGKAP; 0 untuk PlayBox) |
| hpp_status | teks | `LENGKAP` / `TIDAK_LENGKAP` |
| laba_per_porsi_rp | float | `harga_jual_rp - hpp_rp` |
| margin_pct | float | `laba_per_porsi_rp / harga_jual_rp x 100` |

### dashboard/resep_bahan.csv
Resep menu yang sudah digabung dengan harga bahan: `id_menu`, `id_bahan`, `nama_bahan`, `satuan_pakai`, `takaran_per_porsi`, `harga_per_satuan_rp`, `biaya_rp` (= takaran x harga per satuan).

### ringkasan_menu_margin.csv
Per menu (hanya HPP lengkap): `qty` (porsi terjual bersih), `omzet_rp`, `hpp_total_rp`, `laba_kotor_rp`, harga, HPP, margin, dan `porsi_laba_pct` (persentase terhadap total laba kotor).

### tambahan_hpp.csv
`nama_tambahan`, `harga_rp`, `hpp_rp` (dari resep tambahan), `laba_rp`, `margin_pct`, beserta `data_status` dan `sumber`.

### rekomendasi_promo.csv
Hanya minuman (camilan titipan tidak didiskon).

| Kolom | Tipe | Arti |
|---|---|---|
| kuadran | teks | Posisi menu pada matriks popularitas x margin (batas = median): Andalan, Kandidat promo, Laris margin tipis, Perlu evaluasi |
| margin_diskon10_pct | float | Margin bila harga didiskon 10% |
| tambahan_qty_impas_diskon10_pct | float | Kenaikan penjualan (%) yang dibutuhkan agar total laba kotor tidak turun setelah diskon 10% |
| rekomendasi | teks | Saran tindakan |

### pola_jam.csv
| Kolom | Tipe | Arti |
|---|---|---|
| jam | int | Jam 9–23, lalu 0–1 (urutan jam operasional) |
| total_struk | int | Total struk penjualan pada jam itu (tanpa struk berjam 00:00 yang diragukan) |
| omzet | int | Total nominal (Rp) |
| item | int | Total item |
| rata2_struk_per_hari | float | `total_struk / 60 hari beroperasi` |
| porsi_struk_pct | float | Persentase dari semua struk |

### dataset_jam_ramai.csv (untuk model prediksi jam ramai)
1 baris = 1 hari operasional x 1 jam (60 x 17 = 1.020 baris). Slot jam 00 dan 01 adalah lanjutan malam pada tanggal yang sama. Jam tanpa transaksi bernilai 0.

| Kolom | Tipe | Arti |
|---|---|---|
| tanggal, jam | tanggal, int | Kunci unik |
| jumlah_struk | int | **Target** yang disarankan |
| omzet_rp, qty_item | int | Target alternatif (jangan dipakai sebagai fitur) |
| hari, dow | teks, int | Nama hari; dow 0 = Senin … 6 = Minggu |
| is_weekend | 0/1 | Sabtu/Minggu |
| split | teks | `train` (sebelum 20 Okt 2026) atau `test` (20 Okt – 9 Nov 2026) |

### dataset_jam_ramai_fitur.csv (data siap model, dibuat `wadah/fitur.py`)
1 baris = 1 hari operasional x 1 jam (1.020 baris). Semua fitur untuk tanggal D dihitung **hanya dari hari beroperasi sebelum D**.

| Kolom | Tipe | Arti |
|---|---|---|
| tanggal, hari, jam | tanggal, teks, int | Kunci baris |
| urutan_jam | int | 0 = 09.00 … 16 = 01.00 (urutan jam operasional) |
| dow, is_weekend | int, 0/1 | Hari (0 = Senin) dan akhir pekan |
| rata_jam_tipe | float | Rata-rata struk pada jam itu untuk tipe hari yang sama (hari kerja/akhir pekan), dari riwayat |
| rata_jam | float | Rata-rata struk pada jam itu dari semua hari riwayat |
| porsi_jam | float | Porsi struk jam itu terhadap semua struk riwayat (0–1) |
| rata_jam_7hari | float | Rata-rata struk pada jam itu selama 7 hari beroperasi terakhir |
| lag_jam_hari_lalu | float | Jumlah struk pada jam itu di hari beroperasi sebelumnya |
| rata_struk_harian_7 | float | Rata-rata struk per hari selama 7 hari beroperasi terakhir |
| struk_hari_lalu | float | Total struk di hari beroperasi sebelumnya |
| n_riwayat | int | Jumlah hari beroperasi sebelum tanggal ini |
| jumlah_struk | int | **Target regresi** |
| qty_item, omzet_rp | int | Target alternatif (jangan dipakai sebagai fitur) |
| ramai | 0/1 | **Label klasifikasi**: 1 bila `jumlah_struk` ≥ 3 |
| split | teks | `train` (sebelum 20 Okt 2026) / `test` |
| boleh_latih | 0/1 | 1 bila `n_riwayat` ≥ 3 (3 hari pertama tidak dipakai melatih) |

### dataset_harian_fitur.csv (forecasting gelas)
1 baris = 1 hari operasional dengan transaksi (60 baris). Fitur dari hari beroperasi sebelumnya saja.

| Kolom | Tipe | Arti |
|---|---|---|
| tanggal, hari, dow, is_weekend | – | Kalender |
| hari_ke | int | Hari sejak data pertama (tidak dipakai model, disimpan untuk analisis tren) |
| rata_gelas_7 | float | Rata-rata gelas 7 hari beroperasi terakhir |
| gelas_hari_lalu | float | Gelas di hari beroperasi sebelumnya |
| gelas_hari_sama_lalu | float | Gelas pada hari yang sama (misalnya Sabtu) terakhir |
| rata_gelas_hari_sama | float | Rata-rata gelas pada hari yang sama dari seluruh riwayat |
| n_riwayat | int | Jumlah hari beroperasi sebelumnya |
| gelas | int | **Target forecasting** |
| qty_item, jumlah_struk, omzet_bersih_rp | int | Nilai aktual lain hari itu (jangan dipakai sebagai fitur) |
| split, boleh_latih | – | Sama seperti di atas |

### prediksi_jam_7hari.csv (folder model dan data_untuk_tim)
| Kolom | Tipe | Arti |
|---|---|---|
| basis | teks | `terkini` (pola sampai data terakhir) / `pencatatan_normal` (pola 1 Sep–8 Okt, saat satu pesanan = satu struk) |
| tanggal, hari, jam | – | Waktu yang diprediksi (7 hari setelah data terakhir) |
| prediksi_struk | float | Perkiraan jumlah struk (model regresi) |
| peluang_ramai | float | Peluang jam itu ramai, 0–1 (model klasifikasi) |
| ramai | 0/1 | 1 bila `peluang_ramai` ≥ ambang yang dipilih dari data latih (0,6) |
| peringkat_hari_ini | int | Peringkat jam berdasarkan `prediksi_struk` dalam hari itu (1 = tersibuk) |
| label | teks | `Ramai` (ramai = 1), `Sedang` (3 jam tersibuk hari itu atau prediksi ≥ 1 struk), `Sepi` |

### prediksi_harian_7hari.csv
| Kolom | Tipe | Arti |
|---|---|---|
| basis, tanggal, hari | – | Sama seperti di atas |
| prediksi_gelas | float | Perkiraan gelas hari itu (model forecasting) |
| prediksi_struk_harian | float | Jumlah `prediksi_struk` 17 jam |
| jam_puncak | int | Jam dengan `prediksi_struk` tertinggi |
| jumlah_jam_ramai | int | Jumlah jam berlabel ramai |
| perkiraan_biji_kopi_gram, perkiraan_susu_uht_ml, perkiraan_krimer_bubuk_gram | float | `prediksi_gelas` x rata-rata pemakaian bahan per gelas dari campuran menu yang terjual |

### model/metrik_model.csv
Satu baris per model per tugas (`tugas`): `MAE_CV_latih` (walk-forward di data latih, dipakai memilih model), `MAE_uji`, `RMSE_uji`, `tepat_jam_puncak_top3_pct`, `ambang_peluang`, `F1_CV_latih`, `Precision_uji`, `Recall_uji`, `F1_uji`, `ROC-AUC_uji`, `PR-AUC_uji`, `total_prediksi`, `total_aktual`. Kolom yang tidak relevan untuk tugas tertentu kosong.

### laporan_cek_data.csv
`kelompok`, `pemeriksaan`, `lolos` (True/False), `detail`. Dibuat oleh `python -m wadah.cek_data`. Baris berkelompok "Catatan kualitas pencatatan" adalah informasi, bukan lolos/gagal.

### pemakaian_bahan.csv
| Kolom | Tipe | Arti |
|---|---|---|
| satuan_pakai | teks | `gram`, `ml`, atau `pcs` |
| total_pakai | float | Total pemakaian teoretis dalam satuan_pakai |
| total_biaya_rp | float | Estimasi biaya bahan |
| jumlah_tampil, satuan_tampil | float, teks | Total dalam kg/liter/pcs agar mudah dibaca |
| rata2_per_hari_beroperasi | float | `jumlah_tampil / 60` |
| porsi_biaya_pct | float | Persentase terhadap total biaya bahan |

### hpp_vs_catatan_owner.csv
| Kolom | Tipe | Arti |
|---|---|---|
| nama_owner | teks | Nama menu seperti ditulis owner |
| hpp_owner_rp | float | HPP per gelas menurut catatan owner |
| alokasi_operasional_rp | float | Alokasi biaya operasional per gelas dari owner (Rp1.000) |
| id_menu, nama_menu | teks | Menu di master POS |
| hpp_rp | float | HPP hitungan notebook (resep x harga bahan) |
| selisih_rp | float | `hpp_rp - hpp_owner_rp` (0 atau ±1 karena pembulatan) |
| laba_setelah_alokasi_rp | float | `15.000 - hpp_owner_rp - alokasi_operasional_rp` |

### pengeluaran_berlabel.csv
| Kolom | Tipe | Arti |
|---|---|---|
| tanggal | tanggal | Tanggal belanja (diisi ke bawah dari baris pertama kelompok) |
| keterangan | teks | Nama barang yang dibeli |
| qty_teks | teks | Jumlah seperti ditulis owner (misalnya "1 kg", "2 L"); kosong bila tidak ditulis |
| jumlah_rp | int | Nominal belanja |
| kategori | teks | Label: `Bahan baku`, `Perlengkapan`, `Transportasi` |
| masuk_hpp | bool | True bila biaya masuk HPP (bahan baku) |
| dibayar_oleh | teks | Yang membayar (Galang) |

### validasi_wawancara.csv
`aspek`, `keterangan_owner` (dari wawancara), `temuan_data` (hasil analisis data).

### hasil_cek_angka.csv
`indikator`, `hasil_notebook`, `pembanding`, `sumber_pembanding`, `cocok` (True/False).

---

## C. Data siap impor database (folder `data_untuk_tim/impor_database/`)

Nama kolom sama dengan kolom tabel di skema database tim. Kolom `..._name` dan `..._code` dipakai untuk memetakan relasi ke `id` saat impor.

| File | Kolom | Catatan |
|---|---|---|
| menus.csv | code, name, category, price, is_cup, is_active, data_status, source_note | category: Kopi / Non-kopi / Camilan |
| ingredients.csv | name, unit, purchase_price, pack_size, data_status, source_note, is_active | `unit_price` dihitung database (kolom generated) |
| addons.csv | name, price, is_active | Shot, Sirup |
| recipe_items.csv | menu_code, addon_name, ingredient_name, qty, role, data_status, source_note | Tiap baris milik satu menu **atau** satu tambahan |
| transactions.csv | code, staff_name, payment_method, occurred_at, status, cancel_reason, canceled_by_name, canceled_at, note, data_status | code = nomor struk POS; waktu WITA (+08:00); status SELESAI / BATAL |
| transaction_items.csv | transaction_code, line_no, menu_code, qty, unit_price, hpp_status | Tanpa baris PlayBox; refund sebagian sudah dikurangi |
| playbox_rentals.csv | source_code, staff_name, occurred_at, duration_hours, amount, status, data_status | Sewa PlayBox dari struk |
| expense_categories.csv | name, in_hpp | Bahan baku (in_hpp True), Perlengkapan, Transportasi |
| expenses.csv | code, staff_name, spent_at, description, amount, category_name, payment_method, data_status, status | Nota September dari record owner; payment_method kosong karena tidak dicatat |
