import { Education } from './education.interface';
import { Freelance } from './freelance.interface';
import { Job } from './job.interface';
import { Profile, Skill } from './profile.inteface';

/** Everything the CV page shows, in one language. */
export interface Cv {
  profile: Profile;
  jobs: Job[];
  freelances: Freelance[];
  education: Education[];
  skills: Skill[];
}
