const authService = require('../services/auth.service');
const { adminLoginSchema, loginSchema, changePinSchema } = require('../validators/auth.validator');
const { validate, handleError } = require('../utils/http');

async function adminLogin(req, res, next) {
  try {
    const { error, value } = adminLoginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ status: 'fail', message: error.details[0].message });
    }
    const result = await authService.adminLogin(value.staff_id, value.pin);
    if (!result) {
      return res.status(401).json({ status: 'fail', message: 'PIN salah' });
    }
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
}
async function login(req, res, next) {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ status: 'fail', message: error.details[0].message });
    }
    const result = await authService.login(value.staff_id, value.pin);
    if (!result) {
      return res.status(401).json({ status: 'fail', message: 'PIN salah' });
    }
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
}

async function changePin(req, res, next) {
  try {
    const value = validate(changePinSchema, req.body, res);
    if (!value) return;
    await authService.changePin(req.user.id, value.old_pin, value.new_pin);
    res.json({ status: 'success', message: 'PIN berhasil diperbarui' });
  } catch (err) {
    handleError(err, res, next);
  }
}

module.exports = { adminLogin, login, changePin };