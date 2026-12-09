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
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Serves the built page and passes /api to Strapi, as nginx will in production. Paths that are
 * not files get index.html. Resolves to a function that closes it.
 */
export async function serveSite(
  root: string,
  apiUrl: string,
  port: number,
): Promise<() => Promise<void>> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://site');
    const reply = url.pathname.startsWith('/api/')
      ? proxy(`${apiUrl}${url.pathname}${url.search}`, request.method ?? 'GET')
      : file(root, url.pathname);
    reply
      .then(({ status, type, body }) => {
        response.writeHead(status, type ? { 'content-type': type } : {}).end(body);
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
}

async function proxy(target: string, method: string): Promise<Reply> {
  const answer = await fetch(target, { method });
  return {
    status: answer.status,
    type: answer.headers.get('content-type'),
    body: Buffer.from(await answer.arrayBuffer()),
  };
}

async function file(root: string, pathname: string): Promise<Reply> {
  const path = join(root, normalize(decodeURIComponent(pathname)));
  if (path.startsWith(root) && extname(path)) {
    try {
      return { status: 200, type: TYPES[extname(path)] ?? null, body: await readFile(path) };
    } catch {
      return { status: 404, type: null, body: Buffer.alloc(0) };
    }
  }
  return {
    status: 200,
    type: TYPES['.html'] ?? null,
    body: await readFile(join(root, 'index.html')),
  };
}
