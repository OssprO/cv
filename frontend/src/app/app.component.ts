import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { TimeCircleComponent } from './components/time-circle/time-circle.component';
import { CvStore } from './data/cv.store';

@Component({
  selector: 'cv-root',
  templateUrl: './app.component.html',
  imports: [DatePipe, TranslatePipe, TimeCircleComponent],
})
export class AppComponent {
  private readonly store = inject(CvStore);

  protected readonly cv = this.store.cv;
  protected readonly locale = this.store.locale;

  protected readonly edad: number = Math.floor(
    (new Date().getTime() - new Date('1987-03-05').getTime()) / (1000 * 60 * 60 * 24 * 365.25),
  );

  toggleLanguage(): void {
    this.store.toggleLanguage();
  }
}
