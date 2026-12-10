import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { answerCv } from '../../testing/answer-cv';
import { CvStore } from './cv.store';

describe('CvStore', () => {
  let http: HttpTestingController;
  let store: CvStore;

  /** Lets the resource take in what was answered. */
  const settle = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService({ lang: 'es-MX' }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(CvStore);

    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await settle();
  });

  afterEach(() => {
    http.verify();
  });

  it('loads the CV in Spanish first', () => {
    expect(store.cv()?.profile.name).toBe('Nombre');
    expect(store.locale()).toBe('es-MX');
  });

  it('keeps the Spanish CV, and its language, while the English one loads', async () => {
    store.toggleLanguage();
    TestBed.tick();

    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('en-US');
    expect(store.cv()?.profile.name).toBe('Nombre');
    expect(store.locale()).toBe('es-MX');

    answerCv(http, 'en-US', 'Name');
    await settle();

    expect(store.cv()?.profile.name).toBe('Name');
    expect(store.locale()).toBe('en-US');
  });

  it('toggles back to Spanish', async () => {
    store.toggleLanguage();
    TestBed.tick();
    answerCv(http, 'en-US', 'Name');
    await settle();

    store.toggleLanguage();
    TestBed.tick();
    answerCv(http, 'es-MX', 'Nombre');
    await settle();

    expect(store.cv()?.profile.name).toBe('Nombre');
    expect(store.locale()).toBe('es-MX');
  });
});
