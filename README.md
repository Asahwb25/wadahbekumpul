# Wadah Berkumpul

Monorepo aplikasi UMKM **Wadah Berkumpul** yang mengelola operasional kafe,
serta beberapa layanan AI untuk prediksi jam ramai, rekomendasi promo,
klasifikasi pengeluaran, dan chatbot admin.

## Masalah dan Tujuan

Wadah Berkumpul membutuhkan pencatatan penjualan per transaksi, rekonsiliasi
kas, pemantauan HPP dan stok, prediksi jam ramai, serta rekomendasi promo.
Masalah utama yang ditangani adalah pencatatan yang tidak konsisten,
ketidakteraturan shift dan pembatalan, kesulitan menghitung HPP, serta
perlunya prediksi operasional berdasarkan data historis.

## Sumber Data

- Data POS: workbook struk dan detail menu.
- Catatan owner: workbook HPP, harga bahan, resep, dan pengeluaran.
- Dataset Data Science: `Data_Science/data/dataset_wadah_berkumpul.xlsx` dan
  `kerjaan-DS/update_wadah_berkumpul/data/record_wadah_berkumpul.xlsx`.
- PostgreSQL/Neon: transaksi, shift, staff, stok, pengeluaran, dan kas.
- Dataset sintetis: pengujian intent dan klasifikasi pengeluaran chatbot.

## Evaluasi Singkat Model

Model Jam Ramai:
- Ridge MAE uji: 0,9693
- Baseline historis MAE uji: 0,9666
- Model belum mengungguli baseline secara konsisten.

Model gelas harian:
- Random Forest MAE uji: 14,6998
- Baseline tujuh hari MAE uji: 10,7738
- Model belum mengungguli baseline.

Chatbot:
- Intent lokal Macro-F1: 0,9819
- Pengeluaran test A: 0,8741
- Pengeluaran test B: 0,9500

## Arsitektur

```text
Browser / pengguna
      |
      v
Frontend React + Vite
      |
      v
Backend Express + PostgreSQL
      |
      +--> Busy Hours API (FastAPI)
      +--> Promo Recommender API (FastAPI)
      +--> Expense Classifier API (FastAPI + Gemini)
      +--> Chatbot API (FastAPI + Gemini)
      +--> Chatbot Lokal (FastAPI + TF-IDF + Linear SVC)
```

## Komponen utama

| Komponen | Teknologi | Lokasi |
|---|---|---|
| Frontend | React 19, Vite, React Router, Axios, Tailwind CSS, Lucide | `src/` |
| Backend utama | Node.js, Express 5, PostgreSQL, JWT, Joi, Swagger | `backend/` |
| Prediksi jam ramai | Python, FastAPI, HTTPX | `Ai_Engginer/busy-hours/` |
| Rekomendasi promo | Python, FastAPI, HTTPX | `Ai_Engginer/promo-recommender/` |
| Klasifikasi pengeluaran | Python, FastAPI, HTTPX, Gemini API | `Ai_Engginer/expense-classifier/` |
| Chatbot Gemini | Python, FastAPI, HTTPX, Gemini API, PostgreSQL/psycopg | `Ai_Engginer/chatbotAPI/` |
| Chatbot lokal | Python, FastAPI, scikit-learn, joblib, PostgreSQL/psycopg | `Ai_Engginer/ChatbotLokal/` |

Dokumentasi khusus setiap layanan tersedia pada README masing-masing:

- [Prediksi jam ramai](Ai_Engginer/busy-hours/README.md)
- [Rekomendasi promo](Ai_Engginer/promo-recommender/README.md)
- [Klasifikasi pengeluaran](Ai_Engginer/expense-classifier/README.md)
- [Chatbot Gemini](Ai_Engginer/chatbotAPI/README.md)
- [Chatbot lokal](Ai_Engginer/ChatbotLokal/README.md)

## Dependensi

### Frontend

