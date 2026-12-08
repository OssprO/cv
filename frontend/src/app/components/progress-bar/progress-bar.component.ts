import { Component, input } from '@angular/core';

/** A Bootstrap progress bar filled to a percentage. */
@Component({
  selector: 'cv-progress-bar',
  host: { class: 'progress' },
  template: `
    <div
      class="progress-bar"
      role="progressbar"
      [attr.aria-label]="label()"
      [attr.aria-valuenow]="value()"
      aria-valuemin="0"
      aria-valuemax="100"
      [style.width.%]="value()"
    ></div>
  `,
})
export class ProgressBarComponent {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
}
