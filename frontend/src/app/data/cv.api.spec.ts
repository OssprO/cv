import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { CvApi } from './cv.api';

describe('CvApi', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ends today what has no end yet, and keeps the ends it has', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 19:00 in Mexico on November 30 is already December 1 in UTC.
    vi.setSystemTime(new Date('2026-12-01T01:00:00Z'));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    const cv = firstValueFrom(TestBed.inject(CvApi).load('es-MX'));
    const ongoing = { start: '2020-01-01', end: null };
    const finished = { start: '2010-01-01', end: '2015-06-01' };
    for (const request of http.match(() => true)) {
      const path = request.request.url.split('/').pop();
      request.flush({ data: path === 'profile' ? {} : [ongoing, finished] });
    }
    const { jobs, freelances, education } = await cv;

    for (const periods of [jobs, freelances, education]) {
      expect(periods.map((period) => period.end)).toEqual(['2026-11-30', '2015-06-01']);
    }
    http.verify();
  });
});
