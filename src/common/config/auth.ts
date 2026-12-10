import { ConfigType, registerAs } from '@nestjs/config';
import * as Joi from 'joi';

const JWT_ACCESS_TTL_DEFAULT = 604800; // 7 days in seconds change to 3600 for 1 hour in seconds
const JWT_REFRESH_TTL_DEFAULT = 604800; // 7 days in seconds

export const authValidationSchema = Joi.object({
  JWT_SECRET: Joi.string().required(),
  JWT_REFRESH_SECRET: Joi.string().required(),
});

export const authConfig = registerAs('auth', () => ({
  secret: process.env.JWT_SECRET ?? 'default_jwt_secret',
  refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'default_jwt_refresh_secret',
  accessTtl: JWT_ACCESS_TTL_DEFAULT,
  refreshTtl: JWT_REFRESH_TTL_DEFAULT,
}));

export type AuthVariables = ConfigType<typeof authConfig>;
