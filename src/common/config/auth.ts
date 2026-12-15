import { ConfigType, registerAs } from '@nestjs/config';
import Joi from 'joi';

const JWT_ACCESS_TTL_DEFAULT = 900; // 15 minutes
const JWT_REFRESH_TTL_DEFAULT = 604800; // 7 days in seconds

export const authValidationSchema = Joi.object({
  JWT_SECRET: Joi.string().min(32).required(),
});

export const authConfig = registerAs('auth', () => ({
  secret: process.env.JWT_SECRET!,
  accessTtl: JWT_ACCESS_TTL_DEFAULT,
  refreshTtl: JWT_REFRESH_TTL_DEFAULT,
}));

export type AuthVariables = ConfigType<typeof authConfig>;
