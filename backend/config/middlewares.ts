import type { Core } from '@strapi/strapi';

export default ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => [
  'strapi::logger',
  'strapi::errors',
  'strapi::security',
  {
    name: 'strapi::cors',
    config: {
      // In production the site and the API share an origin, and in development the frontend
      // reaches the API through its dev-server proxy, so no origin needs CORS unless listed here.
      origin: env.array('CORS_ORIGINS', []),
      // Only public, anonymous reads are meant to cross origins.
      credentials: false,
      methods: ['GET', 'HEAD', 'OPTIONS'],
    },
  },
  'strapi::query',
  'global::published-only',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];
