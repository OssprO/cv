import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService()],
    });
  });

  it('starts in Spanish', () => {
    TestBed.createComponent(AppComponent);

    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('es-MX');
  });

  it('toggles between Spanish and English', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    const translate = TestBed.inject(TranslateService);

    app.toggleLanguage();
    expect(translate.getCurrentLang()).toBe('en-US');

    app.toggleLanguage();
    expect(translate.getCurrentLang()).toBe('es-MX');
  });
});
