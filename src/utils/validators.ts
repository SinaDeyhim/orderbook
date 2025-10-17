import Joi from 'joi';

export const createOrderSchema = Joi.object({
  pair: Joi.string()
    .pattern(/^[A-Z]+-[A-Z]+$/)
    .required()
    .messages({
      'string.pattern.base': 'Pair must be in format XXX-YYY (e.g., BTC-USD)',
    }),
  side: Joi.string().valid('buy', 'sell').required(),
  price: Joi.number().positive().required().messages({
    'number.positive': 'Price must be a positive number',
  }),
  quantity: Joi.number().positive().required().messages({
    'number.positive': 'Quantity must be a positive number',
  }),
});

export const pairParamSchema = Joi.string()
  .pattern(/^[A-Z]+-[A-Z]+$/)
  .required()
  .messages({
    'string.pattern.base': 'Pair must be in format XXX-YYY (e.g., BTC-USD)',
  });

export const orderIdParamSchema = Joi.string()
  .uuid()
  .required()
  .messages({
    'string.uuid': 'Order ID must be a valid UUID',
  });
