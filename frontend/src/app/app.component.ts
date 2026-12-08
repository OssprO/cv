import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { FreelanceComponent } from './components/freelance/freelance.component';
import { HeaderComponent } from './components/header/header.component';
import { JobComponent } from './components/job/job.component';
import { SchoolComponent } from './components/school/school.component';
import { SkillComponent } from './components/skill/skill.component';
import { TimeCircleComponent } from './components/time-circle/time-circle.component';
import { CvStore } from './data/cv.store';

@Component({
  selector: 'cv-root',
  templateUrl: './app.component.html',
  imports: [
    TranslatePipe,
    HeaderComponent,
    JobComponent,
    FreelanceComponent,
    SchoolComponent,
    SkillComponent,
    TimeCircleComponent,
  ],
})
export class AppComponent {
  private readonly store = inject(CvStore);

  protected readonly cv = this.store.cv;
  protected readonly locale = this.store.locale;
  protected readonly failed = this.store.failed;

  protected readonly edad: number = Math.floor(
    (new Date().getTime() - new Date('1987-03-05').getTime()) / (1000 * 60 * 60 * 24 * 365.25),
  );

  reload(): void {
    this.store.reload();
  }

  toggleLanguage(): void {
    this.store.toggleLanguage();
  }
}
