const pool = require('../db/pool');

function toWitaDateString(value = null) {
  const target = value ? new Date(value) : new Date();
  if (Number.isNaN(target.getTime())) {
    throw new Error(`Tanggal tidak valid untuk refreshAiDailySummary: ${value}`);
  }
  // Format YYYY-MM-DD sesuai zona waktu Asia/Makassar (WITA, UTC+8)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

async function refreshAiDailySummary(dateOrTimestamp = null, db = pool) {
  try {
    // tanggal yang diubah + hari ini, supaya snapshot stok terbaru ikut update
    const days = new Set([toWitaDateString(dateOrTimestamp), toWitaDateString()]);
    for (const day of days) {
      await db.query(
        'SELECT public.refresh_ai_daily_summary($1::date, $1::date)',
        [day]
      );
    }
  } catch (err) {
    console.error('Gagal me-refresh ai_daily_summary:', err.message);
  }
}

module.exports = { refreshAiDailySummary, toWitaDateString };