Dependensi utama frontend didefinisikan oleh `package.json`:

- React, React DOM, React Router DOM
- Axios
- Lucide React
- Tailwind CSS, PostCSS, Autoprefixer
- Vite dan plugin React
- Oxlint

### Backend Node.js

Dependensi utama didefinisikan oleh `backend/package.json`:

- Express dan CORS
- PostgreSQL driver `pg`
- JSON Web Token dan bcryptjs
- Joi
- dotenv
- Swagger UI Express dan YAML
- Nodemon untuk pengembangan

### Layanan Python

Setiap layanan FastAPI memiliki `requirements.txt` masing-masing.

| Layanan | Library utama |
|---|---|
| Busy Hours | FastAPI, Uvicorn, HTTPX, python-dotenv, tzdata |
| Promo Recommender | FastAPI, Uvicorn, HTTPX, python-dotenv, tzdata |
| Expense Classifier | FastAPI, Uvicorn, HTTPX, python-dotenv, tzdata |
| Chatbot Gemini | FastAPI, Uvicorn, HTTPX, python-dotenv, tzdata, psycopg[binary] |
| Chatbot Lokal | FastAPI, Uvicorn, joblib, scikit-learn, psycopg[binary], HTTPX, tzdata |

Gemini dipanggil melalui **Google Generative Language REST API** menggunakan
HTTPX; repository ini tidak memakai package Gemini SDK. Kunci autentikasi
disimpan pada environment variable `GEMINI_API_KEY`.

`requirements-dev.txt` pada masing-masing layanan Python menambahkan
`pytest` untuk pengujian.

## Persyaratan

- Node.js dan npm
- Python 3.10 atau lebih baru
- PostgreSQL atau koneksi database Neon
- Kunci Gemini untuk layanan yang memakai Gemini

## Menjalankan aplikasi

### 1. Backend utama

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Isi minimal `DATABASE_URL`, `JWT_SECRET`, dan `FRONTEND_URL` pada
`backend/.env`. Backend default berjalan pada port `3000`.

### 2. Frontend

```powershell
npm install
Copy-Item src\.env.example src\.env
npm run dev
```

Frontend default dibuka oleh Vite pada `http://localhost:5173`.

### 3. Layanan AI

Jalankan setiap layanan di terminal terpisah. Contoh untuk Busy Hours:

