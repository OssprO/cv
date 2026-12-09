import type { Core } from '@strapi/strapi';

import { requiredList } from '../src/config/required';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  // Behind nginx, take the client's address from the one X-Forwarded-For entry nginx adds, so a
  // client cannot spoof it. Off by default: without a proxy in front, the header is the client's.
  proxy: {
    koa: env.bool('BEHIND_PROXY', false),
    maxIpsCount: 1,
  },
  app: {
    keys: requiredList(env, 'APP_KEYS'),
  },
});
