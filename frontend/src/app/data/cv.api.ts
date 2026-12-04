import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';

import { Cv } from '../interfaces/cv.interface';
import { Education } from '../interfaces/education.interface';
import { Freelance } from '../interfaces/freelance.interface';
import { Job } from '../interfaces/job.interface';
import { Profile, Skill } from '../interfaces/profile.inteface';
import { StrapiClient } from './strapi.client';

const NEWEST_FIRST = 'end:desc';

/** A period without an end is still going on: it ends today. */
function endingToday<T extends { end: string }>(periods: T[]): T[] {
  const today = new Date().toISOString();
  return periods.map((period) => ({ ...period, end: period.end || today }));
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
      education: this.strapi.get<Education[]>('educations', locale, { sort: NEWEST_FIRST }),
      skills: this.strapi.get<Skill[]>('skills', locale, { populate: 'skills.skills' }),
    });
  }
}
