import type { Core } from '@strapi/strapi';

const PUBLISHED = 'published';

/** Whether a request may go on: the REST API serves published documents only. */
export function asksForPublished(path: string, query: Record<string, unknown>, prefix: string) {
  // Strapi's router ignores case, so /API/jobs reaches the same route as /api/jobs.
  const route = path.toLowerCase();
  const base = prefix.toLowerCase();
  const restApi = route === base || route.startsWith(`${base}/`);
  return !restApi || query.status === undefined || query.status === PUBLISHED;
}

/**
 * Strapi lets anyone who may list a content type read its drafts too, with `?status=draft`.
 * The admin panel reads drafts through its own routes, outside the REST prefix.
 */
const publishedOnly: Core.MiddlewareFactory = (_config, { strapi }) => {
  const prefix = strapi.config.get<string>('api.rest.prefix', '/api');
  return async (ctx, next) => {
    if (!asksForPublished(ctx.path, ctx.query, prefix)) {
      ctx.badRequest('Only published content is available.');
      return;
    }
    await next();
  };
};

export default publishedOnly;
