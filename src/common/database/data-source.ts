import 'dotenv/config';
import Joi from 'joi';
import { join } from 'path';
import { DataSource } from 'typeorm';
import type { DataSourceOptions } from 'typeorm';

export const validationSchema = Joi
  .object({
    PG_HOST: Joi.string().required(),
    PG_PORT: Joi.string().required(),
    PG_USERNAME: Joi.string().required(),
    PG_PASSWORD: Joi.string().required(),
    PG_DATABASE: Joi.string().required(),
  })
  .unknown(true);

const { value: envs, error } = validationSchema.validate(process.env);
if (error) {
  throw Error(`Config validation error: ${error.message}`);
}

const entitiesDir = join(
  import.meta.dirname,
  '..',
  '..',
  '**',
  '**',
  'entities',
  '*.entity{.ts,.js}',
);
const migrationsDir = join(import.meta.dirname, 'migrations', '*{.ts,.js}');

const options: DataSourceOptions = {
  type: 'postgres',
  host: `${envs.PG_HOST}`,
  port: parseInt(`${envs.PG_PORT}`),
  username: `${envs.PG_USERNAME}`,
  password: `${envs.PG_PASSWORD}`,
  database: `${envs.PG_DATABASE}`,
  entities: [entitiesDir],
  migrations: [migrationsDir],
  synchronize: false,
};

export const dataSource = new DataSource(options);
