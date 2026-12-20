require('dotenv').config();
const app = require('./app');
const pool = require('./db/pool');

const PORT = process.env.PORT || 3000;

async function ensureTransactionBackdatedColumns() {
  await pool.query(`
    ALTER TABLE transactions
      ADD COLUMN IF NOT EXISTS is_backdated BOOLEAN NOT NULL DEFAULT FALSE
  `);
  await pool.query(`
    ALTER TABLE transactions
      ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
  `);
}

ensureTransactionBackdatedColumns()
  .then(() => console.log('Kolom transaksi susulan siap'))
  .catch((err) => console.error('Migrasi kolom transaksi susulan gagal:', err.message))
  .finally(() => {
    app.listen(PORT, () => console.log(`API jalan di port ${PORT}`));
  });