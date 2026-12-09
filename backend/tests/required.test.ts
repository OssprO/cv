import { describe, expect, it } from 'vitest';

import { REQUIRED_SETTINGS, assertRequiredSettings, missingSettings } from '../src/config/required';

const complete = Object.fromEntries(REQUIRED_SETTINGS.map((name) => [name, 'set']));

describe('missingSettings', () => {
  it('finds nothing missing when every setting is set', () => {
    expect(missingSettings(complete)).toEqual([]);
  });

  it('names the unset, blank and empty-list settings', () => {
    const environment = {
      ...complete,
      JWT_SECRET: undefined,
      DATABASE_PASSWORD: ' ',
      APP_KEYS: ',',
    };

    expect(missingSettings(environment)).toEqual(['APP_KEYS', 'JWT_SECRET', 'DATABASE_PASSWORD']);
  });
});

describe('assertRequiredSettings', () => {
  it('stops the start, naming what is missing', () => {
    expect(() => {
      assertRequiredSettings({ ...complete, ENCRYPTION_KEY: '' });
    }).toThrow('Missing settings: ENCRYPTION_KEY.');
  });

  it('lets a complete environment through', () => {
    expect(() => {
      assertRequiredSettings(complete);
    }).not.toThrow();
  });
});
