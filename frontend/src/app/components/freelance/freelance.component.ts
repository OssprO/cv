import { Component, input } from '@angular/core';

import { Freelance } from '../../data/cv.models';
import { RichTextComponent } from '../rich-text/rich-text.component';
import { TechnologyBadgesComponent } from '../technology-badges/technology-badges.component';

/** A freelance or personal project and the technologies used. */
@Component({
  selector: 'cv-freelance',
  host: { class: 'row mt-2 mb-4', '[class.d-print-none]': '!freelance().printable' },
  imports: [RichTextComponent, TechnologyBadgesComponent],
  template: `
    <div class="col-color" [style.background]="freelance().color"></div>
    <div class="col">
      <div class="row">
        <div class="col-12">
          <p class="text-lvl1 title">{{ freelance().name }}</p>
        </div>
      </div>
      <cv-rich-text [blocks]="freelance().description" />
      <div class="row">
        <div class="col text-md-end">
          <cv-technology-badges
            [technologies]="freelance().technologies"
            [color]="freelance().color"
          />
        </div>
      </div>
    </div>
  `,
})
export class FreelanceComponent {
  readonly freelance = input.required<Freelance>();
}
