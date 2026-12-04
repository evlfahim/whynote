import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startWeb } from '../src/web.js';
import { writeNote, initStorage } from '../src/storage.js';
import { parseWhyNote } from '../src/model.js';

let root: string;
let server: any;
let base: string;

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'whynote-web-'));
  await initStorage(root);
  await writeNote(root, parseWhyNote({ id: 'web-note', title: 'Web Note', choice: 'use web', owner: 'alice', date: '2020-01-01', status: 'active', tags: [], body: '' }));
  server = await startWeb(root, 0);
  const addr = server.address();
  base = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise(r => server.close(r));
  await fs.rm(root, { recursive: true, force: true });
});

describe('web server', () => {
  it('serves index.html', async () => {
    const res = await fetch(`${base}/`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('WhyNote');
  });
  it('serves /api/notes with staleness', async () => {
    const res = await fetch(`${base}/api/notes`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].id).toBe('web-note');
    expect(data[0].stale).toBe(true);
  });
  it('serves snippet endpoint', async () => {
    const res = await fetch(`${base}/api/notes/web-note/snippet?format=plain`);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('Web Note');
  });
  it('404s unknown note', async () => {
    const res = await fetch(`${base}/api/notes/nope/snippet`);
    expect(res.status).toBe(404);
  });
});
