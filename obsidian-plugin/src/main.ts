import { Plugin, ItemView, WorkspaceLeaf, Notice, TFile, setIcon } from 'obsidian';
import { initStorage, listNotes } from 'whynote-core/dist/storage.js';
import { checkStaleness } from 'whynote-core/dist/staleness.js';
import { formatSnippet } from 'whynote-core/dist/snippet.js';
import type { WhyNote } from 'whynote-core/dist/model.js';

const VIEW_TYPE = 'whynote-sidebar';

class WhyNoteView extends ItemView {
  constructor(leaf: WorkspaceLeaf, private plugin: WhyNotePlugin) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return 'WhyNotes';
  }

  getIcon(): string {
    return 'lightbulb';
  }

  async onOpen(): Promise<void> {
    await this.render();
  }

  async onRefresh(): Promise<void> {
    await this.render();
  }

  async render(): Promise<void> {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass('whynote-view');

    const root = this.plugin.vaultRoot();
    await initStorage(root);
    const notes = await listNotes(root);

    const header = container.createEl('div', { cls: 'whynote-header' });
    header.createEl('h3', { text: `WhyNotes (${notes.length})` });

    if (notes.length === 0) {
      container.createEl('p', { text: 'No why-notes yet. Use “WhyNote: New note” or the CLI.' });
      return;
    }

    for (const note of notes) {
      container.appendChild(this.renderNote(note));
    }
  }

  private renderNote(note: WhyNote): HTMLElement {
    const el = document.createElement('div');
    el.className = 'whynote-card';

    const stale = checkStaleness(note);
    const titleEl = el.createDiv({ cls: 'whynote-title' });
    titleEl.setText(note.title);

    const meta = el.createDiv({ cls: 'whynote-meta' });
    meta.setText(`${note.status} · ${note.owner} · ${note.date}`);

    const badge = el.createSpan({ cls: stale.stale ? 'whynote-badge stale' : 'whynote-badge ok' });
    badge.setText(stale.stale ? 'stale' : 'fresh');

    if (stale.stale) {
      const reasons = el.createDiv({ cls: 'whynote-reasons' });
      reasons.setText(stale.reasons.join('; '));
    }

    const btn = el.createEl('button', { text: 'Copy snippet' });
    btn.addEventListener('click', () => {
      void this.plugin.copySnippet(note);
    });

    return el;
  }
}

export default class WhyNotePlugin extends Plugin {
  vaultRoot(): string {
    // Obsidian exposes the vault path via this.app.vault.adapter; fall back to cwd.
    const adapter = (this.app.vault as unknown as { adapter?: { basePath?: string } }).adapter;
    return adapter?.basePath ?? process.cwd();
  }

  async copySnippet(note: WhyNote): Promise<void> {
    const text = formatSnippet(note, 'markdown');
    await navigator.clipboard.writeText(text);
    new Notice(`Copied why-note: ${note.title}`);
  }

  async onload(): Promise<void> {
    this.registerView(VIEW_TYPE, leaf => new WhyNoteView(leaf, this));

    this.addRibbonIcon('lightbulb', 'WhyNotes', () => {
      void this.activateView();
    });

    this.addCommand({
      id: 'show-whynotes',
      name: 'Show WhyNotes sidebar',
      callback: () => void this.activateView(),
    });

    this.addCommand({
      id: 'copy-current-note-snippet',
      name: 'Copy current note snippet',
      callback: () => void this.copyCurrentNoteSnippet(),
    });
  }

  async activateView(): Promise<void> {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) ?? workspace.getLeaf('tab');
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  async copyCurrentNoteSnippet(): Promise<void> {
    const file = this.app.workspace.getActiveFile();
    if (!file) {
      new Notice('No active file');
      return;
    }
    const root = this.vaultRoot();
    const notes = await listNotes(root);
    const match = notes.find(n => n.title === file.basename || n.id === file.basename);
    if (!match) {
      new Notice('No why-note matches the active file');
      return;
    }
    await this.copySnippet(match);
  }
}
