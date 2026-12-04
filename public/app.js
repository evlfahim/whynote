const list = document.getElementById('list');
const count = document.getElementById('count');
const fStatus = document.getElementById('f-status');
const fOwner = document.getElementById('f-owner');
const fStale = document.getElementById('f-stale');
let notes = [];

async function load() {
  const res = await fetch('/api/notes');
  notes = await res.json();
  render();
}

function render() {
  const status = fStatus.value;
  const owner = fOwner.value.trim().toLowerCase();
  const staleOnly = fStale.checked;
  const filtered = notes.filter(n =>
    (!status || n.status === status) &&
    (!owner || n.owner.toLowerCase().includes(owner)) &&
    (!staleOnly || n.stale)
  );
  count.textContent = `${filtered.length} of ${notes.length} note(s)`;
  if (!filtered.length) { list.innerHTML = '<div class="empty">No notes match.</div>'; return; }
  list.innerHTML = '';
  for (const n of filtered) {
    const card = document.createElement('article');
    card.className = 'card';
    const reasons = (n.reasons || []).map(r => `<div>${escapeHtml(r)}</div>`).join('');
    card.innerHTML = `
      <h2>${escapeHtml(n.title)}
        <span class="badge ${escapeHtml(n.status)}">${escapeHtml(n.status)}</span>
        ${n.stale ? '<span class="badge stale">stale</span>' : ''}
      </h2>
      <div class="meta">${escapeHtml(n.id)} · owner: ${escapeHtml(n.owner)} · ${escapeHtml(n.date)} · ${n.ageDays}d old</div>
      <div class="choice">${escapeHtml(n.choice)}</div>
      ${n.stale ? `<div class="reasons">${reasons}</div>` : ''}
      <div class="meta">${n.diff ? `diff: ${escapeHtml(n.diff)} · ` : ''}${n.issue ? `issue: ${escapeHtml(n.issue)}` : ''}</div>
      <div class="actions">
        <button data-act="copy-md">Copy markdown</button>
        <button data-act="copy-plain">Copy plain</button>
        <button data-act="show">Show</button>
      </div>`;
    card.querySelector('[data-act=copy-md]').onclick = (e) => copy(n.id, 'markdown', e.currentTarget);
    card.querySelector('[data-act=copy-plain]').onclick = (e) => copy(n.id, 'plain', e.currentTarget);
    card.querySelector('[data-act=show]').onclick = () => show(n.id);
    list.appendChild(card);
  }
}

async function copy(id, format, btn) {
  const res = await fetch(`/api/notes/${id}/snippet?format=${format}`);
  const text = await res.text();
  try { await navigator.clipboard.writeText(text); } catch { /* clipboard unavailable */ }
  const orig = btn.textContent; btn.textContent = 'Copied!';
  setTimeout(() => { btn.textContent = orig; }, 1200);
}

async function show(id) {
  const res = await fetch(`/api/notes/${id}/snippet?format=markdown`);
  const text = await res.text();
  alert(text);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

[fStatus, fOwner, fStale].forEach(el => el.addEventListener('input', render));
fStale.addEventListener('change', render);
load();
