import type { Core } from '@strapi/strapi';

import { required } from '../src/config/required';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  'users-permissions': {
    config: {
      // The plugin would write a random one to .env in development; ask for it like the others.
      jwtSecret: required(env, 'JWT_SECRET'),
    },
  },
});
