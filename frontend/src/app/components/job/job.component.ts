import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { Job, Ongoing } from '../../data/cv.models';
import { RichTextComponent } from '../rich-text/rich-text.component';
import { TechnologyBadgesComponent } from '../technology-badges/technology-badges.component';

/** A job: its projects, what was done in each, and the technologies used. */
@Component({
  selector: 'cv-job',
  host: { class: 'row mt-2 mb-4', '[class.d-print-none]': '!job().printable' },
  imports: [DatePipe, RichTextComponent, TechnologyBadgesComponent],
  template: `
    <div class="col-color" [style.background]="job().color"></div>
    <section class="col">
      <div class="d-flex justify-content-between align-items-end mb-1">
        <div class="flex-shrink-1 w-50">
          <p class="text-lvl1 title">{{ job().name }}</p>
        </div>
        <div class="text-end flex-grow-1">
          <p class="text-lvl1 subtitle">
            {{ job().position }} {{ job().start | date: 'y' }} - {{ job().end | date: 'y' }}
          </p>
        </div>
      </div>
      @if (job().description) {
        <div class="row">
          <div class="col-12">
            <p class="text-lvl2">{{ job().description }}</p>
          </div>
        </div>
      }
      @for (project of job().projects; track project.id) {
        <div class="row">
          <div class="col-7">
            <p class="text-lvl1 subtitle my-1">{{ project.name }}</p>
          </div>
          <div class="col-5 text-end">
            <p class="text-lvl1 subtitle">
              {{ project.start | date: 'MMM. y' : undefined : locale() }} -
              {{ project.end | date: 'MMM. y' : undefined : locale() }}
            </p>
          </div>
        </div>
        <cv-rich-text [blocks]="project.tasks" />
      }
      <div class="row mt-1">
        <div class="col text-md-end">
          <cv-technology-badges [technologies]="job().technologies" [color]="job().color" />
        </div>
      </div>
    </section>
  `,
})
export class JobComponent {
  readonly job = input.required<Ongoing<Job>>();
  /** The language the dates are written in. */
  readonly locale = input.required<string>();
}
