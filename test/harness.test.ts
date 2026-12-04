import { describe, it, expect } from 'vitest';
import { greet, VERSION } from '../src/index.js';

describe('harness', () => {
  it('greets', () => {
    expect(greet('whynote')).toBe('whynote: hello whynote');
  });
  it('exposes a version', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
