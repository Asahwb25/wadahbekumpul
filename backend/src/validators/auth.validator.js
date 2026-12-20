const Joi = require('joi');

const adminLoginSchema = Joi.object({
  staff_id: Joi.number().integer().positive().required(),
  pin: Joi.string().min(4).max(12).required(),
});

const loginSchema = Joi.object({
  staff_id: Joi.number().integer().positive().required(),
  pin: Joi.string().min(4).max(12).required(),
}).required();

const changePinSchema = Joi.object({
  old_pin: Joi.string().pattern(/^\d{4,12}$/).required(),
  new_pin: Joi.string().pattern(/^\d{4,12}$/).required(),
  confirm_pin: Joi.string().valid(Joi.ref('new_pin')).required(),
}).required();

module.exports = { adminLoginSchema, loginSchema, changePinSchema };