import type { WhyNote } from './model.js';

export function formatSnippet(note: WhyNote, format: 'markdown' | 'plain' = 'markdown'): string {
  const lines: string[] = [];
  if (format === 'markdown') {
    lines.push(`**${note.title}**`);
    lines.push('');
    lines.push(`- Choice: ${note.choice}`);
    lines.push(`- Owner: ${note.owner}`);
    lines.push(`- Date: ${note.date}`);
    lines.push(`- Status: ${note.status}`);
    if (note.diff) lines.push(`- Diff: ${note.diff}`);
    if (note.issue) lines.push(`- Issue: ${note.issue}`);
    if (note.tags.length) lines.push(`- Tags: ${note.tags.join(', ')}`);
    if (note.body.trim()) { lines.push(''); lines.push(note.body.trim()); }
  } else {
    lines.push(note.title);
    lines.push(`Choice: ${note.choice}`);
    lines.push(`Owner: ${note.owner}`);
    lines.push(`Date: ${note.date}`);
    lines.push(`Status: ${note.status}`);
    if (note.diff) lines.push(`Diff: ${note.diff}`);
    if (note.issue) lines.push(`Issue: ${note.issue}`);
    if (note.tags.length) lines.push(`Tags: ${note.tags.join(', ')}`);
    if (note.body.trim()) { lines.push(''); lines.push(note.body.trim()); }
  }
  return lines.join('\n');
}
