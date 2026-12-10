import type { Core } from '@strapi/strapi';

import { required } from '../src/config/required';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Database<'postgres'> => ({
  connection: {
    client: 'postgres',
    // No fallbacks: a missing setting stops the start instead of connecting with a guess.
    connection: {
      host: required(env, 'DATABASE_HOST'),
      port: env.int('DATABASE_PORT', 5432),
      database: required(env, 'DATABASE_NAME'),
      user: required(env, 'DATABASE_USERNAME'),
      password: required(env, 'DATABASE_PASSWORD'),
      ssl: env.bool('DATABASE_SSL', false) && {
        ca: env('DATABASE_SSL_CA', undefined),
        rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
      },
    },
    pool: { min: env.int('DATABASE_POOL_MIN', 2), max: env.int('DATABASE_POOL_MAX', 10) },
    acquireConnectionTimeout: env.int('DATABASE_CONNECTION_TIMEOUT', 60000),
  },
});
