import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { TimeCircleComponent } from './components/time-circle/time-circle.component';
import { CvApi } from './data/cv.api';
import { Cv } from './interfaces/cv.interface';

const SPANISH = 'es-MX';
const ENGLISH = 'en-US';

@Component({
  selector: 'cv-root',
  templateUrl: './app.component.html',
  imports: [DatePipe, TranslatePipe, TimeCircleComponent],
})
export class AppComponent {
  private readonly translate = inject(TranslateService);
  private readonly cvApi = inject(CvApi);

  protected readonly edad: number = Math.floor(
    (new Date().getTime() - new Date('1987-03-05').getTime()) / (1000 * 60 * 60 * 24 * 365.25),
  );

  /** The language the page is shown in. */
  protected readonly locale = computed(() => this.translate.currentLang() ?? SPANISH);

  private readonly cvResource = rxResource({
    params: () => this.translate.currentLang() ?? undefined,
    stream: ({ params: lang }) => this.cvApi.load(lang),
  });

  /**
   * The last CV that loaded. It stays on screen while the other language loads (the resource's
   * value is undefined meanwhile) and if that load fails (its value would throw).
   */
  protected readonly cv = linkedSignal<Cv | undefined, Cv | undefined>({
    source: () => (this.cvResource.hasValue() ? this.cvResource.value() : undefined),
    computation: (loaded, previous) => loaded ?? previous?.value,
  });

  toggleLanguage(): void {
    this.translate.use(this.locale() === ENGLISH ? SPANISH : ENGLISH);
  }
}
