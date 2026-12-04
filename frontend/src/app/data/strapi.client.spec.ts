import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { StrapiClient } from './strapi.client';

describe('StrapiClient', () => {
  let http: HttpTestingController;
  let strapi: StrapiClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    strapi = TestBed.inject(StrapiClient);
  });

  afterEach(() => {
    http.verify();
  });

  it('calls the API on the same origin and unwraps the data', async () => {
    const answer = firstValueFrom(strapi.get<string[]>('jobs', 'es-MX'));

    http.expectOne('/api/jobs?locale=es-MX').flush({ data: ['a'], meta: {} });

    expect(await answer).toEqual(['a']);
  });

  it("passes Strapi's errors on, with their status", async () => {
    const answer = firstValueFrom(strapi.get('jobs', 'es-MX'));

    http.expectOne('/api/jobs?locale=es-MX').flush(null, { status: 500, statusText: 'Boom' });

    const error = await answer.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(500);
  });
});
