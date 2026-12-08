import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { tap } from 'rxjs';

import { CvApi } from './cv.api';
import { Cv } from './cv.models';

export const SPANISH = 'es-MX';
export const ENGLISH = 'en-US';

/** A CV together with the language it is written in. */
interface LocalizedCv {
  locale: string;
  cv: Cv;
}

/** The CV on screen and the language switch. */
@Injectable({ providedIn: 'root' })
export class CvStore {
  private readonly translate = inject(TranslateService);
  private readonly api = inject(CvApi);

  /** The language asked for: the CV in it may still be loading. */
  private readonly requestedLocale = computed(() => this.translate.currentLang() ?? SPANISH);

  /**
   * The last CV that loaded. It stays on screen while the other language loads and if that load
   * fails. Set as each load arrives: a linkedSignal over the resource would only remember a value
   * someone happened to read.
   */
  private readonly shown = signal<LocalizedCv | undefined>(undefined);

  /** Loads the CV in the language asked for; a newer request cancels the one in flight. */
  private readonly resource = rxResource({
    params: () => this.requestedLocale(),
    stream: ({ params: locale }) =>
      this.api.load(locale).pipe(
        tap((cv) => {
          this.shown.set({ locale, cv });
        }),
      ),
  });

  readonly cv = computed(() => this.shown()?.cv);

  /** The language of the CV on screen. Its dates and its PDF follow this, not the request. */
  readonly locale = computed(() => this.shown()?.locale ?? this.requestedLocale());

  /** The last load failed: the first one (nothing to show) or a language switch (the old CV stays). */
  readonly failed = computed(() => this.resource.status() === 'error');

  /** Tries the last load again. */
  reload(): void {
    this.resource.reload();
  }

  toggleLanguage(): void {
    this.translate.use(this.requestedLocale() === ENGLISH ? SPANISH : ENGLISH);
  }
}
