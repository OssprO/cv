import type { Core } from '@strapi/strapi';

type Env = Core.Config.Shared.ConfigParams['env'];

/** The settings the server cannot run safely without: secrets and database credentials. */
export const REQUIRED_SETTINGS = [
  'APP_KEYS',
  'ADMIN_JWT_SECRET',
  'API_TOKEN_SALT',
  'TRANSFER_TOKEN_SALT',
  'ENCRYPTION_KEY',
  'JWT_SECRET',
  'DATABASE_HOST',
  'DATABASE_NAME',
  'DATABASE_USERNAME',
  'DATABASE_PASSWORD',
] as const;

type RequiredSetting = (typeof REQUIRED_SETTINGS)[number];

/**
 * Reads a required setting. Building the admin panel loads the config too, without any secrets,
 * so a missing one reads as empty here and `assertRequiredSettings` stops the server instead.
 */
export function required(env: Env, name: RequiredSetting): string {
  return env(name, '');
}

/** Reads a required comma-separated setting; see `required`. */
export function requiredList(env: Env, name: RequiredSetting): string[] {
  return env.array(name, []).filter(Boolean);
}

/** The required settings that are unset or blank. */
export function missingSettings(environment: NodeJS.ProcessEnv): RequiredSetting[] {
  return REQUIRED_SETTINGS.filter((name) => !environment[name]?.replaceAll(',', '').trim());
}

export function assertRequiredSettings(environment: NodeJS.ProcessEnv): void {
  const missing = missingSettings(environment);
  if (missing.length > 0) {
    throw new Error(`Missing settings: ${missing.join(', ')}. See backend/.env.example.`);
  }
}