```powershell
cd Ai_Engginer\busy-hours
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Ulangi pola yang sama untuk:

- `Ai_Engginer/promo-recommender`
- `Ai_Engginer/expense-classifier`
- `Ai_Engginer/chatbotAPI`
- `Ai_Engginer/ChatbotLokal`

Untuk Chatbot Lokal, latih model sebelum menjalankan API:

```powershell
cd Ai_Engginer\ChatbotLokal
python train.py
```

## Variabel lingkungan

### Frontend

| Variabel | Fungsi |
|---|---|
| `VITE_API_URL` | Base URL backend utama |

### Backend utama

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | Koneksi PostgreSQL/Neon |
| `PORT` | Port backend; default `3000` |
| `FRONTEND_URL` | Origin frontend untuk CORS |
| `JWT_SECRET` | Secret token JWT |
| `ADMIN_PIN` | PIN admin jika digunakan autentikasi terkait |

### Kredensial API kafe

Layanan AI yang mengambil data kafe memakai variabel berikut:

| Variabel | Fungsi |
|---|---|
| `CAFE_API_BASE_URL` | Base URL API kafe |
| `CAFE_ADMIN_ID` | ID admin kafe |
| `CAFE_ADMIN_PIN` | PIN admin kafe |
| `DATABASE_URL` | Opsional untuk akses Neon langsung |

### Keamanan dan Gemini

| Variabel | Fungsi |
|---|---|
| `PROMO_API_KEY` | API key prediksi jam ramai atau rekomendasi promo |
| `CLASSIFIER_API_KEY` | API key Expense Classifier |
| `CHATBOT_API_KEY` | API key Chatbot Gemini |
| `CHATBOT_LOCAL_API_KEY` | API key Chatbot Lokal |
| `GEMINI_API_KEY` | Kunci Google Generative Language API |
| `GEMINI_MODEL` | Nama model, contoh `gemini-3.5-flash-lite` |
| `MAX_CONTEXT_DAYS` | Batas historis data yang dikirim/diproses |

Jangan commit `.env`, connection string, API key, PIN, atau secret lain.
API key hanya digunakan server dan dikirim ke layanan sebagai header
`X-API-Key`. Gemini hanya menerima konteks yang dibutuhkan; kredensial dan
identitas sensitif harus tetap disaring.

## Endpoint ringkas

| Layanan | Endpoint utama |
|---|---|
| Backend utama | `/api/v1/...` |
| Busy Hours | `GET /api/v1/forecast/busy-hours`, `GET /api/v1/forecast/week` |
| Promo Recommender | `GET /api/v1/promos/recommendations`, `GET /api/v1/promos/sales-ranking` |
| Expense Classifier | `POST /api/v1/expenses/classify` |
| Chatbot Gemini | `POST /api/v1/chat` |
| Chatbot Lokal | `POST /api/v1/chat`, `GET /health` |

Setiap layanan FastAPI menyediakan Swagger UI pada `/docs` dan health check
sesuai README layanan. Contoh header:

```text
X-API-Key: <api-key-layanan>
```

## Pengujian

Frontend:

```powershell
npm run build
npm run lint
```

Layanan Python:

```powershell
cd Ai_Engginer\busy-hours
python -m pytest -q
```

Ulangi untuk layanan lain yang memiliki folder `tests/`.

## Deploy APIs di Railway Free (tanpa kartu)

`Data_Science/`, `Ai_Engginer/busy-hours/`, dan
`Ai_Engginer/promo-recommender/` adalah service FastAPI terpisah. Prediksi pada
halaman Laporan memakai model Data Science dari `Data_Science/`.

URL backend publik yang sedang digunakan:

```text
https://wadahbakintul-production.up.railway.app
```

URL AI berikut telah memberikan respons `status: ok` pada endpoint `/health`:

| Layanan | URL publik |
|---|---|
| Expense Classifier | `https://expense-classifier-api-production.up.railway.app` |
| Busy Hours | `https://busy-hours-api-production.up.railway.app` |
| Promo Recommender | `https://promo-recommender-api-production.up.railway.app` |
| Chatbot Gemini | `https://chatbot-api-production-f06a9f96.up.railway.app` |
| Chatbot Lokal | `https://chatbot-local-production.up.railway.app` |

API Data Science belum memiliki URL publik pada dokumentasi proses ini.
Health check membuktikan layanan aktif, sedangkan pengujian endpoint bisnis
tetap memerlukan API key yang valid.

1. Buat project di Railway dan pilih plan **Free**. Jangan pilih/aktifkan plan
   berbayar.
2. Buat tiga service dari repository ini. Untuk masing-masing service, atur
   **Root Directory** sesuai tabel berikut; Railway akan memakai `Dockerfile`
   yang ada di folder itu.

   | Service | Root Directory |
   |---|---|
   | `data-science-api` | `/Data_Science` |
   | `busy-hours-api` | `/Ai_Engginer/busy-hours` |
   | `promo-recommender-api` | `/Ai_Engginer/promo-recommender` |

3. Isi **Variables** pada service AI Engineering: atur `CAFE_ADMIN_ID`,
   `CAFE_ADMIN_PIN`, dan `PROMO_API_KEY` menggunakan nilai rahasia milik server.
   Buat nilai `PROMO_API_KEY` yang berbeda untuk tiap service. Pada
   `busy-hours-api`, tambahkan `GEMINI_API_KEY` jika ingin insight Gemini dan
   `GEMINI_MODEL=gemini-3.5-flash-lite`. Kedua service itu sebaiknya memakai
   `TIMEZONE=Asia/Makassar`. Jangan commit atau mengirim secret ke frontend/chat.
