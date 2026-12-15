import Joi from 'joi';

export const databaseValidationSchema = Joi.object({
  PG_HOST: Joi.string().required(),
  PG_PORT: Joi.string().required(),
  PG_USERNAME: Joi.string().required(),
  PG_PASSWORD: Joi.string().required(),
  PG_DATABASE: Joi.string().required(),
}).unknown(true);
