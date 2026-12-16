const Joi = require('joi');

// Data URL base64; 600 KB biner menjadi sekitar 800 KB teks
const setImageSchema = Joi.object({
  image: Joi.string().max(850000).required(),
}).required();

module.exports = { setImageSchema };
