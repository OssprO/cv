import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Education } from '../../data/cv.models';

/** A school, the degree earned there and its professional license number. */
@Component({
  selector: 'cv-school',
  host: { class: 'col-6 d-flex' },
  imports: [TranslatePipe],
  template: `
    <div class="col-color me-2" [style.background]="school().color"></div>
    <div>
      <p class="text-lvl1 title">{{ school().school }}</p>
      <p class="text-lvl1 subtitle">{{ school().location }}</p>
      <p class="text-lvl2 title">
        <strong>{{ school().title }}</strong>
      </p>
      <p class="text-lvl2">{{ 'Cedula' | translate: { value: school().certificate } }}</p>
    </div>
  `,
})
export class SchoolComponent {
  readonly school = input.required<Education>();
}
