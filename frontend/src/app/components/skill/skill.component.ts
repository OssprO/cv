import { Component, input } from '@angular/core';

import { SkillItem } from '../../data/cv.models';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';

/** A skill with its level, and its subskills indented below it. A level of 0 shows no bar. */
@Component({
  selector: 'cv-skill',
  host: { class: 'd-block' },
  imports: [ProgressBarComponent],
  template: `
    @if (skill().percentage > 0) {
      <div class="row">
        <div class="col-4 pr-1">
          <p class="text-lvl3">{{ skill().name }}</p>
        </div>
        <div class="col-7 px-1">
          <cv-progress-bar [value]="skill().percentage" [label]="skill().name" />
        </div>
        <div class="col-1 pl-1">
          <p class="text-lvl4">{{ skill().percentage }}%</p>
        </div>
      </div>
    } @else {
      <p class="text-lvl3">{{ skill().name }}</p>
    }
    @for (subskill of skill().skills; track subskill.id) {
      <div class="row">
        <div class="col-4 pl-4 pr-1">
          <p class="text-lvl3">{{ subskill.name }}</p>
        </div>
        <div class="col-7 px-1">
          @if (subskill.percentage > 0) {
            <cv-progress-bar [value]="subskill.percentage" [label]="subskill.name" />
          }
        </div>
        <div class="col-1 pl-1">
          <p class="text-lvl4">{{ subskill.percentage }}%</p>
        </div>
      </div>
    }
  `,
})
export class SkillComponent {
  readonly skill = input.required<SkillItem>();
}
