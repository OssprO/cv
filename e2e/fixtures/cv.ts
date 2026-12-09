// A fictional CV that the global setup seeds into a fresh database, in both locales. The tests
// derive what they expect from it, so changing it here changes the assertions too.

export const LOCALES = ['es-MX', 'en-US'] as const;
export type Locale = (typeof LOCALES)[number];

/** Text in both locales; one string when they are the same. */
type Text = string | Record<Locale, string>;

export function inLocale(text: Text, locale: Locale): string {
  return typeof text === 'string' ? text : text[locale];
}

export interface TechnologyFixture {
  key: string;
  name: string;
}

export interface ProjectFixture {
  name: string;
  start: string;
  end: string | null;
  tasks: string[];
}

export interface JobFixture {
  name: string;
  position: Text;
  location: Text;
  start: string;
  end: string | null;
  color: string;
  printable: boolean;
  projects: Record<Locale, ProjectFixture[]>;
  technologies: string[];
}

export interface FreelanceFixture {
  name: Text;
  location: Text;
  description: Text;
  start: string;
  end: string | null;
  color: string;
  printable: boolean;
  technologies: string[];
}

export interface EducationFixture {
  school: Text;
  location: Text;
  title: Text;
  certificate: string;
  start: string;
  end: string | null;
  color: string;
}

export interface SkillGroupFixture {
  name: Text;
  skills: { name: string; percentage: number; skills: { name: string; percentage: number }[] }[];
}

export const TECHNOLOGIES: TechnologyFixture[] = [
  { key: 'angular', name: 'Angular' },
  { key: 'typescript', name: 'TypeScript' },
  { key: 'node', name: 'Node.js' },
  { key: 'postgres', name: 'PostgreSQL' },
  { key: 'docker', name: 'Docker' },
];

export const PROFILE = {
  name: { 'es-MX': 'Ana Ejemplo Pérez', 'en-US': 'Ana Ejemplo Perez' },
  position: { 'es-MX': 'Desarrolladora Front-End', 'en-US': 'Front-End Developer' },
  birthdate: '1990-06-15',
  phone: '5500000000',
  location: { 'es-MX': 'Ciudad de México, México', 'en-US': 'Mexico City, Mexico' },
  email: 'ana@example.com',
  summary: {
    'es-MX': 'Construyo interfaces web accesibles.',
    'en-US': 'I build accessible web interfaces.',
  },
  aboutme: { 'es-MX': 'Me gusta enseñar.', 'en-US': 'I like teaching.' },
  social: [{ network: 'gh', url: 'https://github.com/example' }],
  languages: [
    { language: 'es-MX', level: 'NATIVE' },
    { language: 'en-US', level: 'PROFICIENT' },
  ],
} satisfies Record<string, unknown>;

/** Published jobs, newest first, as the API sorts them (end:desc, the ongoing one first). */
export const JOBS: JobFixture[] = [
  {
    name: 'Acme',
    position: { 'es-MX': 'Líder Front-End', 'en-US': 'Front-End Lead' },
    location: { 'es-MX': 'Remoto', 'en-US': 'Remote' },
    start: '2022-03-01',
    end: null,
    color: '#1b3d6c',
    printable: true,
    projects: {
      'es-MX': [
        {
          name: 'Portal de clientes',
          start: '2022-03-01',
          end: '2023-06-30',
          tasks: ['Migré el portal a Angular.'],
        },
        {
          name: 'Sistema de diseño',
          start: '2023-07-01',
          end: null,
          tasks: ['Mantengo los componentes.'],
        },
      ],
      'en-US': [
        {
          name: 'Customer portal',
          start: '2022-03-01',
          end: '2023-06-30',
          tasks: ['Moved the portal to Angular.'],
        },
      ],
    },
    technologies: ['angular', 'typescript'],
  },
  {
    name: 'Globex',
    position: { 'es-MX': 'Desarrolladora Full-Stack', 'en-US': 'Full-Stack Developer' },
    location: 'Monterrey',
    start: '2018-01-15',
    end: '2022-02-28',
    color: '#8a2be2',
    printable: true,
    projects: {
      'es-MX': [
        {
          name: 'API de pedidos',
          start: '2018-01-15',
          end: '2022-02-28',
          tasks: ['Diseñé la API.'],
        },
      ],
      'en-US': [
        {
          name: 'Orders API',
          start: '2018-01-15',
          end: '2022-02-28',
          tasks: ['Designed the API.'],
        },
      ],
    },
    technologies: ['node', 'postgres'],
  },
  {
    name: 'Initech',
    position: { 'es-MX': 'Practicante', 'en-US': 'Intern' },
    location: 'Guadalajara',
    start: '2016-05-01',
    end: '2017-12-31',
    color: '#c0392b',
    printable: false,
    projects: { 'es-MX': [], 'en-US': [] },
    technologies: ['docker'],
  },
];

