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

![Halaman Input](images/masukadmin.png)
Halaman ini merupakan lapisan verifikasi keamanan yang muncul saat pengguna memilih akses khusus Admin atau Owner. Pengguna diminta memasukkan PIN admin untuk memastikan hanya pihak berwenang yang dapat membuka fitur pengelolaan sistem. Jika batal atau tidak memiliki akses, pengguna dapat menutup modal ini dan kembali ke alur pemilihan akun awal.

**Role Admin**

1. **Beranda/Dashboard**
![Halaman Beranda](images/Dashboard.png)
Halaman ini merupakan ringkasan utama untuk admin yang menampilkan gambaran penjualan, HPP, laba kotor, jumlah cup terjual, serta laba rugi harian secara terpadu. Di dalamnya juga terdapat grafik penjualan per jam, peringatan data resep yang belum lengkap, catatan pemakaian bahan teoretis, serta ringkasan pendapatan PlayBox dan pengeluaran

2. **Halaman Kasir Admin**
![Halaman kasiradmin](images/Kasiradmin.png)
Halaman ini digunakan oleh admin untuk mencatat transaksi penjualan secara langsung saat shift admin sedang aktif. Admin dapat mencari atau menyaring menu berdasarkan kategori, menambahkan item ke daftar pesanan baru, mengatur modifier seperti less ice atau more sugar, memilih metode pembayaran QRIS maupun tunai, lalu menyimpan transaksi atau mengakhiri shift admin.

4. **Halaman Riwayat Transaksi**
![Halaman riwayattransaksi](images/riwayattransaksi.png)
Halaman ini digunakan untuk menelusuri dan memantau seluruh transaksi penjualan yang telah tercatat di sistem. Pengguna dapat melihat ringkasan penjualan berhasil maupun yang dibatalkan, menyaring data berdasarkan tanggal, status, atau kata kunci, serta membuka nota atau menghapus catatan transaksi sesuai kebutuhan.

6. **Halaman Sewa Playbox**
![Halaman riwayattransaksi](images/sewaplaybox.png)
Halaman ini digunakan oleh admin untuk mencatat sesi penyewaan PlayBox baru beserta durasi dan metode pembayarannya. Selain menghitung total biaya secara otomatis berdasarkan tarif per jam, panel di sisi kanan menampilkan pendapatan sewa hari ini serta daftar sesi terbaru yang sudah tercatat.

7. **Halaman Riwayat Playbox**
![Halaman riwayatplaybox](images/riwayatplaybox.png)
Halaman ini digunakan untuk menelusuri sesi penyewaan PlayBox berdasarkan tanggal beserta total pendapatan, jumlah sesi, dan akumulasi waktu sewanya. Pengguna dapat mencari sesi tertentu, memfilter berdasarkan status selesai atau dibatalkan, serta melihat durasi, tarif per jam, staf bertugas, dan metode pembayaran.

8. **Halaman Pengeluaran**
![Halaman Beranda](images/pengeluaran.png)
Halaman ini digunakan admin untuk mencatat belanja dan biaya harian sekaligus memantau total pengeluaran seluruh staf pada hari berjalan. Selain mengisi nominal, tanggal, kategori, dan metode pembayaran, pengguna juga dapat memanfaatkan saran kategori AI serta melengkapi detail kemasan agar pembelian bahan baku ikut memperbarui data bahan.

9. **Halaman Riwayat Pengeluaran**
![Halaman Beranda](images/riwayatpengeluaran.png)
Halaman ini menampilkan daftar historis seluruh pengeluaran yang pernah diinput oleh admin maupun staf. Pengguna dapat menyaring catatan berdasarkan rentang tanggal, kategori, atau pencarian teks, melihat identitas penginput serta rincian bahan, dan membatalkan catatan tertentu bila diperlukan.

10. **Halaman Daftar Menu**
![Halaman Beranda](images/Daftarmenu.png)
Halaman ini digunakan oleh admin untuk melihat dan mengelola seluruh katalog menu yang dijual beserta harga jual, HPP, dan margin keuntungannya. Admin dapat mencari atau menyaring menu berdasarkan kategori maupun kondisi resep, serta memantau status kelengkapan resep dan melakukan pengeditan atau penghapusan data.

