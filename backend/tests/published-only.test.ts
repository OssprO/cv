import { describe, expect, it } from 'vitest';

import { asksForPublished } from '../src/middlewares/published-only';

describe('asksForPublished', () => {
  it.each([
    ['/api/jobs', {}],
    ['/api/jobs', { status: 'published' }],
    ['/api/profile', { locale: 'en-US' }],
    // Outside the REST API, e.g. the admin panel reading drafts.
    ['/content-manager/collection-types/api::job.job', { status: 'draft' }],
    ['/apiary', { status: 'draft' }],
  ])('lets %s %o through', (path, query) => {
    expect(asksForPublished(path, query, '/api')).toBe(true);
  });

  it.each([
    ['/api/jobs', { status: 'draft' }],
    ['/api/profile', { status: 'draft' }],
    ['/api', { status: 'draft' }],
    ['/api/jobs', { status: ['published', 'draft'] }],
    ['/api/jobs', { status: '' }],
    // The router matches routes whatever their case.
    ['/API/jobs', { status: 'draft' }],
    ['/Api/profile', { status: 'draft' }],
  ])('stops %s %o', (path, query) => {
    expect(asksForPublished(path, query, '/api')).toBe(false);
  });

  it('compares a prefix configured in capitals without case too', () => {
    expect(asksForPublished('/api/jobs', { status: 'draft' }, '/API')).toBe(false);
  });
});
