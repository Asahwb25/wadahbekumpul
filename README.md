## Deploy APIs di Railway Free (tanpa kartu)

`Data_Science/`, `Ai_Engginer/busy-hours/`, dan
`Ai_Engginer/promo-recommender/` adalah service FastAPI terpisah. Prediksi pada
halaman Laporan memakai model Data Science dari `Data_Science/`. Branch deployment yang disiapkan adalah
`deploy/railway-free-apis`.

1. Buat project di Railway dan pilih plan **Free**. Jangan pilih/aktifkan plan
   berbayar.
2. Buat tiga service dari repository `Aotow6/wadahbekumpul`, branch
   `deploy/railway-free-apis`. Untuk masing-masing service, atur **Root Directory**
   sesuai tabel berikut; Railway akan memakai `Dockerfile` yang ada di folder itu.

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

Dokumentasi Hasil WEB 

**Halaman Login dan Pemilihan Akun Staff**
![Halaman Login](images/login.jpeg)
Halaman ini merupakan halaman awal aplikasi yang digunakan untuk proses autentikasi pengguna. Pengguna dapat memilih akun staff yang telah terdaftar sesuai dengan identitas dan jadwal kerja masing-masing. Setelah memilih akun, pengguna diminta memasukkan PIN untuk melakukan verifikasi sebelum masuk ke aplikasi.
Selain akses staff, tersedia juga pilihan **Login sebagai Admin** yang memungkinkan admin masuk menggunakan hak akses khusus untuk mengelola aplikasi.

**Halaman Input Password**
![Halaman Input](main/images/masuk%20admin.png)
Halaman ini merupakan lapisan verifikasi keamanan yang muncul saat pengguna memilih akses khusus Admin atau Owner. Pengguna diminta memasukkan PIN admin untuk memastikan hanya pihak berwenang yang dapat membuka fitur pengelolaan sistem. Jika batal atau tidak memiliki akses, pengguna dapat menutup modal ini dan kembali ke alur pemilihan akun awal.

**Role Admin**
1.**Beranda/Dashboard**
