# Wadah Berkumpul

Monorepo aplikasi UMKM **Wadah Berkumpul** yang mengelola operasional kafe,
serta beberapa layanan AI untuk prediksi jam ramai, rekomendasi promo,
klasifikasi pengeluaran, dan chatbot admin.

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

## Deploy Railway

Setiap FastAPI dapat dideploy sebagai service terpisah:

1. Buat service baru dari repository.
2. Atur Root Directory sesuai lokasi layanan.
3. Isi environment variables pada service.
4. Dockerfile layanan akan digunakan untuk build.
5. Generate domain publik dan uji `/health` sebelum menguji endpoint bisnis.

Contoh Root Directory:

| Service | Root Directory |
|---|---|
| Busy Hours | `/Ai_Engginer/busy-hours` |
| Promo Recommender | `/Ai_Engginer/promo-recommender` |
| Expense Classifier | `/Ai_Engginer/expense-classifier` |
| Chatbot Gemini | `/Ai_Engginer/chatbotAPI` |
| Chatbot Lokal | `/Ai_Engginer/ChatbotLokal` |

Untuk dua layanan yang memakai Docker Render, lihat konfigurasi yang dibahas
pada README Busy Hours dan Promo Recommender. Deploy paid/free harus tetap
memperhatikan batas kredit, memori, dan cold start plan aktif.
