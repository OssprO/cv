import { Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Profile } from '../../data/cv.models';
import { ageOn } from '../../shared/age';

/** Name, position, contact details, the PDF download and the language switch. */
@Component({
  selector: 'cv-header',
  host: { class: 'row mb-4' },
  imports: [TranslatePipe],
  template: `
    <div class="col-12 col-md-8">
      <h1 class="h2">{{ profile().name }}</h1>
      <h5 class="py-1">{{ profile().position }}</h5>
      <div class="d-grid gap-2 d-md-block d-print-none">
        <a
          [download]="pdf()"
          target="_blank"
          [href]="'/assets/' + pdf()"
          class="btn btn-info btn-sm lh-1 me-1"
          >{{ 'Descargar' | translate }}</a
        >
        <button type="button" class="btn btn-secondary btn-sm lh-1" (click)="languageToggle.emit()">
          {{ 'i18n_button' | translate }}
        </button>
      </div>
    </div>
    <div class="col-12 col-md-4 text-md-end">
      @if (age(); as age) {
        <p class="text-lvl1 my-0">{{ 'Edad' | translate: { value: age } }}</p>
      }
      <p class="text-lvl1 my-0">
        <a class="link-effect1" [href]="'tel:+52' + profile().phone">{{ profile().phone }}</a>
      </p>
      <p class="text-lvl1 my-0">{{ profile().location }}</p>
      <p class="text-lvl1 my-0">
        <a class="link-effect1" [href]="'mailto:' + profile().email">{{ profile().email }}</a>
      </p>
    </div>
  `,
})
export class HeaderComponent {
  readonly profile = input.required<Profile>();
  /** The language of the CV on screen: picks the PDF. */
  readonly locale = input.required<string>();
  readonly languageToggle = output();

  /** The CV as a PDF in public/assets, one per language. Replace the file to update it. */
  protected readonly pdf = computed(() => `Osiel_Hernandez_CV_${this.locale()}.pdf`);

  protected readonly age = computed(() => {
    const birthdate = this.profile().birthdate;
    return birthdate ? ageOn(birthdate, new Date()) : undefined;
  });
}
