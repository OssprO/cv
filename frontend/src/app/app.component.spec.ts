import { provideHttpClient } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { AppComponent } from './app.component';
import { TimeCircleComponent } from './components/time-circle/time-circle.component';

/** Stands in for the time circle, which needs a real canvas. */
@Component({ selector: 'cv-time-circle', template: '' })
class TimeCircleStubComponent {
  readonly education = input<unknown>();
  readonly freelances = input<unknown>();
  readonly jobs = input<unknown>();
}

/** Answers the five requests the CV makes in one language, with a profile named `name`. */
function answerCv(http: HttpTestingController, lang: string, name: string): void {
  const requests = http.match((request) => request.params.get('locale') === lang);
  expect(requests.map((request) => request.request.url.split('/').pop()).sort()).toEqual([
    'educations',
    'freelances',
    'jobs',
    'profile',
    'skills',
  ]);
  for (const request of requests) {
    const isProfile = request.request.url.endsWith('/profile');
    request.flush({ data: isProfile ? { name, languages: [] } : [] });
  }
}

function shownName(fixture: ComponentFixture<AppComponent>): string | undefined {
  return (fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent.trim();
}

describe('AppComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<AppComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({ lang: 'es-MX' }),
      ],
    }).overrideComponent(AppComponent, {
      remove: { imports: [TimeCircleComponent] },
      add: { imports: [TimeCircleStubComponent] },
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AppComponent);
  });

  afterEach(() => {
    http.verify();
  });

  it('asks Strapi for exactly what the page shows', () => {
    TestBed.tick();

    const queries = http
      .match(() => true)
      .map(({ request }) => {
        const params = request.params
          .keys()
          .flatMap((key) => (request.params.getAll(key) ?? []).map((value) => `${key}=${value}`));
        return `${request.method} ${request.url.split('/').pop() ?? ''}?${params.sort().join('&')}`;
      })
      .sort();

    // Without a populate, Strapi leaves the relation out of the answer, silently.
    expect(queries).toEqual([
      'GET educations?locale=es-MX&sort=end:desc',
      'GET freelances?locale=es-MX&populate[0]=technologies&sort=end:desc',
      'GET jobs?locale=es-MX&populate[0]=projects&populate[1]=technologies&sort=end:desc',
      'GET profile?locale=es-MX&populate[0]=social&populate[1]=languages',
      'GET skills?locale=es-MX&populate=skills.skills',
    ]);
    for (const request of http.match(() => true)) {
      request.flush({ data: [] });
    }
  });

  it('loads and shows the CV in Spanish', async () => {
    TestBed.tick();
    expect(shownName(fixture)).toBeUndefined();

    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    expect(shownName(fixture)).toBe('Nombre');
  });

  it('keeps the current CV on screen while the other language loads', async () => {
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();

    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('en-US');
    expect(shownName(fixture)).toBe('Nombre');

    answerCv(http, 'en-US', 'Name');
    await fixture.whenStable();

    expect(shownName(fixture)).toBe('Name');
  });

  it('toggles back to Spanish', async () => {
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();
    answerCv(http, 'en-US', 'Name');
    await fixture.whenStable();

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    expect(shownName(fixture)).toBe('Nombre');
  });
});
