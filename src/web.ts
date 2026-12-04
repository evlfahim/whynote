import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listNotes } from './storage.js';
import { checkStaleness } from './staleness.js';
import { formatSnippet } from './snippet.js';

function resolvePublicDir(): string {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    return path.join(here, '..', 'public');
  } catch {
    return path.join(process.cwd(), 'public');
  }
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function send(res: http.ServerResponse, status: number, body: string, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

export function createServer(root: string): http.Server {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const p = url.pathname;

      if (p === '/api/notes') {
        const notes = await listNotes(root);
        const threshold = Number(url.searchParams.get('threshold') ?? 90);
        const data = notes.map(n => {
          const stale = checkStaleness(n, { ageThresholdDays: threshold });
          return { ...n, stale: stale.stale, reasons: stale.reasons, ageDays: stale.ageDays };
        });
        return send(res, 200, JSON.stringify(data), 'application/json; charset=utf-8');
      }

      const m = p.match(/^\/api\/notes\/([a-z0-9][a-z0-9-]*)\/snippet$/);
      if (m) {
        const notes = await listNotes(root);
        const note = notes.find(n => n.id === m[1]);
        if (!note) return send(res, 404, 'not found');
        const format = url.searchParams.get('format') === 'plain' ? 'plain' : 'markdown';
        return send(res, 200, formatSnippet(note, format), 'text/plain; charset=utf-8');
      }

      if (p === '/' || p === '/index.html') {
        const html = await fs.readFile(path.join(resolvePublicDir(), 'index.html'), 'utf8');
        return send(res, 200, html, MIME['.html']);
      }

      const file = path.join(resolvePublicDir(), p.replace(/^\/+/, ''));
      if (!file.startsWith(resolvePublicDir())) return send(res, 403, 'forbidden');
      try {
        const data = await fs.readFile(file);
        const ext = path.extname(file);
        return send(res, 200, data.toString('utf8'), MIME[ext] ?? 'application/octet-stream');
      } catch {
        return send(res, 404, 'not found');
      }
    } catch (err: any) {
      return send(res, 500, `error: ${err?.message ?? err}`);
    }
  });
}

export async function startWeb(root: string, port: number): Promise<http.Server> {
  const server = createServer(root);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve());
  });
  return server;
}
