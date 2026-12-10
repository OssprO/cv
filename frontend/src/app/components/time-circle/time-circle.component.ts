import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { Period } from '../../data/cv.models';

const GRADOS_APERTURA = 330;
const CANVAS_SIZE = 800;
const CENTER = CANVAS_SIZE / 2;
const RADIO = CANVAS_SIZE / 2.075;
const ADJUSTMENT = -40;
const INITIAL_YEAR = 2005;
/** The years' font: the page's own Open Sans (angular.json). */
const YEAR_FONT = '400 20px "Open Sans"';

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

@Component({
  selector: 'cv-time-circle',
  templateUrl: './time-circle.component.html',
  styleUrl: './time-circle.component.scss',
})
export class TimeCircleComponent {
  readonly education = input.required<readonly Period[]>();
  readonly jobs = input.required<readonly Period[]>();
  readonly freelances = input.required<readonly Period[]>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('timeCircle');

  private readonly finalYear = new Date().getFullYear();
  private readonly gradosYear = GRADOS_APERTURA / (this.finalYear - INITIAL_YEAR + 1);

  /**
   * Whether the years' font is here. A canvas keeps the font it drew with: years drawn before
   * Open Sans arrives would stay in the fallback font, so the circle is drawn again once it does.
   */
  private readonly fontLoaded = signal(false);

  constructor() {
    // jsdom (the unit tests) has no FontFaceSet.
    const fonts = inject(DOCUMENT).fonts as FontFaceSet | undefined;
    fonts?.load(YEAR_FONT).then(
      () => {
        this.fontLoaded.set(true);
      },
      () => undefined, // Not loaded: the years stay in the fallback font.
    );

    // Draws the whole circle again whenever the periods change (e.g. another language).
    afterRenderEffect({
      write: () => {
        this.fontLoaded();
        const context = this.canvas().nativeElement.getContext('2d');
        if (!context) {
          return;
        }
        context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        this.drawYearLines(context);
        for (const f of this.freelances()) {
          this.drawArc(context, RADIO * 0.525, RADIO * 0.075, f);
        }
        for (const e of this.education()) {
          this.drawArc(context, RADIO * 0.65, RADIO * 0.075, e);
        }
        for (const j of this.jobs()) {
          this.drawArc(context, RADIO * 0.82, RADIO * 0.15, j);
        }
      },
    });
  }

  private drawYearLines(context: CanvasRenderingContext2D): void {
    const years = this.finalYear - INITIAL_YEAR + 1;
    const lineLong = RADIO / 1.5;

    for (let i = 0; i <= years; i++) {
      const year = INITIAL_YEAR + i;
      const angle = toRadians(this.gradosYear * i + ADJUSTMENT);
      const x1 = CENTER + Math.cos(angle) * RADIO;
      const y1 = CENTER + Math.sin(angle) * RADIO;
      const x2 = CENTER + Math.cos(angle) * (RADIO - lineLong);
      const y2 = CENTER + Math.sin(angle) * (RADIO - lineLong);

      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.strokeStyle = '#ededed';
      context.stroke();

      if (year % 2 === 1) {
        context.save();
        context.font = YEAR_FONT;
        context.fillStyle = '#333333';
        context.textAlign = 'center';
        context.translate(x1, y1);
        context.rotate(angle);
        context.fillText(year.toString(), -8, -8);
        context.restore();
      }
    }
  }

  private drawArc(
    context: CanvasRenderingContext2D,
    radio: number,
    grueso: number,
    period: Period,
  ): void {
    // Strapi lets these be empty; there is nothing to draw without them.
    if (!period.start || !period.end || !period.color) {
      return;
    }
    context.lineWidth = grueso;
    context.beginPath();
    context.arc(CENTER, CENTER, radio, this.angleOf(period.start), this.angleOf(period.end), false);
    context.strokeStyle = period.color;
    context.stroke();
  }

  /**
   * Where a date falls on the circle, in radians. Read by its parts: `new Date('2015-01-01')` is
   * UTC midnight, still December 2014 in Mexico, which drew every arc a month early.
   */
  private angleOf(date: string): number {
    const [year, month] = date.split('-').map(Number);
    const gradosMonth = this.gradosYear / 12;
    return toRadians(
      this.gradosYear * (year - INITIAL_YEAR) + gradosMonth * (month - 1) + ADJUSTMENT,
    );
  }
}
