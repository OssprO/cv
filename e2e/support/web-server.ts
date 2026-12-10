import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * The headers nginx adds to the page's files, read from its own config: each
 * `add_header Name "value" always;` line, with `$request_id` (the CSP nonce) left to fill in.
 */
export async function readSecurityHeaders(path: string): Promise<[string, string][]> {
  const config = await readFile(path, 'utf8');
  return [...config.matchAll(/^add_header\s+(\S+)\s+"([^"]*)"\s+always;$/gm)].map(
    ([, name = '', value = '']) => [name, value],
  );
}

/**
 * Serves the built page and passes /api to Strapi, as nginx will in production. Paths that are
 * not files get index.html. The page's files carry nginx's security headers, with a new nonce
 * on every request, written into index.html where the build left CSP_NONCE, as nginx does.
 * Resolves to a function that closes it.
 */
export async function serveSite(
  root: string,
  apiUrl: string,
  port: number,
  headers: readonly [string, string][],
): Promise<() => Promise<void>> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://site');
    const nonce = randomBytes(16).toString('hex');
    const reply = url.pathname.startsWith('/api/')
      ? proxy(`${apiUrl}${url.pathname}${url.search}`, request.method ?? 'GET')
      : file(root, url.pathname, nonce).then((answer) => ({
          ...answer,
          headers: headers.map(([name, value]) => [name, value.replaceAll('$request_id', nonce)]),
        }));
    reply
      .then(({ status, type, body, headers: extra = [] }) => {
        response.writeHead(status, [...(type ? [['content-type', type]] : []), ...extra].flat());
        response.end(body);
      })
      .catch((error: unknown) => {
        response.writeHead(502).end(String(error));
      });
  });
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  return () =>
    new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
}

interface Reply {
  status: number;
  type: string | null;
  body: Buffer;
  headers?: string[][];
}

async function proxy(target: string, method: string): Promise<Reply> {
  const answer = await fetch(target, { method });
  return {
    status: answer.status,
    type: answer.headers.get('content-type'),
    body: Buffer.from(await answer.arrayBuffer()),
  };
}

async function file(root: string, pathname: string, nonce: string): Promise<Reply> {
  const requested = join(root, normalize(decodeURIComponent(pathname)));
  const path =
    requested.startsWith(root) && extname(requested) ? requested : join(root, 'index.html');
  const type = TYPES[extname(path)] ?? null;
  let body: Buffer;
  try {
    body = await readFile(path);
  } catch {
    return { status: 404, type: null, body: Buffer.alloc(0) };
  }
  // The nonce goes into the HTML only, as nginx's sub_filter does.
  if (extname(path) === '.html') {
    body = Buffer.from(body.toString('utf8').replaceAll('CSP_NONCE', nonce));
  }
  return { status: 200, type, body };
}