/** Its published version is JOBS[1]; its draft, never published, renames it. */
export const DRAFT_SENTINEL = 'DRAFT-SENTINEL';

/** A job only ever saved as a draft. */
export const DRAFT_ONLY_JOB = 'Draft-Only Corp';

export const FREELANCES: FreelanceFixture[] = [
  {
    name: { 'es-MX': 'Tienda en línea', 'en-US': 'Online store' },
    location: 'Remoto',
    description: { 'es-MX': 'Una tienda para un café.', 'en-US': 'A store for a coffee shop.' },
    start: '2021-01-01',
    end: '2021-08-31',
    color: '#16a085',
    printable: true,
    technologies: ['angular'],
  },
  {
    name: { 'es-MX': 'Blog personal', 'en-US': 'Personal blog' },
    location: 'Remoto',
    description: { 'es-MX': 'Notas sobre la web.', 'en-US': 'Notes about the web.' },
    start: '2019-02-01',
    end: '2020-01-31',
    color: '#d35400',
    printable: false,
    technologies: ['node', 'docker'],
  },
];

export const EDUCATION: EducationFixture[] = [
  {
    school: 'Universidad Ejemplo',
    location: 'Puebla',
    title: { 'es-MX': 'Ingeniería en Computación', 'en-US': 'Computer Engineering' },
    certificate: '1234567',
    start: '2008-08-01',
    end: '2013-06-30',
    color: '#2c3e50',
  },
];

export const SKILL_GROUPS: SkillGroupFixture[] = [
  {
    name: 'Front-End',
    skills: [
      { name: 'Angular', percentage: 90, skills: [{ name: 'Signals', percentage: 80 }] },
      { name: 'CSS', percentage: 0, skills: [] },
    ],
  },
  {
    name: 'Back-End',
    skills: [{ name: 'Node.js', percentage: 70, skills: [] }],
  },
];

/** What the page shows for the fixture, per locale. */
export function expectedPage(locale: Locale) {
  const entries = [...JOBS, ...FREELANCES];
  return {
    name: PROFILE.name[locale],
    position: PROFILE.position[locale],
    jobs: JOBS.length,
    printableJobs: JOBS.filter((job) => job.printable).length,
    freelances: FREELANCES.length,
    printableFreelances: FREELANCES.filter((freelance) => freelance.printable).length,
    colorBars: JOBS.length + FREELANCES.length + EDUCATION.length,
    badges: entries.reduce((sum, entry) => sum + entry.technologies.length, 0),
    projects: JOBS.reduce((sum, job) => sum + job.projects[locale].length, 0),
    progressBars: SKILL_GROUPS.flatMap((group) => group.skills).reduce(
      (sum, skill) =>
        sum +
        (skill.percentage > 0 ? 1 : 0) +
        skill.skills.filter((sub) => sub.percentage > 0).length,
      0,
    ),
  };
}
