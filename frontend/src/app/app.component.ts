import { DOCUMENT } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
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

  constructor() {
    // The document's language and title follow the CV on screen.
    const document = inject(DOCUMENT);
    const title = inject(Title);
    effect(() => {
      document.documentElement.lang = this.locale();
      const name = this.cv()?.profile.name;
      if (name) {
        title.setTitle(`${name} · CV`);
      }
    });
  }

  reload(): void {
    this.store.reload();
  }

  toggleLanguage(): void {
    this.store.toggleLanguage();
  }
}