4. Di pengaturan **Networking** masing-masing service, pilih **Generate Domain**
   untuk mendapatkan URL publik `*.up.railway.app`.
5. Uji `https://<domain>/health` (tanpa API key). Endpoint bisnis memerlukan header
   `X-API-Key` dengan key milik service terkait:
   - Busy Hours: `/api/v1/forecast/busy-hours`
   - Rekomendasi promo: `/api/v1/promos/recommendations?source=summary`

6. Atur `DATA_SCIENCE_API_KEY` di service `data-science-api` dan backend dengan
   nilai rahasia yang sama. Pada backend aplikasi web, atur `DATA_SCIENCE_API_URL`
   ke domain `data-science-api`. Halaman Laporan hanya memakai model Data Science.
   API ini membaca data dan artefak di folder `Data_Science/`; perbarui CSV sumber
   serta artefak model tersebut untuk memperbarui prediksi.

Railway Free mencantumkan kredit penggunaan $5/bulan dan batas 0,5 GB RAM per
service. Service dapat tidur setelah beberapa menit tanpa aktivitas dan request
pertama setelah tidur bisa lebih lambat. Pantau pemakaian di dashboard dan jangan
menambahkan metode pembayaran atau upgrade jika ingin tetap tanpa biaya. Periksa
detail plan terbaru di [halaman harga Railway](https://railway.com/pricing).

Dokumentasi pengujian dan kontrak tambahan:

- [Catatan pengujian](TESTING.md)
- [Evaluasi model Data Science](Data_Science/EVALUASI_MODEL.md)
- [API Data Science](Data_Science/api_ds/README.md)
- [Dokumentasi OpenAPI backend](backend/docs/openapi.yaml)

## Dokumentasi Hasil WEB

**Halaman Login dan Pemilihan Akun Staff**
![Halaman Login](images/login.jpeg)
Halaman ini merupakan halaman awal aplikasi yang digunakan untuk proses autentikasi pengguna. Pengguna dapat memilih akun staff yang telah terdaftar sesuai dengan identitas dan jadwal kerja masing-masing. Setelah memilih akun, pengguna diminta memasukkan PIN untuk melakukan verifikasi sebelum masuk ke aplikasi.
Selain akses staff, tersedia juga pilihan **Login sebagai Admin** yang memungkinkan admin masuk menggunakan hak akses khusus untuk mengelola aplikasi.

**Halaman Input Password**

![Halaman Input](images/masukadmin.png)
Halaman ini merupakan lapisan verifikasi keamanan yang muncul saat pengguna memilih akses khusus Admin atau Owner. Pengguna diminta memasukkan PIN admin untuk memastikan hanya pihak berwenang yang dapat membuka fitur pengelolaan sistem. Jika batal atau tidak memiliki akses, pengguna dapat menutup modal ini dan kembali ke alur pemilihan akun awal.

**Role Admin**

1. **Beranda/Dashboard**
![Halaman Beranda](images/Dashboard.png)
Halaman ini merupakan ringkasan utama untuk admin yang menampilkan gambaran penjualan, HPP, laba kotor, jumlah cup terjual, serta laba rugi harian secara terpadu. Di dalamnya juga terdapat grafik penjualan per jam, peringatan data resep yang belum lengkap, catatan pemakaian bahan teoretis, serta ringkasan pendapatan PlayBox dan pengeluaran

2. **Halaman Kasir Admin**
![Halaman kasiradmin](images/Kasiradmin.png)
Halaman ini digunakan oleh admin untuk mencatat transaksi penjualan secara langsung saat shift admin sedang aktif. Admin dapat mencari atau menyaring menu berdasarkan kategori, menambahkan item ke daftar pesanan baru, mengatur modifier seperti less ice atau more sugar, memilih metode pembayaran QRIS maupun tunai, lalu menyimpan transaksi atau mengakhiri shift admin.

3. **Halaman Riwayat Transaksi**
![Halaman riwayattransaksi](images/riwayattransaksi.png)
Halaman ini digunakan untuk menelusuri dan memantau seluruh transaksi penjualan yang telah tercatat di sistem. Pengguna dapat melihat ringkasan penjualan berhasil maupun yang dibatalkan, menyaring data berdasarkan tanggal, status, atau kata kunci, serta membuka nota atau menghapus catatan transaksi sesuai kebutuhan.

4. **Halaman Sewa Playbox**
![Halaman riwayattransaksi](images/sewaplaybox.png)
Halaman ini digunakan oleh admin untuk mencatat sesi penyewaan PlayBox baru beserta durasi dan metode pembayarannya. Selain menghitung total biaya secara otomatis berdasarkan tarif per jam, panel di sisi kanan menampilkan pendapatan sewa hari ini serta daftar sesi terbaru yang sudah tercatat.

5. **Halaman Riwayat Playbox**
![Halaman riwayatplaybox](images/riwayatplaybox.png)
Halaman ini digunakan untuk menelusuri sesi penyewaan PlayBox berdasarkan tanggal beserta total pendapatan, jumlah sesi, dan akumulasi waktu sewanya. Pengguna dapat mencari sesi tertentu, memfilter berdasarkan status selesai atau dibatalkan, serta melihat durasi, tarif per jam, staf bertugas, dan metode pembayaran.

6. **Halaman Pengeluaran**
![Halaman Beranda](images/pengeluaran.png)
Halaman ini digunakan admin untuk mencatat belanja dan biaya harian sekaligus memantau total pengeluaran seluruh staf pada hari berjalan. Selain mengisi nominal, tanggal, kategori, dan metode pembayaran, pengguna juga dapat memanfaatkan saran kategori AI serta melengkapi detail kemasan agar pembelian bahan baku ikut memperbarui data bahan.

7. **Halaman Riwayat Pengeluaran**
![Halaman Beranda](images/riwayatpengeluaran.png)
Halaman ini menampilkan daftar historis seluruh pengeluaran yang pernah diinput oleh admin maupun staf. Pengguna dapat menyaring catatan berdasarkan rentang tanggal, kategori, atau pencarian teks, melihat identitas penginput serta rincian bahan, dan membatalkan catatan tertentu bila diperlukan.

8. **Halaman Daftar Menu**
![Halaman Beranda](images/Daftarmenu.png)
Halaman ini digunakan oleh admin untuk melihat dan mengelola seluruh katalog menu yang dijual beserta harga jual, HPP, dan margin keuntungannya. Admin dapat mencari atau menyaring menu berdasarkan kategori maupun kondisi resep, serta memantau status kelengkapan resep dan melakukan pengeditan atau penghapusan data.

9. **Halaman Daftar Bahan**
![Halaman Beranda](images/Daftarbahan.png)
Halaman ini digunakan untuk mengelola data master bahan baku beserta kemasan dan harganya. Admin dapat menambahkan bahan baru, mencari bahan yang sudah ada, mengubah atau menghapus data, serta memanfaatkan perhitungan otomatis biaya per satuan sebagai dasar penyusunan resep dan HPP.

10. **Halaman Stok Bahan**
![Halaman riwayattransaksi](images/stokbahan.png)
Halaman ini digunakan oleh admin untuk memantau ketersediaan bahan baku sekaligus menetapkan saldo awal fisik dari kemasan utuh maupun sisa kemasan terbuka. Di bagian bawah ditampilkan ringkasan stok per bahan lengkap dengan kolom pencarian untuk membantu pelacakan pemakaian secara otomatis.

11. **Halaman Tambah Menu & HPP**
![Halaman riwayattransaksi](images/tambahmenudanhpp.png)
Halaman ini digunakan oleh admin untuk menambahkan menu atau add-on baru sekaligus menyusun resep per porsi. Pengguna dapat mengisi informasi dasar, mengunggah foto, memilih kategori, dan menentukan takaran bahan agar sistem menghitung HPP, laba kotor, serta persentase margin secara otomatis.

12. **Halaman Kasir Akhir Hari**
![Halaman riwayattransaksi](images/Kasirakhirhari.png)
Halaman ini digunakan oleh admin untuk melakukan rekonsiliasi penutupan kas harian dengan mencocokkan uang tunai fisik dan penerimaan QRIS yang benar-benar diterima terhadap catatan sistem. Pengguna dapat memilih tanggal, mengisi nominal hitungan tunai serta QRIS untuk melihat selisih otomatis (dengan penanda jika melebihi batas 2%), memeriksa checklist kesiapan sebelum tutup termasuk peringatan kelengkapan resep, lalu menyimpan rekap kas hari ini atau langsung membuka riwayat kas akhir.

13. **Halaman Riwayat Kasir Akhir**
![Halaman Beranda](images/riwayatkasirakhirhari.png)
Halaman ini berfungsi sebagai arsip rekapitulasi penutupan kas untuk meninjau kembali kecocokan pencatatan sistem dengan perhitungan fisik maupun QRIS berdasarkan tanggal, lengkap dengan ringkasan rekap, akumulasi selisih, serta penanda khusus jika ditemukan selisih.

14. **Halaman Laporan**
![Halaman Beranda](images/laporan1.png)
![Halaman Beranda](images/laporan2.png)
![Halaman Beranda](images/laporan3.png)
Halaman ini merupakan pusat analitik keuangan dan operasional yang membantu admin memantau performa Wadah Berkumpul secara bulanan maupun harian. Di bagian atas ditampilkan ringkasan penjualan bersih, laba kotor, pengeluaran di luar HPP, dan laba rugi, diikuti visualisasi margin per menu serta peta pola jam ramai transaksi
Bagian lanjutan dari halaman laporan ini menyajikan proyeksi jumlah gelas dan transaksi untuk 7 hari ke depan berdasarkan model analitik historis. Selain itu, tersedia fitur prediksi jam ramai dengan opsi peralihan antara layanan AI dan model data science untuk membantu perencanaan shift serta stok.
Bagian bawah halaman laporan ini menampilkan grafik tren omzet harian agar admin dapat membaca fluktuasi pendapatan dari waktu ke waktu. Di bawahnya terdapat rekomendasi promo berbasis AI yang mengidentifikasi menu paling lambat laku dalam rentang waktu tertentu sebagai bahan pertimbangan diskon tanpa menerapkannya secara otomatis.

15. **Halaman Kelola Staff**
![Halaman Beranda](images/kelolastaff.png)
Halaman ini digunakan oleh admin untuk mengelola data akun staf yang terdaftar di sistem, mulai dari menambah staf baru, mengubah informasi, hingga mengaktifkan atau menonaktifkan akses. Admin dapat mengatur nama, PIN login, serta pembagian shift, sementara staf yang berstatus aktif akan otomatis muncul di layar pemilihan peran saat aplikasi dibuka.

16. **Halaman Tarif Playbox**
![Halaman riwayattransaksi](images/tarifplaybox.png)
Halaman ini digunakan oleh admin untuk mengatur dan memperbarui harga sewa PlayBox per jam. Perubahan tarif yang disimpan akan berlaku untuk sesi penyewaan baru tanpa mengubah catatan sewa yang sudah terinput sebelumnya

17. **Halaman Panduan**
![Halaman Beranda](images/panduanadmin.png)
Halaman ini merupakan pusat panduan operasional yang disusun khusus untuk membantu admin memahami alur kerja Wadah Berkumpul dari buka hingga tutup. Di dalamnya terdapat rincian langkah per tahap yang dapat dibuka sesuai kebutuhan, dilengkapi ringkasan urutan operasional harian serta pintasan ke halaman yang paling sering digunakan.


**Role Staff**

1. **Beranda**
![Halaman Beranda](images/berandastaff.png)
Halaman ini merupakan dashboard awal untuk staf kasir yang merangkum performa kerja pribadi pada hari tersebut. Di dalamnya ditampilkan penjualan harian, jumlah cup terjual, informasi shift aktif, tombol pintasan ke fitur utama seperti kasir, sewa PlayBox, dan pengeluaran, serta daftar transaksi terakhir staf

2. **Kasir**
![Halaman Beranda](images/kasirstaff.png)
Halaman ini digunakan oleh staf kasir untuk mencatat transaksi penjualan harian sesuai shift yang sedang aktif. Pengguna dapat mencari atau menyaring menu berdasarkan kategori, menambahkan item ke daftar pesanan baru, mengatur modifier seperti less ice atau more sugar, memilih metode pembayaran QRIS maupun tunai, lalu menyimpan transaksi agar tercatat atas nama staf yang bertugas.

3. **Riwayat Saya**
![Halaman Beranda](images/riwayattransaksikasir.png)
Halaman ini merupakan tampilan riwayat penjualan yang difokuskan pada transaksi milik staf yang bersangkutan. Pengguna dapat memantau ringkasan penjualan berhasil, jumlah transaksi sukses maupun dibatalkan, menyaring data berdasarkan tanggal atau kata kunci, serta meninjau detail transaksi yang tercatat.

4. **Sewa Playbox**
![Halaman riwayattransaksi](images/sewaplayboxkasir.png)
Halaman ini merupakan tampilan pencatatan sewa PlayBox untuk staf kasir dengan alur perhitungan tarif otomatis yang terpisah dari pendapatan menu. Perbedaannya terletak pada pengaturan durasi yang dilengkapi tombol tambah-kurang serta ringkasan di sisi kanan yang berfokus pada catatan sewa milik staf pada hari tersebut.

5. **Pengeluaran**
![Halaman Beranda](images/pengeluarankasir.png)
Halaman ini merupakan tampilan pencatatan pengeluaran yang disesuaikan untuk staf kasir dengan formulir input yang sama seperti versi admin. Perbedaannya terletak pada pembatasan ringkasan di sisi kanan, yang hanya menampilkan pengeluaran pribadi staf yang sedang login tanpa memperlihatkan akumulasi pengeluaran keseluruhan toko.

6. **Riwayat Pengeluaran**
![Halaman Beranda](images/riwayatpengeluarankasir.png)
Halaman ini menampilkan daftar historis pengeluaran yang dicatat secara pribadi oleh staf yang sedang login. Pengguna dapat menyaring catatan berdasarkan rentang tanggal, kategori, atau kata kunci, memeriksa rincian bahan maupun alasan pembatalan, serta membatalkan entri tertentu sesuai kebutuhan.

7. **Stok Bahan**
![Halaman riwayattransaksi](images/stokbahankasir.png)
Halaman ini merupakan tampilan pemantauan stok bahan baku khusus staf kasir yang bersifat informatif. Staf dapat mencari dan melihat sisa bahan, jumlah kemasan utuh, maupun status kemasan terbuka tanpa memiliki akses untuk mengubah atau menyimpan saldo awal fisik.

8. **Panduan Staff**
![Halaman Beranda](images/panduankasir.png)
Halaman ini merupakan panduan praktis bagi staf kasir untuk menjalankan tugas harian secara konsisten. Isinya merangkum langkah pencatatan transaksi, penyewaan, hingga pengeluaran, sekaligus memberi penanda khusus pada fitur yang hanya dapat diakses oleh admin agar pembagian peran tetap jelas.
