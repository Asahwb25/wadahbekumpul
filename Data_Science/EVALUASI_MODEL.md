# Evaluasi model Data Science

Evaluasi ini merangkum hasil yang tersimpan di `model/metrik_model.csv` dan
metadata `model/prediksi.json`. Hasil bukan bukti bahwa model siap digunakan
untuk keputusan operasional.

## Data dan metode

- Artefak menyatakan data mencakup 60 hari operasional hingga 9 November 2026.
- Pemisahan latih/uji berdasarkan waktu; batas data uji adalah 20 Oktober 2026.
  Implementasi menyatakan 47 hari latih dan 12 hari uji.
- Fitur untuk suatu tanggal dihitung hanya dari riwayat sebelum tanggal itu.
  Validasi silang berjalan secara temporal (*walk-forward*), bukan pembagian
  acak.
- Label “jam ramai” ditetapkan sebagai sedikitnya 3 struk dalam satu jam.
- Pemilihan model dilakukan dari validasi silang data latih. Data uji dipakai
  untuk evaluasi akhir, bukan untuk memilih model.
- Baseline regresi jam adalah rata-rata historis menurut jam dan tipe hari;
  baseline klasifikasi adalah aturan jam ramai 20.00–23.59. Untuk jumlah gelas
  harian, baseline yang dibandingkan mencakup rata-rata tujuh hari terakhir
  dan rata-rata per hari dalam seminggu.

## Hasil pada data uji

| Tugas | Model terpilih | Hasil validasi silang | Hasil uji dan pembanding |
|---|---|---|---|
| Regresi jumlah struk per jam | Linear Regression (Ridge) | MAE 1.2593; baseline historis 1.1558 | MAE 0.9693, sedikit lebih buruk dari baseline historis 0.9666. Jam puncak aktual masuk tiga teratas prediksi pada 36.36% hari, sama dengan baseline historis. |
| Klasifikasi jam ramai | Random Forest, ambang peluang 0.65 | F1 0.4459; baseline aturan 0.4740 | F1 0.2564 dibanding baseline 0.2456; precision 0.1667, recall 0.5556, PR-AUC 0.2192 dibanding baseline 0.1232. |
| Prediksi gelas per hari | Random Forest | MAE 10.2084; baseline rata-rata per hari dalam seminggu 11.5457 | MAE 14.6998; baseline rata-rata tujuh hari terakhir 10.7738. Total prediksi model 378.3 gelas dibanding aktual 211 gelas pada data uji. |

MAE dinyatakan dalam struk per jam untuk tugas regresi jam dan gelas per hari
untuk tugas prediksi harian. Nilai lebih kecil lebih baik. Baris baseline
klasifikasi memakai ambang peluang 0.5; ambang model terpilih dipilih dari
validasi silang data latih.

## Interpretasi dan keterbatasan

- Regresi jam terpilih tidak mengungguli baseline pada MAE uji, dan ketepatan
  menemukan jam tersibuk masih rendah.
- Klasifikasi sedikit meningkatkan F1/PR-AUC di uji, tetapi precision rendah:
  mayoritas jam yang ditandai ramai bukan kelas ramai aktual pada ambang ini.
- Model gelas harian jauh lebih buruk daripada baseline tujuh hari pada data
  uji dan cenderung memperkirakan total terlalu tinggi.
- Jumlah periode uji pendek dan pola pencatatan struk berubah. Kode membatasi
  skenario `pencatatan_normal` sampai 8 Oktober 2026; sejak 9 Oktober, beberapa
  pesanan dicatat sebagai satu struk. Perubahan cara pencatatan membatasi
  keterbandingan jumlah struk antarperiode.
- Harga bahan dan resep memengaruhi perhitungan HPP serta perkiraan kebutuhan
  bahan. Periksa sumber `data/bahan_baku.csv` dan `data/resep.csv` sebelum
  menggunakan hasil tersebut.

**Kesimpulan:** perlakukan prediksi sebagai demonstrasi/eksperimen, bukan
rekomendasi operasional yang sudah tervalidasi. Kumpulkan data yang lebih
panjang dan konsisten, lalu evaluasi ulang dengan pembagian waktu dan baseline
yang sama sebelum mengandalkannya.

## Cara mereproduksi

Dari folder `Data_Science`, dengan dependensi di `requirements.txt` tersedia:

```powershell
python -m wadah.model
```

Perintah tersebut melatih model ulang dan menulis metrik serta prediksi ke
`model/`. Hasil dapat berubah sesuai data sumber dan versi dependensi; tinjau
perbedaan artefak sebelum menyimpannya. Pengujian yang sudah dijalankan dan
prasyarat pemeriksaan integritas dijelaskan di
[`../TESTING.md`](../TESTING.md).
