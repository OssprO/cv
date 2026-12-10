import { registerLocaleData } from '@angular/common';
import localeEsMX from '@angular/common/locales/es-MX';
import { bootstrapApplication } from '@angular/platform-browser';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

registerLocaleData(localeEsMX, 'es-MX');

bootstrapApplication(AppComponent, appConfig).catch((err: unknown) => {
  console.error(err);
});
