// The library: every free source, filtered by topic, level and certificate.
import { SOURCES, CHECKED } from './sources.js';
import { GROUPS, TOPICS } from './map-data.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const EXTRA = { 'hf-agents': ['build'], cs50ai: ['ml'], kaggle: ['ml'], fcc: ['dl'], fastai: ['dl'] }; // whole courses that no single topic points to
const topicsOf = s => TOPICS.filter(t => t.src === s.id && t.g !== 'roles'), groupsOf = s => new Set([...topicsOf(s).map(t => t.g), ...(EXTRA[s.id] || [])]);

export function buildLibrary({ topic }) {
  const root = document.querySelector('#lib'), f = { g: '', level: '', cert: false };
  const chips = (name, items, key) => { const box = el('div', { className: 'chips' }); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); box.append(...items.map(([v, label]) => { const b = el('button', { type: 'button', textContent: label, onclick: () => { f[key] = v; draw(); } }); b.dataset.v = v; b.dataset.k = key; return b; })); return box; };
  const cert = el('button', { type: 'button', id: 'only', textContent: 'Free certificate only', onclick: () => { f.cert = !f.cert; draw(); } });
  root.querySelector('#filters').replaceChildren(chips('Topic', [['', 'All topics'], ...GROUPS.filter(g => g.id !== 'roles').map(g => [g.id, g.name])], 'g'), el('div', { className: 'two' }, chips('Level', [['', 'Any level'], ...['Beginner', 'Intermediate', 'Advanced'].map(x => [x, x])], 'level'), cert));
  root.querySelector('#l-sub').textContent = `${SOURCES.length} places to learn, all free. Links checked on ${CHECKED}.`;
  const list = root.querySelector('#rows'), empty = root.querySelector('#none');
  const rows = SOURCES.map(s => { const a = el('a', { href: s.url, target: '_blank', rel: 'noopener', textContent: s.name });
    const r = el('li', {}, el('div', { className: 'n' }, a, el('span', { textContent: s.by })), el('p', { textContent: s.what }), el('div', { className: 'm' }, el('span', { className: s.cert === 'free' ? 'star' : '', textContent: s.note }), el('span', { textContent: s.level })), el('div', { className: 'tp' }, ...topicsOf(s).map(t => el('button', { type: 'button', textContent: t.name, onclick: () => topic(t.id), title: 'Open on the map' })))); return r; });
  list.replaceChildren(...rows);
  function draw() {
    let n = 0; SOURCES.forEach((s, i) => { const ok = (!f.g || groupsOf(s).has(f.g)) && (!f.level || s.level === f.level) && (!f.cert || s.cert === 'free'); rows[i].hidden = !ok; n += ok; });
    root.querySelectorAll('.chips button').forEach(b => b.setAttribute('aria-pressed', f[b.dataset.k] === b.dataset.v)); cert.setAttribute('aria-pressed', f.cert); empty.hidden = n > 0; root.querySelector('#l-count').textContent = n === SOURCES.length ? '' : `Showing ${n}`;
  }
  empty.querySelector('button').onclick = () => { Object.assign(f, { g: '', level: '', cert: false }); draw(); }; draw(); return root;
}
