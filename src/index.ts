export const VERSION = '0.1.0';

export function greet(name: string): string {
  return `whynote: hello ${name}`;
}

export * from './model.js';
export * from './storage.js';
export * from './staleness.js';
export * from './snippet.js';
export * from './web.js';
export * from './adr.js';
