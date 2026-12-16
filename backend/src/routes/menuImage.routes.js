const router = require('express').Router();
const controller = require('../controllers/menuImage.controller');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/', requireAuth, controller.list);
router.get('/:menuId', controller.get);
router.put('/:menuId', requireAdmin, controller.set);
router.delete('/:menuId', requireAdmin, controller.remove);

module.exports = router;
