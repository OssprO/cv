/**
 * The CV's content as Strapi's REST API returns it (backend/src/api and backend/src/components).
 * Strapi sends null for any field not marked required in the schema, so those are `| null`.
 */

/** Fields Strapi adds to every entry of a content type. */
interface StrapiDocument {
  id: number;
  documentId: string;
  locale: string;
}

/** A "blocks" rich-text node. The CV's content only uses paragraphs of plain text. */
export interface Block {
  type: string;
  children: readonly { type: string; text?: string }[];
}

export interface Technology extends StrapiDocument {
  name: string;
  slug: string;
}

/** Something that took a while: drawn as an arc on the time circle. */
export interface Period {
  color: string | null;
  start: string | null;
  end: string | null;
}

/** A period still going on has no end in Strapi; the page shows it ending today. */
export type Ongoing<T extends Period> = T & { end: string };

export interface Project {
  id: number;
  name: string | null;
  start: string | null;
  end: string | null;
  tasks: readonly Block[] | null;
}

export interface Job extends StrapiDocument, Period {
  name: string | null;
  position: string | null;
  location: string | null;
  /** Markdown. */
  description: string | null;
  printable: boolean | null;
  projects: readonly Project[];
  technologies: readonly Technology[];
}

export interface Freelance extends StrapiDocument, Period {
  name: string | null;
  location: string | null;
  description: readonly Block[] | null;
  printable: boolean | null;
  technologies: readonly Technology[];
}

export interface Education extends StrapiDocument, Period {
  school: string | null;
  location: string | null;
  title: string | null;
  certificate: string | null;
}

export interface Social {
  id: number;
  network: string | null;
  url: string | null;
}

export type LanguageLevel = 'BASIC' | 'CONVERSATIONAL' | 'PROFICIENT' | 'NATIVE';

export interface Language {
  id: number;
  /** A locale code, e.g. en-US: translated on the page. */
  language: string | null;
  level: LanguageLevel | null;
}

export interface Profile extends StrapiDocument {
  name: string | null;
  /** YYYY-MM-DD. */
  birthdate: string | null;
  position: string | null;
  phone: string | null;
  location: string | null;
  email: string | null;
  /** Markdown. */
  summary: string | null;
  /** Markdown. */
  aboutme: string | null;
  social: readonly Social[];
  languages: readonly Language[];
}

export interface Subskill {
  id: number;
  name: string;
  percentage: number;
}

export interface SkillItem extends Subskill {
  skills: readonly Subskill[];
}

/** A group of skills, e.g. "Front-End". */
export interface SkillGroup extends StrapiDocument {
  name: string;
  skills: readonly SkillItem[];
}

/** Everything the CV page shows, in one language. */
export interface Cv {
  profile: Profile;
  jobs: readonly Ongoing<Job>[];
  freelances: readonly Ongoing<Freelance>[];
  education: readonly Ongoing<Education>[];
  skills: readonly SkillGroup[];
}
