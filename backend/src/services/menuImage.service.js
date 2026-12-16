const crypto = require('crypto');
const pool = require('../db/pool');
const { fail } = require('../utils/http');

const MAX_BYTES = 600 * 1024;

// Jenis file ditentukan dari isi (magic bytes), bukan dari klaim pengirim
function detectMime(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

function parseDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw fail(400, 'Format gambar tidak valid. Gunakan JPG, PNG, atau WebP.');
  const data = Buffer.from(match[2], 'base64');
  if (!data.length) throw fail(400, 'Gambar kosong');
  if (data.length > MAX_BYTES) throw fail(413, 'Gambar terlalu besar (maksimal 600 KB setelah diperkecil)');
  const mime = detectMime(data);
  if (!mime || mime !== match[1]) throw fail(400, 'Isi file bukan gambar JPG, PNG, atau WebP yang valid');
  return { mime, data };
}

async function listVersions() {
  const { rows } = await pool.query('SELECT menu_id, version FROM menu_images ORDER BY menu_id');
  return rows;
}

async function getImage(menuId) {
  const { rows } = await pool.query(
    'SELECT mime_type, data, version FROM menu_images WHERE menu_id = $1',
    [menuId]
  );
  return rows[0] || null;
}

async function setImage(menuId, dataUrl) {
  const { mime, data } = parseDataUrl(dataUrl);
  const exists = await pool.query('SELECT 1 FROM menus WHERE id = $1', [menuId]);
  if (!exists.rows[0]) throw fail(404, 'Menu tidak ditemukan');

  const version = crypto.createHash('sha1').update(data).digest('hex').slice(0, 12);
  await pool.query(
    `INSERT INTO menu_images (menu_id, mime_type, data, version)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (menu_id) DO UPDATE
     SET mime_type = EXCLUDED.mime_type, data = EXCLUDED.data,
         version = EXCLUDED.version, updated_at = now()`,
    [menuId, mime, data, version]
  );
  return { menu_id: Number(menuId), version };
}

async function removeImage(menuId) {
  const result = await pool.query('DELETE FROM menu_images WHERE menu_id = $1', [menuId]);
  return result.rowCount > 0;
}

module.exports = { listVersions, getImage, setImage, removeImage, parseDataUrl };
