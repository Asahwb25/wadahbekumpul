const service = require('../services/menuImage.service');
const { setImageSchema } = require('../validators/menuImage.validator');
const { handleError, validate, isId } = require('../utils/http');

const badId = (res) => res.status(400).json({ status: 'fail', message: 'ID menu tidak valid' });

async function list(req, res, next) {
  try {
    res.json({ status: 'success', data: await service.listVersions() });
  } catch (err) {
    handleError(err, res, next);
  }
}

// Publik supaya bisa dipakai langsung di <img src>. Gambar menu bukan data sensitif.
async function get(req, res, next) {
  try {
    if (!isId(req.params.menuId)) return badId(res);
    const image = await service.getImage(req.params.menuId);
    if (!image) return res.status(404).json({ status: 'fail', message: 'Menu ini belum punya gambar' });

    const etag = `"${image.version}"`;
    if (req.headers['if-none-match'] === etag) return res.status(304).end();

    res.set({
      'Content-Type': image.mime_type,
      ETag: etag,
      // Dengan ?v=<versi> alamat berubah tiap gambar diganti, jadi aman di-cache lama
      'Cache-Control': req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    return res.send(image.data);
  } catch (err) {
    return handleError(err, res, next);
  }
}

async function set(req, res, next) {
  try {
    if (!isId(req.params.menuId)) return badId(res);
    const v = validate(setImageSchema, req.body, res);
    if (!v) return;
    res.json({ status: 'success', data: await service.setImage(req.params.menuId, v.image) });
  } catch (err) {
    handleError(err, res, next);
  }
}

async function remove(req, res, next) {
  try {
    if (!isId(req.params.menuId)) return badId(res);
    const removed = await service.removeImage(req.params.menuId);
    if (!removed) return res.status(404).json({ status: 'fail', message: 'Menu ini belum punya gambar' });
    return res.json({ status: 'success', message: 'Gambar dihapus' });
  } catch (err) {
    return handleError(err, res, next);
  }
}

module.exports = { list, get, set, remove };
