import { Component, computed, input } from '@angular/core';

import { Technology } from '../../data/cv.models';
import { textColorOn } from '../../shared/contrast';

/** The technologies of a job or project, as pills in its color. */
@Component({
  selector: 'cv-technology-badges',
  template: `
    @for (technology of technologies(); track technology.documentId) {
      <span
        class="badge rounded-pill ms-1"
        [style.background]="color()"
        [style.color]="textColor()"
        >{{ technology.name }}</span
      >
    }
  `,
})
export class TechnologyBadgesComponent {
  readonly technologies = input.required<readonly Technology[]>();
  readonly color = input.required<string | null>();
  protected readonly textColor = computed(() => textColorOn(this.color()));
}
