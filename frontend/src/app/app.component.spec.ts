import { provideHttpClient } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { answerCv, failCv } from '../testing/answer-cv';
import { AppComponent } from './app.component';
import { TimeCircleComponent } from './components/time-circle/time-circle.component';

/** Stands in for the time circle, which needs a real canvas. */
@Component({ selector: 'cv-time-circle', template: '' })
class TimeCircleStubComponent {
  readonly education = input<unknown>();
  readonly freelances = input<unknown>();
  readonly jobs = input<unknown>();
}

function element(fixture: ComponentFixture<AppComponent>, selector: string): HTMLElement | null {
  return (fixture.nativeElement as HTMLElement).querySelector(selector);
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

  it('links the PDF of the CV on screen, not of the language still loading', async () => {
    const pdfLink = () =>
      (fixture.nativeElement as HTMLElement).querySelector('a[download]')?.getAttribute('href');
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();

    expect(shownName(fixture)).toBe('Nombre');
    expect(pdfLink()).toBe('/assets/CV_Osiel_Hernandez_2024_es-MX.pdf');

    answerCv(http, 'en-US', 'Name');
    await fixture.whenStable();

    expect(pdfLink()).toBe('/assets/CV_Osiel_Hernandez_2024_en-US.pdf');
  });

  it('shows that it is loading until the CV arrives', async () => {
    TestBed.tick();
    expect(element(fixture, '[role="status"]')).not.toBeNull();

    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    expect(element(fixture, '[role="status"]')).toBeNull();
  });

  it('says so when the CV cannot load, and loads it on retry', async () => {
    TestBed.tick();
    failCv(http, 'es-MX');
    await fixture.whenStable();

    expect(element(fixture, '.alert-danger')).not.toBeNull();
    expect(shownName(fixture)).toBeUndefined();

    element(fixture, '.alert-danger button')?.click();
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    expect(element(fixture, '.alert-danger')).toBeNull();
    expect(shownName(fixture)).toBe('Nombre');
  });

  it('keeps the CV on screen, with a notice, when the other language cannot load', async () => {
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();
    failCv(http, 'en-US');
    await fixture.whenStable();

    expect(shownName(fixture)).toBe('Nombre');
    expect(element(fixture, '.alert-warning')).not.toBeNull();

    element(fixture, '.alert-warning button')?.click();
    TestBed.tick();
    answerCv(http, 'en-US', 'Name');
    await fixture.whenStable();

    expect(element(fixture, '.alert-warning')).toBeNull();
    expect(shownName(fixture)).toBe('Name');
  });

  it('sets the document language and title from the CV on screen', async () => {
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await fixture.whenStable();

    expect(document.documentElement.lang).toBe('es-MX');
    expect(document.title).toBe('Nombre · CV');

    fixture.componentInstance.toggleLanguage();
    TestBed.tick();
    expect(document.documentElement.lang).toBe('es-MX');

    answerCv(http, 'en-US', 'Name');
    await fixture.whenStable();

    expect(document.documentElement.lang).toBe('en-US');
    expect(document.title).toBe('Name · CV');
  });
});
