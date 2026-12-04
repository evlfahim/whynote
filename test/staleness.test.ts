import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkStaleness, ageInDays, filterStale } from '../src/staleness.js';
import { parseNoteFile } from '../src/storage.js';
import type { WhyNote } from '../src/model.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): WhyNote =>
  parseNoteFile(readFileSync(path.join(here, 'fixtures', 'notes', name), 'utf8'));

const NOW = '2026-12-04';

describe('ageInDays', () => {
  it('computes whole days', () => {
    expect(ageInDays('2026-01-01', NOW)).toBe(337);
    expect(ageInDays('2026-12-04', NOW)).toBe(0);
  });
});

describe('checkStaleness', () => {
  it('flags old note by age', () => {
    const r = checkStaleness(fixture('old-active.md'), { now: NOW, ageThresholdDays: 90 });
    expect(r.stale).toBe(true);
    expect(r.reasons.some(x => x.startsWith('age:'))).toBe(true);
  });

  it('does not flag fresh note', () => {
    const r = checkStaleness(fixture('fresh-active.md'), { now: NOW, ageThresholdDays: 90 });
    expect(r.stale).toBe(false);
    expect(r.reasons).toEqual([]);
  });

  it('flags owner change', () => {
    const r = checkStaleness(fixture('fresh-active.md'), { now: NOW, previousOwner: 'alice' });
    expect(r.stale).toBe(true);
    expect(r.reasons.some(x => x.startsWith('owner-change:'))).toBe(true);
  });

  it('does not flag when owner unchanged', () => {
    const r = checkStaleness(fixture('fresh-active.md'), { now: NOW, previousOwner: 'bob' });
    expect(r.stale).toBe(false);
  });

  it('flags closed issue', () => {
    const r = checkStaleness(fixture('fresh-active.md'), { now: NOW, issueStatus: 'closed' });
    expect(r.stale).toBe(true);
    expect(r.reasons).toContain('issue-closed');
  });

  it('does not flag open issue', () => {
    const r = checkStaleness(fixture('fresh-active.md'), { now: NOW, issueStatus: 'open' });
    expect(r.stale).toBe(false);
  });

  it('combines multiple reasons', () => {
    const r = checkStaleness(fixture('old-active.md'), { now: NOW, previousOwner: 'dave', issueStatus: 'closed' });
    expect(r.reasons.length).toBe(3);
  });
});

describe('filterStale', () => {
  it('returns only stale notes', () => {
    const notes = [fixture('old-active.md'), fixture('fresh-active.md'), fixture('superseded.md')];
    const stale = filterStale(notes, { now: NOW, ageThresholdDays: 90 });
    expect(stale.map(x => x.note.id).sort()).toEqual(['old-active', 'superseded']);
  });
});
