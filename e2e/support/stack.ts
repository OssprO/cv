import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PostgreSqlContainer } from '@testcontainers/postgresql';

import { ALLOWED_ORIGIN, API_PORT, API_URL, WEB_PORT } from './ports.ts';
import { readSecurityHeaders, serveSite } from './web-server.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const backend = `${root}backend`;
const site = `${root}frontend/dist/cv-osspro/browser`;
const securityHeaders = `${root}infra/web/security-headers.conf`;

const secret = () => randomBytes(32).toString('base64');

/**
 * The site as it runs in production: PostgreSQL 18 seeded with the fixture CV, the built Strapi
 * started with `strapi start`, and the built page served by a small server that passes /api to
 * Strapi and sends nginx's security headers, as nginx does. Returns a function that tears it all down.
 */
export async function startStack(): Promise<() => Promise<void>> {
  for (const build of [`${backend}/dist/src/index.js`, `${site}/index.html`]) {
    if (!existsSync(build)) throw new Error(`Missing ${build}: run "pnpm build" first.`);
  }

  const database = await new PostgreSqlContainer('postgres:18-alpine').start();
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: 'production',
    HOST: '127.0.0.1',
    PORT: String(API_PORT),
    APP_KEYS: `${secret()},${secret()}`,
    API_TOKEN_SALT: secret(),
    ADMIN_JWT_SECRET: secret(),
    TRANSFER_TOKEN_SALT: secret(),
    JWT_SECRET: secret(),
    ENCRYPTION_KEY: secret(),
    DATABASE_HOST: database.getHost(),
    DATABASE_PORT: String(database.getPort()),
    DATABASE_NAME: database.getDatabase(),
    DATABASE_USERNAME: database.getUsername(),
    DATABASE_PASSWORD: database.getPassword(),
    DATABASE_SSL: 'false',
    CORS_ORIGINS: ALLOWED_ORIGIN,
    BEHIND_PROXY: 'false',
    STRAPI_TELEMETRY_DISABLED: 'true',
  };

  const processes: ChildProcess[] = [];
  let closeSite: (() => Promise<void>) | undefined;
  const stop = async () => {
    for (const child of processes) child.kill();
    await Promise.all(processes.map(exited));
    await closeSite?.();
    await database.stop();
  };

  try {
    execFileSync(process.execPath, ['support/seed.ts'], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      env,
      stdio: 'pipe',
    });
    processes.push(
      spawn('pnpm', ['exec', 'strapi', 'start'], {
        cwd: backend,
        env,
        stdio: ['ignore', 'ignore', 'inherit'],
      }),
    );
    await waitFor(`${API_URL}/_health`);
    closeSite = await serveSite(
      site,
      API_URL,
      WEB_PORT,
      await readSecurityHeaders(securityHeaders),
    );
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}

async function waitFor(url: string, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`${url} did not respond within ${String(timeoutMs)} ms`);
}

function exited(child: ChildProcess): Promise<void> {
  return child.exitCode !== null || child.signalCode !== null
    ? Promise.resolve()
    : new Promise((resolve) => {
        child.once('exit', () => {
          resolve();
        });
      });
}
