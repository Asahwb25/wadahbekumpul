const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { fail } = require('../utils/http');

async function adminLogin(staffId, pin) {
  const { rows } = await pool.query(
    `SELECT id, name, role, pin_hash FROM staff
     WHERE id = $1 AND role = 'admin' AND is_active = TRUE`,
    [staffId]
  );
  const admin = rows[0];
  const valid = admin && (await bcrypt.compare(pin, admin.pin_hash));
  if (!valid) return null;

  const token = jwt.sign(
    { id: admin.id, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
  return { token, staff: { id: admin.id, name: admin.name, role: admin.role } };
}

async function login(staffId, pin) {
  const { rows } = await pool.query(
    `SELECT id, name, role, pin_hash FROM staff
     WHERE id = $1 AND is_active = TRUE`,
    [staffId]
  );
  const user = rows[0];
  const valid = user && user.pin_hash && (await bcrypt.compare(pin, user.pin_hash));
  if (!valid) return null;

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
  return { token, staff: { id: user.id, name: user.name, role: user.role } };
}

async function changePin(staffId, oldPin, newPin) {
  const { rows } = await pool.query(
    `SELECT pin_hash FROM staff WHERE id = $1 AND is_active = TRUE`,
    [staffId]
  );
  const user = rows[0];
  if (!user) throw fail(404, 'Akun tidak ditemukan');

  const valid = user.pin_hash && await bcrypt.compare(oldPin, user.pin_hash);
  if (!valid) throw fail(400, 'PIN lama salah');

  const hash = await bcrypt.hash(newPin, 10);
  await pool.query('UPDATE staff SET pin_hash = $1 WHERE id = $2', [hash, staffId]);
}

module.exports = { adminLogin, login, changePin };