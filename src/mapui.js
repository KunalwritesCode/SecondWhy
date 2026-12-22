// Everything you read and press on the topic map: group names, topic names, the side panel and the bottom bar.
import { GROUPS, TOPICS, LINKS } from './map-data.js';
import { pathTo, indexOf } from './map.js';
import { source } from './sources.js';
import { COVERS } from './covers.js';
import * as store from './store.js';

const $ = s => document.querySelector(s), byId = Object.fromEntries(TOPICS.map(t => [t.id, t])), group = id => GROUPS.find(g => g.id === id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const show = (e, v) => { e.classList.toggle('on', v); e.inert = !v; };
const STATES = ['Not yet', 'Shaky', 'I can explain it'];

export class MapUi {
  constructor(ctx) {
    Object.assign(this, ctx); this.map = this.S.map; this.S.calm = this.calm; this.group = null; this.topic = null; this.path = null;
    this.box = $('#map'); this.panel = $('#topic'); this.dock = $('#dock');
    this.groupBtns = GROUPS.map(g => { const b = el('button', { type: 'button', className: 'g', onclick: () => this.go(null, g.id), onpointerenter: e => { if (e.pointerType === 'mouse' && !this.group && !this.path) this.map.lightGroup(g.id); }, onpointerleave: () => { if (!this.group && !this.path) this.map.light(null); } }, el('b', { textContent: g.name }), el('span', { textContent: g.say })); b.onfocus = b.onpointerenter.bind(null, { pointerType: 'mouse' }); this.box.append(b); return b; });
    this.topicBtns = TOPICS.map(t => { const b = el('button', { type: 'button', className: 't', textContent: t.name, onclick: () => this.go(t.id), onpointerenter: () => { this.map.over = t.id; if (!this.path && !this.topic) this.map.light(t.id); }, onpointerleave: () => { this.map.over = null; if (!this.path && !this.topic) this.map.light(null); } }); this.box.append(b); return b; });
    $('#t-close').onclick = () => this.back(); $('#t-path').onclick = () => this.showPath(this.path ? null : this.topic);
    $('#whole').onclick = () => this.path ? this.showPath(null) : this.go(null, null); $('#myroute').onclick = () => this.showRoute(); $('#t-goal button').onclick = () => this.goalDo?.(); $('#prev').onclick = () => this.step(-1); $('#nextg').onclick = () => this.step(1);
    $('#t-recall').replaceChildren(...STATES.map((s, v) => el('button', { type: 'button', textContent: s, onclick: () => { store.setRecall(this.topic, v); if (v) this.sfx.mend(v); this.recall(); this.say(byId[this.topic].name + ': ' + s); } })));
  }
  enter(topic) { this.map.lu.uDraw.value = this.calm ? 1 : 0; this.t0 = performance.now(); this.show(true); this.group = this.topic = this.path = null; show(this.panel, false); this.map.light(null); this.frame(true); if (!this.calm) this.map.view.h *= .45; if (topic) this.go(topic); else this.refresh(); }
  show(v) { show(this.box, v); show(this.dock, v); if (!v) show(this.panel, false); else { if (this.topic && !(this.path && innerWidth <= 760)) show(this.panel, true); this.refresh(); } }
  resize() { if (this.S.mode === 'map') this.frame(true); }
  step(d) { const i = GROUPS.findIndex(g => g.id === this.group); this.go(null, GROUPS[(i + d + GROUPS.length) % GROUPS.length].id); }
  back() { if (this.path) return this.showPath(null); if (this.topic) { const b = this.topicBtns[indexOf(this.topic)]; this.go(null, this.group); b.focus({ preventScroll: true }); } else if (this.group) this.go(null, null); }
  // Open a topic, a group, or (with neither) the whole map.
  go(topic, g) {
    if (topic && !byId[topic]) topic = null; this.path = null; this.topic = topic || null; this.group = topic ? byId[topic].g : g || null; this.map.focus = this.group; this.map.sel = this.topic; this.map.over = null; this.map.light(this.topic);
    history.replaceState(null, '', this.topic ? '#topic-' + this.topic : '#map'); if (topic) { this.fill(byId[topic]); this.sfx.tick(2); } show(this.panel, !!topic); this.refresh(); this.frame();
    if (topic) $('#t-name').focus({ preventScroll: true }); else this.say(this.group ? group(this.group).name + '. ' + group(this.group).say : 'Whole map');
  }
  // Light a set of topics, such as the ones in your plan.
  showSet(ids, title) {
    this.topic = null; this.group = null; this.path = 'set'; this.title = title; this.near = new Set(ids); this.up = {}; this.settle = 1.6; this.map.focus = null; this.map.sel = null; this.map.light(null, new Set(ids)); show(this.panel, false); history.replaceState(null, '', '#map'); this.refresh(); this.frame(); this.say(title);
  }
  // Your study route: every pearl on it lit, the next few named and numbered, today's with a gold ring.
  showRoute() {
    const r = this.study.route(); if (!r) return; this.topic = this.group = null; this.path = 'route'; this.title = r.text; const next = [r.now, ...r.order.filter(id => id !== r.now)].filter(Boolean).slice(0, innerWidth <= 760 ? 5 : r.order.length < 13 ? 12 : 7); this.near = new Set([...(next.length ? next : r.all), ...(innerWidth <= 760 && r.order.length > 5 ? [] : r.ends)]); this.nums = Object.fromEntries(next.map((id, i) => [id, i + 1])); this.all = new Set([...r.all, ...r.ends]);
    this.up = {}; this.settle = 1.6; this.map.focus = this.map.sel = null; this.map.light(null, this.all); show(this.panel, false); history.replaceState(null, '', '#map'); this.refresh(); this.frame(); this.say(`Your route. ${r.text}. Next: ${next.map(id => byId[id].name).join(', ')}.`);
  }
  showPath(id) {
    this.path = id; if (id) { const role = byId[id].g === 'roles', set = pathTo(id, role ? 1 : 9); this.near = pathTo(id, role ? 1 : 2); this.up = {}; this.settle = 1.6; this.map.focus = null; this.map.light(id, set); this.say(set.size - 1 + (set.size === 2 ? ' topic leads to ' : ' topics lead to ') + byId[id].name); } else { if (this.path === null) this.title = ''; this.map.focus = this.group; this.map.light(this.topic); }
    if (innerWidth <= 760) show(this.panel, !id && !!this.topic); this.refresh(); this.frame();
  }
  frame(now) { // leave room for the header, the bar and the panel
    const w = innerWidth, h = innerHeight, small = w <= 760, r = { l: small ? 4 : 20, t: small ? 64 : 70, r: w - (small ? 4 : 20), b: h - 84 };
    if (this.topic && !(this.path && small)) { if (small) r.b = h * .43; else r.r = w - this.panel.offsetWidth - 40; }
    const m = this.map; m.frame(this.path === 'route' ? m.boxOf(small ? this.near : this.all) : this.path ? m.boxOf(this.near) : this.group ? m.boxGroup(this.group) : m.boxAll(), r, w, h, now);
  }
  refresh() {
    const r = this.study?.route(), set = this.path === 'set' || this.path === 'route'; this.map.now = r?.now || null; $('#myroute').hidden = !r || !!this.path || !!this.group;
    const ready = TOPICS.filter(t => t.g !== 'roles'), n = ready.filter(t => store.recall(t.id) === 2).length, i = GROUPS.findIndex(g => g.id === this.group);
    this.dock.classList.toggle('in', !!this.group); $('#d-text').textContent = set ? this.title : this.path ? 'What leads to ' + byId[this.path].name : this.group ? group(this.group).name : n ? `${n} of ${ready.length} you can explain` : 'Pick a group';
    $('#t-path').textContent = this.path ? 'Back to the group' : 'Show what leads here'; $('#whole').textContent = set ? 'Whole map' : this.path ? 'Back' : 'Whole map'; this.dock.classList.toggle('path', !!this.path); this.box.classList.toggle('picked', !!this.topic); this.dock.classList.toggle('side', !!this.topic); if (this.box.classList.contains('on')) show(this.dock, !(innerWidth <= 760 && this.topic && !this.path)); $('#prev').disabled = $('#nextg').disabled = i < 0;
    this.groupBtns.forEach((b, k) => { b.disabled = !!this.group || !!this.path; b.classList.toggle('head', this.group === GROUPS[k].id && !this.path); b.classList.toggle('off', !!this.path || (!!this.group && this.group !== GROUPS[k].id)); });
    this.topicBtns.forEach((b, k) => { const t = TOPICS[k], v = this.path ? this.near.has(t.id) : this.group ? this.group === t.g : t.g === 'roles' || t.id === r?.now; b.classList.toggle('on', v); const tag = t.id === r?.now && r.today ? 'Today' : this.path === 'route' ? this.nums[t.id] : ''; b.classList.toggle('only', !this.path && !this.group && t.g !== 'roles'); tag ? b.dataset.n = tag : delete b.dataset.n; b.classList.toggle('today', t.id === r?.now); b.classList.toggle('late', !this.group && !this.path); b.classList.toggle('sel', t.id === (this.path || this.topic)); b.disabled = !v; b.setAttribute('aria-label', t.name + ', ' + STATES[store.recall(t.id)].toLowerCase()); });
  }
  recall() { const v = store.recall(this.topic); [...$('#t-recall').children].forEach((b, i) => b.setAttribute('aria-pressed', i === v)); this.goal(); this.refresh(); }
  goal() { // where this topic sits in your study plan
    const id = this.topic, r = this.study.route(), box = $('#t-goal'), b = box.querySelector('button'), put = (text, label, f) => { box.hidden = false; box.querySelector('p').textContent = text; b.textContent = label; this.goalDo = f; };
    if (r?.order.includes(id)) id === r.now && r.today ? put('This is today’s topic.', 'Back to today', () => this.onStudy()) : put(`On your route. You’d reach it ${r.when(id)}.`, 'Do it today', () => { this.study.first(id); this.goal(); this.refresh(); this.say(byId[id].name + ' is today’s topic now'); });
    else if (store.recall(id) === 2) box.hidden = true; else put('', byId[id].g === 'roles' ? 'Make this role my goal' : 'Make this a goal', () => this.onStudy(id));
  }
  fill(t) {
    $('#t-group').textContent = group(t.g).name; $('#t-name').textContent = t.name; $('#t-is').textContent = t.is; $('#t-q').textContent = t.q; $('#t-why').textContent = t.why;
    const list = (id, items, end) => { const box = $(id); box.hidden = !items.length; box.querySelector('ul').replaceChildren(...items.map(l => el('li', {}, el('button', { type: 'button', textContent: byId[l[end]].name, onclick: () => this.go(l[end]) }), el('span', { textContent: l[2] })))); };
    list('#t-from', LINKS.filter(l => l[1] === t.id), 0); list('#t-to', LINKS.filter(l => l[0] === t.id), 1);
    const c = COVERS[t.id], d = $('#t-covers'); d.hidden = !c; d.open = false; if (c) d.querySelector('ul').replaceChildren(...c.map(x => el('li', { textContent: x })));
    const s = source(t.src), a = $('#t-src'); a.href = s.url; a.textContent = s.name; $('#t-note').textContent = s.by + '. ' + s.note; this.panel.scrollTop = 0; $('#t-path').hidden = !LINKS.some(l => l[1] === t.id); $('#t-focus').hidden = t.g === 'roles'; this.recall();
  }
  tick() { // keep the names on their pearls
    const S = this.S, m = this.map, u = m.lu.uDraw; if (u.value < 1.3) u.value = this.calm ? 1.4 : Math.min(1.4, u.value + (this.last ? Math.min(.05, S.t - this.last) : 0) * .55); this.last = S.t;
    const k = S.h / 2 / m.view.h, gs = Math.max(17, Math.min(38, k * .19)), done = u.value > .9;
    GROUPS.forEach((g, i) => { const b = this.groupBtns[i]; if (b.classList.contains('off')) return; const [x, y] = S.project(m.home[i]); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; if (!this.group) b.style.fontSize = gs + 'px'; else b.style.fontSize = ''; b.classList.toggle('in', u.value * 1.5 - ((m.port ? -m.home[i].y : m.home[i].x) + 4) / 8 * 1.15 > .05); });
    const taken = [], fit = this.path && this.settle > 0; if (fit) this.settle -= 1 / 60;
    const now = this.path && m.now ? indexOf(m.now) : -1, names = this.names ||= {}; if (now >= 0 && this.topicBtns[now].dataset.n === 'Today') { const [x, y] = S.project(m.pos[now]); taken.push({ l: x - 30, r: x + 30, t: y - k * .1 - 26, b: y }); } // keep the Today tag clear
    TOPICS.forEach((t, i) => { const b = this.topicBtns[i]; if (!b.classList.contains('on')) return; const [x, y] = S.project(m.pos[i]), at = t.id === m.now ? 1.34 : 1; let slide = 0;
      if (this.path) { // if two names would touch, one moves above its pearl
        if (!b.classList.contains('only')) names[t.id] = b.offsetWidth; const w = names[t.id] / 2 - 6, r = k * .08 * at; slide = Math.max(w + 6, Math.min(S.w - w - 6, x)) - x; const box = up => ({ l: x + slide - w, r: x + slide + w, t: up ? y - r - 24 : y + r, b: up ? y - r : y + r + 24 }), hit = q => taken.some(o => q.l < o.r && q.r > o.l && q.t < o.b && q.b > o.t);
        if (fit) { const low = hit(box(false)), high = hit(box(true)); this.up[t.id] = t.id !== m.now && low && !high; b.classList.toggle('only', this.path === 'route' && t.id !== m.now && low && high); } // no room at all: its number stays
        if (b.classList.contains('only')) taken.push({ l: x - r, r: x + r, t: y - r, b: y + r }); else taken.push(box(this.up[t.id]), { l: x - r, r: x + r, t: y - r, b: y + r });
        if (this.up[t.id]) { b.style.paddingTop = '0px'; b.style.marginTop = '0px'; b.style.setProperty('--ny', `calc(100% + ${r + 4}px)`); b.style.setProperty('--nx', -slide + 'px'); b.style.transform = `translate(${x + slide}px,${y - r - 4}px) translate(-50%,-100%)`; return; }
      }
      b.style.transform = `translate(${x + slide}px,${y}px) translate(-50%,0)`; const pr = k * (t.g === 'roles' ? .108 : .076) * (m.port ? 1.05 : 1) * (1 + m.hot[i] * .28) * at; if (b.dataset.n) { b.style.setProperty('--nx', -slide + 'px'); b.style.setProperty('--ny', (b.dataset.n === 'Today' ? -13 : pr) + 'px'); } b.style.paddingTop = pr * 2 + 6 + 'px'; b.style.marginTop = -pr + 'px'; });
    this.box.classList.toggle('ready', done);
  }
}
