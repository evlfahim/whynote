// Loads the built plugin in a mocked Obsidian environment and exercises the core flow.
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');

// Mock 'obsidian' module before requiring the bundle.
const obsidianMock = {
  Plugin: class {
    constructor() { this.commands = []; this.ribbonIcons = []; this.views = []; }
    addRibbonIcon(icon, title, cb) { this.ribbonIcons.push({ icon, title }); }
    addCommand(cmd) { this.commands.push(cmd); }
    registerView(type, factory) { this.views.push({ type, factory }); }
    async onload() { await super.onload?.(); }
  },
  ItemView: class {
    constructor(leaf) { this.leaf = leaf; this.containerEl = { children: [{}, makeEl()] }; }
    getViewType() { return 'whynote-sidebar'; }
    getDisplayText() { return 'WhyNotes'; }
    getIcon() { return 'lightbulb'; }
    async onOpen() {}
    async onRefresh() {}
  },
  Notice: class { constructor(msg) { this.msg = msg; } },
  setIcon: () => {},
};

function makeEl() {
  const el = {
    children: [],
    text: '',
    addClass() {},
    empty() { el.children = []; },
    createEl(tag, opts) { const c = makeEl(); c.tag = tag; if (opts?.text) c.text = opts.text; el.children.push(c); return c; },
    createDiv(opts) { const c = makeEl(); if (opts?.text) c.text = opts.text; el.children.push(c); return c; },
    createSpan(opts) { const c = makeEl(); if (opts?.text) c.text = opts.text; el.children.push(c); return c; },
    setText(t) { el.text = t; },
    appendChild(c) { el.children.push(c); return c; },
    addEventListener() {},
  };
  return el;
}

global.document = { createElement: () => makeEl() };
Object.defineProperty(global, 'navigator', { value: { clipboard: { writeText: async () => {} } }, configurable: true });
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  if (request === 'obsidian') return 'obsidian-mock';
  return origResolve.call(this, request, ...args);
};
const origLoad = Module._load;
Module._load = function (request, ...args) {
  if (request === 'obsidian') return obsidianMock;
  return origLoad.call(this, request, ...args);
};

(async () => {
  const plugin = require('../main.js');
  const PluginClass = plugin.default;
  assert.ok(PluginClass, 'default export is the plugin class');

  const vault = fs.mkdtempSync(path.join(os.tmpdir(), 'whynote-vault-'));
  const instance = new PluginClass();
  instance.app = {
    vault: { adapter: { basePath: vault } },
    workspace: {
      getLeavesOfType: () => [],
      getRightLeaf: () => null,
      getLeaf: () => ({ setViewState: async () => {} }),
      revealLeaf: () => {},
      getActiveFile: () => null,
    },
  };
  await instance.onload();
  assert.strictEqual(instance.commands.length, 2, 'two commands registered');
  assert.strictEqual(instance.ribbonIcons.length, 1, 'ribbon icon registered');
  assert.strictEqual(instance.views.length, 1, 'sidebar view registered');

  // Seed a note via whynote-core, then render the view.
  const { writeNote } = require('whynote-core/dist/storage.js');
  await writeNote(vault, {
    id: 'test-note', title: 'Test decision', choice: 'Use X', date: '2026-01-01',
    status: 'active', owner: 'alice', tags: [], body: 'Because reasons.',
  });
  const factory = instance.views[0].factory;
  const view = factory({});
  await view.render();
  const text = JSON.stringify(view.containerEl);
  assert.ok(text.includes('Test decision'), 'view renders note title');
  assert.ok(text.includes('WhyNotes (1)'), 'view shows count');

  fs.rmSync(vault, { recursive: true, force: true });
  console.log('plugin load test: OK');
})().catch(err => { console.error(err); process.exit(1); });
