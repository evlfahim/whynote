import type { WhyNote } from './model.js';

export interface StalenessOptions {
  /** Reference "now" date (defaults to today). */
  now?: Date | string;
  /** Notes older than this many days are stale. Default 90. */
  ageThresholdDays?: number;
  /** Previous owner, if known — a different current owner triggers owner-change. */
  previousOwner?: string;
  /** Linked issue state, if known ('open' | 'closed' | ...). */
  issueStatus?: string;
}

export interface StalenessResult {
  stale: boolean;
  reasons: string[];
  ageDays: number;
}

function toDate(d: Date | string): Date {
  return d instanceof Date ? d : new Date(d + (d.length === 10 ? 'T00:00:00Z' : ''));
}

export function ageInDays(dateStr: string, now: Date | string = new Date()): number {
  const then = toDate(dateStr);
  const ref = toDate(now);
  const ms = ref.getTime() - then.getTime();
  return Math.floor(ms / 86400000);
}

export function checkStaleness(note: WhyNote, opts: StalenessOptions = {}): StalenessResult {
  const now = opts.now ?? new Date();
  const threshold = opts.ageThresholdDays ?? 90;
  const ageDays = ageInDays(note.date, now);
  const reasons: string[] = [];

  if (ageDays > threshold) reasons.push(`age: ${ageDays}d > ${threshold}d threshold`);
  if (opts.previousOwner && opts.previousOwner !== note.owner) {
    reasons.push(`owner-change: ${opts.previousOwner} -> ${note.owner}`);
  }
  if (opts.issueStatus && opts.issueStatus.toLowerCase() === 'closed') {
    reasons.push('issue-closed');
  }

  return { stale: reasons.length > 0, reasons, ageDays };
}

export function filterStale(notes: WhyNote[], opts: StalenessOptions = {}): Array<{ note: WhyNote; result: StalenessResult }> {
  return notes
    .map(note => ({ note, result: checkStaleness(note, opts) }))
    .filter(x => x.result.stale);
}
