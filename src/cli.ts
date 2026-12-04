#!/usr/bin/env node
import { greet, VERSION } from './index.js';

const args = process.argv.slice(2);
if (args[0] === '--version' || args[0] === '-v') {
  console.log(VERSION);
} else {
  console.log(greet(args[0] ?? 'world'));
}
