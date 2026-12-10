import { expect, test, type APIResponse } from '@playwright/test';

import { DRAFT_ONLY_JOB, DRAFT_SENTINEL, JOBS } from '../fixtures/cv.ts';
import { ALLOWED_ORIGIN, API_URL } from '../support/ports.ts';

// What anyone can do with the API, straight to Strapi and without a token (ADR-0002). The seed
// left drafts behind and granted the Public role an update, as the March 2025 dump did.

test.use({ baseURL: API_URL });

const LISTS = ['jobs', 'freelances', 'educations', 'skills', 'technologies'];

async function expectNoDrafts(response: APIResponse) {
  const body = await response.text();
  expect(body).not.toContain(DRAFT_SENTINEL);
  expect(body).not.toContain(DRAFT_ONLY_JOB);
  expect(body).not.toContain('"publishedAt":null');
}

for (const list of LISTS) {
  test(`lists the published ${list} in both locales`, async ({ request }) => {
    for (const locale of ['es-MX', 'en-US']) {
      const response = await request.get(`/api/${list}`, { params: { locale } });
      expect(response.status()).toBe(200);
      const { data } = (await response.json()) as { data: unknown[] };
      expect(data.length).toBeGreaterThan(0);
      await expectNoDrafts(response);
    }
  });
}

test('serves the published jobs and profile, not their newer drafts', async ({ request }) => {
  const jobs = await request.get('/api/jobs', { params: { locale: 'es-MX' } });
  const { data } = (await jobs.json()) as { data: { name: string }[] };
  expect(data.map((job) => job.name)).toEqual(JOBS.map((job) => job.name));

  const profile = await request.get('/api/profile', { params: { locale: 'es-MX' } });
  expect(profile.status()).toBe(200);
  await expectNoDrafts(profile);
});

for (const path of [
  '/api/jobs?status=draft',
  '/api/jobs?status=published&status=draft',
  '/api/jobs?status=',
  '/api/profile?status=draft',
  '/API/jobs?status=draft',
  '/Api/profile?status=draft',
  '/api//jobs?status=draft',
]) {
  test(`refuses drafts: ${path}`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(400);
    await expectNoDrafts(response);
  });
}

test('ignores the old way of asking for drafts', async ({ request }) => {
  const response = await request.get('/api/jobs?publicationState=preview');
  await expectNoDrafts(response);
});

test('accepts asking for the published version', async ({ request }) => {
  expect((await request.get('/api/jobs?status=published')).status()).toBe(200);
});

test('does not serve one document by its id', async ({ request }) => {
  const { data } = (await (await request.get('/api/jobs')).json()) as {
    data: { documentId: string }[];
  };
  const job = data[0]?.documentId ?? 'missing';
  expect((await request.get(`/api/jobs/${job}`)).status()).toBe(403);
});

for (const [method, path] of [
  ['PUT', '/api/freelances/any'],
  ['POST', '/api/freelances'],
  ['DELETE', '/api/freelances/any'],
  ['POST', '/api/jobs'],
  ['PUT', '/api/profile'],
  ['DELETE', '/api/profile'],
  ['POST', '/api/technologies'],
  ['POST', '/api/auth/local/register'],
  ['POST', '/api/auth/local'],
  ['POST', '/api/auth/forgot-password'],
  ['GET', '/api/users'],
  ['GET', '/api/users/me'],
  ['GET', '/api/connect/github'],
] as const) {
  test(`forbids ${method} ${path}`, async ({ request }) => {
    const response = await request.fetch(path, {
      method,
      data: method === 'GET' ? undefined : { data: {} },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(403);
  });
}

test('does not say it is Strapi', async ({ request }) => {
  const response = await request.get('/api/jobs');
  expect(response.headers()['x-powered-by']).toBeUndefined();
});

test('lets no other site read the API with credentials', async ({ request }) => {
  const foreign = await request.get('/api/jobs', { headers: { Origin: 'https://evil.example' } });
  expect(foreign.headers()['access-control-allow-origin']).toBeUndefined();
  expect(foreign.headers()['access-control-allow-credentials']).toBeUndefined();

  const allowed = await request.get('/api/jobs', { headers: { Origin: ALLOWED_ORIGIN } });
  expect(allowed.headers()['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
  expect(allowed.headers()['access-control-allow-credentials']).toBeUndefined();

  const preflight = await request.fetch('/api/jobs', {
    method: 'OPTIONS',
    headers: { Origin: ALLOWED_ORIGIN, 'Access-Control-Request-Method': 'PUT' },
  });
  expect(preflight.headers()['access-control-allow-methods']).toBe('GET,HEAD,OPTIONS');
});
