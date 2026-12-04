import { HttpTestingController } from '@angular/common/http/testing';

/** Answers the five requests the CV makes in one language, with a profile named `name`. */
export function answerCv(http: HttpTestingController, locale: string, name: string): void {
  const requests = http.match((request) => request.params.get('locale') === locale);
  expect(requests.map(({ request }) => request.url.split('/').pop()).sort()).toEqual([
    'educations',
    'freelances',
    'jobs',
    'profile',
    'skills',
  ]);
  for (const request of requests) {
    const isProfile = request.request.url.endsWith('/profile');
    request.flush({ data: isProfile ? { name, social: [], languages: [] } : [] });
  }
}
