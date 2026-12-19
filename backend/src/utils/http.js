function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const isId = (v) => /^\d+$/.test(v);

// ---------- Pesan kesalahan berbahasa manusia ----------
const LABELS = {
  name: 'Nama', description: 'Deskripsi', category: 'Kategori', menu_category: 'Kategori menu',
  price: 'Harga', amount: 'Nominal', qty: 'Jumlah', pin: 'PIN', reason: 'Alasan', note: 'Catatan',
  question: 'Pertanyaan', staff_id: 'Staff', menu_id: 'Menu', addon_id: 'Tambahan',
  ingredient_id: 'Bahan', category_id: 'Kategori', payment_method: 'Metode pembayaran',
  duration_hours: 'Durasi sewa', purchase_price: 'Harga beli', pack_size: 'Isi kemasan', unit: 'Satuan',
  counted_amount: 'Hitungan kas', rate_per_hour: 'Tarif per jam', date: 'Tanggal', from: 'Tanggal awal',
  to: 'Tanggal akhir', items: 'Pesanan', shift_label: 'Shift', role: 'Peran', recipe: 'Resep',
  spent_at: 'Tanggal pengeluaran', occurred_at: 'Waktu transaksi', package_count: 'Jumlah kemasan',
  method: 'Metode', days: 'Jumlah hari', image: 'Gambar',
};
const MONEY = new Set(['price', 'amount', 'purchase_price', 'counted_amount', 'rate_per_hour']);

const labelOf = (key) => LABELS[key] ?? (typeof key === 'string' ? key.replace(/_/g, ' ') : 'Isian');

function friendly(detail) {
  const key = detail.path[detail.path.length - 1];
  const label = labelOf(key);
  const limit = detail.context?.limit;
  const fmt = (n) => (MONEY.has(key) ? `Rp${Number(n).toLocaleString('id-ID')}` : Number(n).toLocaleString('id-ID'));
  switch (detail.type) {
    case 'any.required': return `${label} wajib diisi`;
    case 'string.empty': return `${label} tidak boleh kosong`;
    case 'string.base': return `${label} harus berupa teks`;
    case 'string.min': return `${label} minimal ${limit} karakter`;
    case 'string.max': return `${label} maksimal ${limit} karakter`;
    case 'string.pattern.base':
    case 'string.pattern.name': return `Format ${label.toLowerCase()} tidak sesuai`;
    case 'number.base':
    case 'number.unsafe': return `${label} harus berupa angka`;
    case 'number.integer': return `${label} harus bilangan bulat`;
    case 'number.positive': return `${label} harus lebih dari 0`;
    case 'number.min': return `${label} minimal ${fmt(limit)}`;
    case 'number.max': return `${label} maksimal ${fmt(limit)}`;
    case 'number.greater': return `${label} harus lebih dari ${fmt(limit)}`;
    case 'number.less': return `${label} harus kurang dari ${fmt(limit)}`;
    case 'any.only':
    case 'any.invalid': return `${label} tidak valid`;
    case 'boolean.base': return `${label} harus berupa ya atau tidak`;
    case 'date.base':
    case 'date.format': return `${label} bukan tanggal yang valid`;
    case 'date.max': return `${label} tidak boleh di masa depan`;
    case 'array.base': return `${label} tidak valid`;
    case 'array.min': return `${label} minimal ${limit} item`;
    case 'array.max': return `${label} maksimal ${limit} item`;
    case 'array.unique': return `${label} tidak boleh ganda`;
    case 'object.unknown': return `Isian "${key}" tidak dikenal`;
    case 'object.base':
    case 'object.missing': return 'Data yang dikirim tidak lengkap';
    default: return `${label} tidak valid`;
  }
}

// Emoji, stiker, dan karakter kontrol tidak boleh masuk ke data teks
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/u;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function findBadText(value, key = null) {
  if (typeof value === 'string') {
    if (value.length > 5000) return null; // data besar (mis. gambar base64) dilewati
    return EMOJI.test(value) || CONTROL.test(value) ? { key, emoji: EMOJI.test(value) } : null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const bad = findBadText(item, key);
      if (bad) return bad;
    }
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const bad = findBadText(v, k);
      if (bad) return bad;
    }
  }
  return null;
}

function validate(schema, data, res) {
  const { error, value } = schema.validate(data);
  if (error) {
    res.status(400).json({ status: 'fail', message: friendly(error.details[0]) });
    return null;
  }
  const bad = findBadText(value);
  if (bad) {
    const label = labelOf(bad.key);
    res.status(400).json({
      status: 'fail',
      message: bad.emoji
        ? `${label} tidak boleh berisi emoji atau simbol gambar`
        : `${label} mengandung karakter yang tidak diizinkan`,
    });
    return null;
  }
  return value;
}

// ---------- Kesalahan dari database ----------
const DB_MESSAGES = {
  '23503': [400, 'Data terkait tidak ditemukan'],
  '23505': [409, 'Data sudah ada (nama duplikat)'],
  '23514': [400, 'Data tidak memenuhi aturan yang berlaku. Periksa kembali isiannya'],
  '23502': [400, 'Ada isian wajib yang masih kosong'],
  '22P02': [400, 'Format data tidak valid'],
  '22003': [400, 'Angka terlalu besar'],
  '22001': [400, 'Teks terlalu panjang'],
};

function handleError(err, res, next) {
  if (err.status) {
    return res.status(err.status).json({ status: 'fail', message: err.message });
  }
  const mapped = DB_MESSAGES[err.code];
  if (mapped) {
    return res.status(mapped[0]).json({ status: 'fail', message: mapped[1] });
  }
  return next(err);
}

module.exports = { fail, handleError, validate, isId };