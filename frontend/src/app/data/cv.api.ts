import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';

import { Cv, Education, Freelance, Job, Ongoing, Period, Profile, SkillGroup } from './cv.models';
import { StrapiClient } from './strapi.client';

const NEWEST_FIRST = 'end:desc';

/** Today as YYYY-MM-DD, in local time like the dates Strapi stores. */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A period without an end is still going on: it ends today. */
function endingToday<T extends Period>(periods: readonly T[]): Ongoing<T>[] {
  const today = localToday();
  return periods.map((period) => ({ ...period, end: period.end ?? today }));
}

/** Loads everything the CV page shows, in one language. */
@Injectable({ providedIn: 'root' })
export class CvApi {
  private readonly strapi = inject(StrapiClient);

  load(locale: string): Observable<Cv> {
    return forkJoin({
      profile: this.strapi.get<Profile>('profile', locale, { populate: ['social', 'languages'] }),
      jobs: this.strapi
        .get<Job[]>('jobs', locale, { sort: NEWEST_FIRST, populate: ['projects', 'technologies'] })
        .pipe(map(endingToday)),
      freelances: this.strapi
        .get<Freelance[]>('freelances', locale, { sort: NEWEST_FIRST, populate: ['technologies'] })
        .pipe(map(endingToday)),
      education: this.strapi
        .get<Education[]>('educations', locale, { sort: NEWEST_FIRST })
        .pipe(map(endingToday)),
      skills: this.strapi.get<SkillGroup[]>('skills', locale, { populate: 'skills.skills' }),
    });
  }
}
