import { describe, it, expect } from 'vitest';
import { parseWhyNote, validateWhyNote, whyNoteSchema } from '../src/model.js';

const valid = {
  id: 'use-sqlite',
  title: 'Use SQLite for storage',
  choice: 'Adopt SQLite instead of Postgres',
  diff: 'https://example.com/commit/abc',
  issue: 'https://example.com/issues/1',
  owner: 'alice',
  date: '2026-12-01',
  status: 'active',
  tags: ['storage', 'db'],
  body: 'Because local-first.',
};

describe('whynote model', () => {
  it('parses a valid note', () => {
    const n = parseWhyNote(valid);
    expect(n.id).toBe('use-sqlite');
    expect(n.status).toBe('active');
    expect(n.tags).toEqual(['storage', 'db']);
  });

  it('applies defaults', () => {
    const n = parseWhyNote({ id: 'a-b', title: 't', choice: 'c', owner: 'o', date: '2026-01-01' });
    expect(n.status).toBe('active');
    expect(n.tags).toEqual([]);
    expect(n.diff).toBe('');
    expect(n.issue).toBe('');
    expect(n.body).toBe('');
  });

  it('rejects missing required fields', () => {
    const r = validateWhyNote({ id: 'x' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  });

  it('rejects bad id, bad date, bad status, bad issue url', () => {
    expect(validateWhyNote({ ...valid, id: 'Bad ID!' }).ok).toBe(false);
    expect(validateWhyNote({ ...valid, date: '12/01/2026' }).ok).toBe(false);
    expect(validateWhyNote({ ...valid, status: 'bogus' }).ok).toBe(false);
    expect(validateWhyNote({ ...valid, issue: 'not-a-url' }).ok).toBe(false);
  });

  it('allows empty issue and diff', () => {
    const n = parseWhyNote({ ...valid, issue: '', diff: '' });
    expect(n.issue).toBe('');
  });

  it('schema is exported for reuse', () => {
    expect(whyNoteSchema).toBeDefined();
  });
});
