import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { forkJoin, map, Observable } from 'rxjs';

import { TimeCircleComponent } from './components/time-circle/time-circle.component';
import { Cv } from './interfaces/cv.interface';
import { ExperienceService } from './services/experience.service';
import { ProfileService } from './services/profile.service';
import { SkillsService } from './services/skills.service';

const SPANISH = 'es-MX';
const ENGLISH = 'en-US';

/** A period without an end is still going on: it ends today. */
function endingToday<T extends { end: string }>(periods: T[]): T[] {
  const today = new Date().toISOString();
  return periods.map((period) => ({ ...period, end: period.end || today }));
}

@Component({
  selector: 'cv-root',
  templateUrl: './app.component.html',
  imports: [DatePipe, TranslatePipe, TimeCircleComponent],
})
export class AppComponent {
  private readonly translate = inject(TranslateService);
  private readonly profileService = inject(ProfileService);
  private readonly experienceService = inject(ExperienceService);
  private readonly skillsService = inject(SkillsService);

  protected readonly edad: number = Math.floor(
    (new Date().getTime() - new Date('1987-03-05').getTime()) / (1000 * 60 * 60 * 24 * 365.25),
  );

  /** The language the page is shown in. */
  protected readonly locale = computed(() => this.translate.currentLang() ?? SPANISH);

  private readonly cvResource = rxResource({
    params: () => this.translate.currentLang() ?? undefined,
    stream: ({ params: lang }) => this.loadCv(lang),
  });

  /**
   * The last CV that loaded. It stays on screen while the other language loads (the resource's
   * value is undefined meanwhile) and if that load fails (its value would throw).
   */
  protected readonly cv = linkedSignal<Cv | undefined, Cv | undefined>({
    source: () => (this.cvResource.hasValue() ? this.cvResource.value() : undefined),
    computation: (loaded, previous) => loaded ?? previous?.value,
  });

  toggleLanguage(): void {
    this.translate.use(this.locale() === ENGLISH ? SPANISH : ENGLISH);
  }

  private loadCv(lang: string): Observable<Cv> {
    return forkJoin({
      profile: this.profileService.getProfile(lang),
      jobs: this.experienceService.getJobs(lang).pipe(map(endingToday)),
      freelances: this.experienceService.getFreelances(lang).pipe(map(endingToday)),
      education: this.experienceService.getEducacion(lang),
      skills: this.skillsService.getSkills(lang),
    });
  }
}
