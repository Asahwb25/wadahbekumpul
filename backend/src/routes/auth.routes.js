const router = require('express').Router();
const controller = require('../controllers/auth.controller');

router.post('/admin-login', controller.adminLogin);

const { requireAdmin } = require('../middleware/auth');
const { requireAuth } = require('../middleware/auth');

router.get('/me', requireAdmin, (req, res) => {
  res.json({ status: 'success', data: req.user });
});

router.post('/login', controller.login);
router.post('/change-pin', requireAuth, controller.changePin);

module.exports = router;