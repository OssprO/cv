// Seeds the fixture CV into an empty database through Strapi's document service, as the admin
// panel would. Run by the stack in its own Node process (with the same environment as the
// server), against the built backend: `node support/seed.ts`.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import {
  DRAFT_ONLY_JOB,
  DRAFT_SENTINEL,
  EDUCATION,
  FREELANCES,
  JOBS,
  LOCALES,
  PROFILE,
  SKILL_GROUPS,
  TECHNOLOGIES,
  inLocale,
  type Locale,
} from '../fixtures/cv.ts';

const SPANISH: Locale = 'es-MX';
const ENGLISH: Locale = 'en-US';

const appDir = fileURLToPath(new URL('../../backend/', import.meta.url));
const requireFromBackend = createRequire(`${appDir}package.json`);

type Data = Record<string, unknown>;

/** The part of Strapi the seed uses. Its own types would bring Strapi into this package. */
interface Strapi {
  load(): Promise<Strapi>;
  destroy(): Promise<void>;
  documents(uid: string): {
    create(params: {
      locale: Locale;
      data: Data;
      status?: 'published';
    }): Promise<{ documentId: string }>;
    update(params: {
      documentId: string;
      locale: Locale;
      data: Data;
      status?: 'published';
    }): Promise<unknown>;
  };
  plugin(name: 'i18n'): {
    service(name: 'locales'): {
      findByCode(code: string): Promise<unknown>;
      create(locale: { code: string; name: string }): Promise<unknown>;
    };
  };
  db: {
    query(uid: string): {
      findOne(params: { where: Data }): Promise<{ id: number } | null>;
      create(params: { data: Data }): Promise<unknown>;
    };
  };
}

const { createStrapi } = requireFromBackend('@strapi/strapi') as {
  createStrapi: (options: { appDir: string; distDir: string }) => Strapi;
};

const blocks = (paragraphs: string[]) =>
  paragraphs.map((text) => ({ type: 'paragraph', children: [{ type: 'text', text }] }));

/** Creates a published document in Spanish and its published English version. */
async function publishBoth(
  strapi: Strapi,
  uid: string,
  data: (locale: Locale) => Data,
): Promise<string> {
  const documents = strapi.documents(uid);
  const { documentId } = await documents.create({
    locale: SPANISH,
    data: data(SPANISH),
    status: 'published',
  });
  await documents.update({
    documentId,
    locale: ENGLISH,
    data: data(ENGLISH),
    status: 'published',
  });
  return documentId;
}

async function seed(strapi: Strapi): Promise<void> {
  const locales = strapi.plugin('i18n').service('locales');
  for (const code of LOCALES) {
    if (!(await locales.findByCode(code))) await locales.create({ code, name: code });
  }

  const technologies = new Map<string, string>();
  for (const { key, name } of TECHNOLOGIES) {
    technologies.set(
      key,
      await publishBoth(strapi, 'api::technology.technology', () => ({ name, slug: key })),
    );
  }
  const technologyIds = (keys: string[]) => keys.map((key) => technologies.get(key));

  const profile = await publishBoth(strapi, 'api::profile.profile', (locale) => ({
    name: PROFILE.name[locale],
    position: PROFILE.position[locale],
    birthdate: PROFILE.birthdate,
    phone: PROFILE.phone,
    location: PROFILE.location[locale],
    email: PROFILE.email,
    summary: PROFILE.summary[locale],
    aboutme: PROFILE.aboutme[locale],
    social: PROFILE.social,
    languages: PROFILE.languages,
  }));

  const jobs: string[] = [];
  for (const job of JOBS) {
    jobs.push(
      await publishBoth(strapi, 'api::job.job', (locale) => ({
        name: job.name,
        position: inLocale(job.position, locale),
        location: inLocale(job.location, locale),
        start: job.start,
        end: job.end,
        color: job.color,
        printable: job.printable,
        projects: job.projects[locale].map((project) => ({
          ...project,
          tasks: blocks(project.tasks),
        })),
        technologies: technologyIds(job.technologies),
      })),
    );
  }

  for (const freelance of FREELANCES) {
    await publishBoth(strapi, 'api::freelance.freelance', (locale) => ({
      name: inLocale(freelance.name, locale),
      location: inLocale(freelance.location, locale),
      description: blocks([inLocale(freelance.description, locale)]),
      start: freelance.start,
      end: freelance.end,
      color: freelance.color,
      printable: freelance.printable,
      technologies: technologyIds(freelance.technologies),
    }));
  }

  for (const school of EDUCATION) {
    await publishBoth(strapi, 'api::education.education', (locale) => ({
      school: inLocale(school.school, locale),
      location: inLocale(school.location, locale),
      title: inLocale(school.title, locale),
      certificate: school.certificate,
      start: school.start,
      end: school.end,
      color: school.color,
    }));
  }

  for (const group of SKILL_GROUPS) {
    await publishBoth(strapi, 'api::skill.skill', (locale) => ({
      name: inLocale(group.name, locale),
      skills: group.skills,
    }));
  }

  // Unpublished changes the REST API must never show: a new draft of a published job and of the
  // profile, and a job that was never published.
  await strapi.documents('api::job.job').update({
    documentId: jobs[1],
    locale: SPANISH,
    data: { name: DRAFT_SENTINEL },
  });
  await strapi.documents('api::profile.profile').update({
    documentId: profile,
    locale: SPANISH,
    data: { summary: DRAFT_SENTINEL },
  });
  await strapi.documents('api::job.job').create({
    locale: SPANISH,
    data: {
      name: DRAFT_ONLY_JOB,
      start: '2024-01-01',
      end: null,
      color: '#000000',
      printable: true,
    },
  });

  // As in the March 2025 dump: anyone could update freelances. The server's start must revoke it.
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) throw new Error('The public role is missing.');
  await strapi.db.query('plugin::users-permissions.permission').create({
    data: { action: 'api::freelance.freelance.update', role: publicRole.id },
  });
}

const strapi = await createStrapi({ appDir, distDir: `${appDir}dist` }).load();
try {
  await seed(strapi);
} finally {
  await strapi.destroy();
}