11. **Halaman Daftar Bahan**
![Halaman Beranda](images/Daftarbahan.png)
Halaman ini digunakan untuk mengelola data master bahan baku beserta kemasan dan harganya. Admin dapat menambahkan bahan baru, mencari bahan yang sudah ada, mengubah atau menghapus data, serta memanfaatkan perhitungan otomatis biaya per satuan sebagai dasar penyusunan resep dan HPP.

12. **Halaman Stok Bahan**
![Halaman riwayattransaksi](images/stokbahan.png)
Halaman ini digunakan oleh admin untuk memantau ketersediaan bahan baku sekaligus menetapkan saldo awal fisik dari kemasan utuh maupun sisa kemasan terbuka. Di bagian bawah ditampilkan ringkasan stok per bahan lengkap dengan kolom pencarian untuk membantu pelacakan pemakaian secara otomatis.

13. **Halaman Tambah Menu & HPP**
![Halaman riwayattransaksi](images/tambahmenudanhpp.png)
Halaman ini digunakan oleh admin untuk menambahkan menu atau add-on baru sekaligus menyusun resep per porsi. Pengguna dapat mengisi informasi dasar, mengunggah foto, memilih kategori, dan menentukan takaran bahan agar sistem menghitung HPP, laba kotor, serta persentase margin secara otomatis.

14. **Halaman Kasir Akhir Hari**
![Halaman riwayattransaksi](images/kasirakhirhari.png)
Halaman ini digunakan oleh admin untuk melakukan rekonsiliasi penutupan kas harian dengan mencocokkan uang tunai fisik dan penerimaan QRIS yang benar-benar diterima terhadap catatan sistem. Pengguna dapat memilih tanggal, mengisi nominal hitungan tunai serta QRIS untuk melihat selisih otomatis (dengan penanda jika melebihi batas 2%), memeriksa checklist kesiapan sebelum tutup termasuk peringatan kelengkapan resep, lalu menyimpan rekap kas hari ini atau langsung membuka riwayat kas akhir.

15. **Halaman Riwayat Kasir Akhir**
![Halaman Beranda](images/riwayatkasirakhirhari.png)
Halaman ini berfungsi sebagai arsip rekapitulasi penutupan kas untuk meninjau kembali kecocokan pencatatan sistem dengan perhitungan fisik maupun QRIS berdasarkan tanggal, lengkap dengan ringkasan rekap, akumulasi selisih, serta penanda khusus jika ditemukan selisih.

16. **Halaman Laporan**
![Halaman Beranda](images/laporan1.png)
![Halaman Beranda](images/laporan2.png)
![Halaman Beranda](images/laporan3.png)

Halaman ini merupakan pusat analitik keuangan dan operasional yang membantu admin memantau performa Wadah Berkumpul secara bulanan maupun harian. Di bagian atas ditampilkan ringkasan penjualan bersih, laba kotor, pengeluaran di luar HPP, dan laba rugi, diikuti visualisasi margin per menu serta peta pola jam ramai transaksi
Bagian lanjutan dari halaman laporan ini menyajikan proyeksi jumlah gelas dan transaksi untuk 7 hari ke depan berdasarkan model analitik historis. Selain itu, tersedia fitur prediksi jam ramai dengan opsi peralihan antara layanan AI dan model data science untuk membantu perencanaan shift serta stok.
Bagian bawah halaman laporan ini menampilkan grafik tren omzet harian agar admin dapat membaca fluktuasi pendapatan dari waktu ke waktu. Di bawahnya terdapat rekomendasi promo berbasis AI yang mengidentifikasi menu paling lambat laku dalam rentang waktu tertentu sebagai bahan pertimbangan diskon tanpa menerapkannya secara otomatis.

18. **Halaman Kelola Staff**
![Halaman Beranda](images/kelolastaff.png)
Halaman ini digunakan oleh admin untuk mengelola data akun staf yang terdaftar di sistem, mulai dari menambah staf baru, mengubah informasi, hingga mengaktifkan atau menonaktifkan akses. Admin dapat mengatur nama, PIN login, serta pembagian shift, sementara staf yang berstatus aktif akan otomatis muncul di layar pemilihan peran saat aplikasi dibuka.

19. **Halaman Tarif Playbox**
![Halaman riwayattransaksi](images/tarifplaybox.png)
Halaman ini digunakan oleh admin untuk mengatur dan memperbarui harga sewa PlayBox per jam. Perubahan tarif yang disimpan akan berlaku untuk sesi penyewaan baru tanpa mengubah catatan sewa yang sudah terinput sebelumnya

20. **Halaman Panduan**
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
