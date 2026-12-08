import english from '../../public/assets/i18n/en-US.json';
import spanish from '../../public/assets/i18n/es-MX.json';
import { LanguageLevel } from './data/cv.models';

const levels: Record<LanguageLevel, true> = {
  BASIC: true,
  CONVERSATIONAL: true,
  PROFICIENT: true,
  NATIVE: true,
};

describe('translations', () => {
  it('have the same keys in Spanish and English', () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(spanish).sort());
  });

  it('name every language level Strapi allows, and both languages', () => {
    for (const key of [...Object.keys(levels), 'es-MX', 'en-US']) {
      expect(spanish).toHaveProperty([key]);
      expect(english).toHaveProperty([key]);
    }
  });
});
