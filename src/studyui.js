// "Study": set a goal, then see one thing to do today, the days ahead and how far along the route you are.
import * as store from './store.js';
import * as S from './study.js';
import { TOPICS } from './map-data.js';
import { ROLES } from './content.js';
import { source } from './sources.js';
import { findTopics, names } from './search.js';
import { generic } from './plan.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat().filter(k => k != null && k !== false)); return e; };
const $ = s => document.querySelector(s), byId = Object.fromEntries(TOPICS.map(t => [t.id, t])), name = id => byId[id].name;
const nice = (iso, o = { day: 'numeric', month: 'long' }) => new Date(iso + 'T00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const when = (iso, now) => { const n = S.gap(now, iso); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? 'on ' + nice(iso, { weekday: 'long' }) : 'on ' + nice(iso); };
const hours = m => { const h = Math.floor(m / 60), r = m % 60; return [h && `${h} ${h === 1 ? 'hour' : 'hours'}`, r && `${r} minutes`].filter(Boolean).join(' ') || '0 minutes'; }, about = m => m < 90 ? `about ${Math.round(m / 10) * 10} minutes` : `about ${Math.round(m / 60)} hours`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const btn = (text, onclick, cls = 'pill') => el('button', { type: 'button', className: cls, textContent: text, onclick });
const KINDS = [['r-fde', 'FDE interviews'], ['r-aiml', 'AI/ML engineer interviews'], ['r-evals', 'Evals interviews']], DAYS = [[1, 'Mon', 'Monday'], [2, 'Tue', 'Tuesday'], [3, 'Wed', 'Wednesday'], [4, 'Thu', 'Thursday'], [5, 'Fri', 'Friday'], [6, 'Sat', 'Saturday'], [0, 'Sun', 'Sunday']];

export function buildStudy({ say, explain, focus, topic, showRoute, changed }) {
  const root = $('#study'), form = $('#s-form'), check = $('#s-check'), view = $('#s-view'), head = $('#s-head h2'), lead = $('#s-lead'), err = $('#s-err'), own = $('#s-own'), words = $('#s-words'), date = $('#s-date');
  let kind = '', picked = new Set(), offered = [], days, mins, editing = null, draft = null, shown = '', short = false;
  const plan = () => { const s = store.study(); return s && S.schedule(s, store.recalls()); };
  const title = (first, rest) => head.replaceChildren(el('i', { textContent: first }), rest);
  const job = () => { const p = store.plan(); return p && p.topics.some(t => t.id) ? { name: [p.role, p.company].filter(Boolean).join(', ') || 'My job post', ids: p.topics.map(t => t.id).filter(Boolean), date: p.date } : null; };
  const top = node => { root.scrollTop = 0; (node || head).focus({ preventScroll: true }); };
  const screen = s => { form.hidden = s !== 'form'; check.hidden = s !== 'check'; view.hidden = s !== 'view'; shown = s; };

  // --- 1. the goal and your time
  const press = (box, on) => [...box.children].forEach(b => b.setAttribute('aria-pressed', on(b)));
  function kinds() {
    const j = job(); $('#s-kinds').replaceChildren(...[...KINDS, ...(j ? [['job', j.name]] : []), ['own', 'Something else']].map(([k, t]) => { const b = btn(t, () => choose(k), ''); b.dataset.k = k; return b; })); press($('#s-kinds'), b => b.dataset.k === kind); own.hidden = kind !== 'own';
  }
  function choose(k) { kind = k; err.textContent = ''; kinds(); if (k === 'job' && !date.value && job().date > S.today()) date.value = job().date; if (k === 'own') words.focus(); }
  function suggest() { // match what they typed to topics on the map
    const t = words.value.trim(); let hits = t.length < 3 ? [] : findTopics(t, 8).filter(r => names(r.id, r.hits)); if (!hits.length && t.length > 2) hits = findTopics(t, 3).filter(r => r.score > 2.5);
    const ids = hits.slice(0, 5).map(r => r.id); picked = new Set([...picked].filter(id => !offered.includes(id) || ids.includes(id))); if (ids[0] && ![...picked].some(id => ids.includes(id))) picked.add(ids[0]); offered = ids; offer(t);
  }
  function offer(t = words.value.trim()) {
    const all = [...new Set([...picked, ...offered])]; $('#s-note').textContent = all.length ? 'Topics that fit. Tap to add or remove.' : t.length > 2 ? 'Nothing on the map matches yet. It only covers AI topics, so try words like RAG, agents or test sets.' : 'Say it in your own words, such as “explain RAG without freezing”.';
    $('#s-topics').replaceChildren(...all.map(id => { const b = btn(name(id), () => { picked.has(id) ? picked.delete(id) : picked.add(id); b.setAttribute('aria-pressed', picked.has(id)); err.textContent = ''; }, ''); b.setAttribute('aria-pressed', picked.has(id)); return b; }));
  }
  words.oninput = () => { err.textContent = ''; suggest(); }; words.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  $('#s-days').replaceChildren(...DAYS.map(([n, t, full]) => { const b = btn(t, () => { days = days.includes(n) ? days.filter(x => x !== n) : [...days, n]; time(); }, ''); b.dataset.n = n; b.setAttribute('aria-label', full); return b; }));
  $('#s-mins').replaceChildren(...S.CHOICES.slice(0, 5).map(n => { const b = btn(String(n), () => { mins = n; time(); }, ''); b.dataset.n = n; b.setAttribute('aria-label', n + ' minutes'); return b; }));
  function time() { press($('#s-days'), b => days.includes(+b.dataset.n)); press($('#s-mins'), b => +b.dataset.n === mins); $('#s-week').textContent = days.length ? `That’s ${hours(days.length * mins)} a week.` : 'Pick at least one day.'; err.textContent = ''; }
  function openForm(goal, start) { // a new goal, or one to change
    const s = store.study() || S.blank(); editing = goal || null; days = [...s.days]; mins = s.mins; err.textContent = ''; date.min = S.today(); date.value = goal?.date || ''; kind = goal ? goal.kind : start?.kind || ''; if (kind === 'job' && !job()) kind = 'own'; picked = new Set(goal ? goal.targets : start?.ids || []); offered = []; words.value = goal && kind === 'own' ? goal.title : start?.text || '';
    if (start?.kind === 'job' && job()?.date > S.today()) date.value = job().date; title('W', 'hat do you want to explain?'); lead.textContent = 'Pick a goal. You get a route through the map, and one thing to do each day.'; $('#s-go').textContent = goal ? 'Save' : 'Show me the route'; $('#s-cancel').hidden = !store.study()?.goals.length; kinds(); offer(); time(); screen('form');
  }
  form.onsubmit = e => {
    e.preventDefault(); const j = job(), targets = kind === 'own' ? [...picked] : kind === 'job' ? j.ids : kind ? S.targetsOf(kind) : [];
    const stop = (m, n) => { err.textContent = m; n?.focus(); }; if (!kind) return stop('Pick what you’re studying for first.', $('#s-kinds button')); if (!targets.length) return stop('Type what you want to explain, then pick a topic that fits.', words); if (!days.length) return stop('Pick at least one day to study.', $('#s-days button'));
    if (date.value && date.value <= S.today()) return stop('That date has to be in the future. You can also leave it empty.', date);
    const text = words.value.trim(), t = kind === 'own' ? (text.length > 2 && text.length <= 44 ? text[0].toUpperCase() + text.slice(1) : listed(targets.slice(0, 3).map(name))) : kind === 'job' ? j.name : KINDS.find(k => k[0] === kind)[1], same = editing && targets.join() === editing.targets.join();
    draft = { id: editing?.id || 'g' + Date.now(), kind, title: t, targets, core: ROLES.find(r => 'r-' + r.id === kind)?.tiles.map(x => x.id) || [], date: date.value, skip: same ? editing.skip : [], base: same ? editing.base : [], at: editing?.at || Date.now() }; editing ? save() : calibrate();
  };
  $('#s-cancel').onclick = () => { draw(true); top(); };

  // --- 2. what you can already explain
  function calibrate() {
    const box = $('#s-known'), known = new Set(), count = () => { const r = { ...store.recalls() }; known.forEach(id => { r[id] = 2; }); const s = store.study() || S.blank(), left = S.routeOf(draft, r); $('#s-size').textContent = left.length ? `${plural(left.length, 'topic')} to go, ${about(left.reduce((n, id) => n + S.minutes(id, s, r), 0))} in all.` : 'You can explain all of it already.'; };
    const ids = S.routeOf(draft, store.recalls()); box.replaceChildren(...ids.map(id => { const b = btn(name(id), () => { known.has(id) ? known.delete(id) : known.add(id); b.setAttribute('aria-pressed', known.has(id)); count(); }, ''); b.title = byId[id].is; b.setAttribute('aria-pressed', false); return b; }));
    title('T', 'ap what you can already explain.'); lead.textContent = 'Only the ones you could say out loud right now. They get skipped, along with anything that only leads to them.'; $('#s-start').onclick = () => { known.forEach(id => store.setRecall(id, 2, true)); save(); }; count(); screen('check'); top();
  }
  $('#s-back').onclick = () => { title('W', 'hat do you want to explain?'); lead.textContent = 'Pick a goal. You get a route through the map, and one thing to do each day.'; screen('form'); top(); };
  function save() {
    const s = store.study() || { ...S.blank(), again: store.solidDue() }; s.days = days; s.mins = mins; s.goals = [...s.goals.filter(g => g.id !== draft.id), S.settle(draft, store.recalls())]; store.setStudy(s); draft = editing = null; short = false; changed(); draw(true); top(); say('Your route is ready');
  }

  // --- 3. today
  const act = (f, msg) => () => { const s = store.study(); f(s); store.setStudy(s); short = false; changed(); draw(true); top(); if (msg) say(msg); };
  function go(id) { let was = null; explain({ questions: [{ ...generic(byId[id]), id: 'study-' + id, about: byId[id].is }], done: (q, v) => { // if you try again, only the last try counts
    if (was) { store.setStudy(JSON.parse(was.s)); store.setRecall(id, was.r, true); } else was = { s: JSON.stringify(store.study()), r: store.recall(id) }; return finish(id, v); } }); }
  function finish(id, v) { // called once the room has a verdict
    const s = store.study(), back = store.recall(id) === 2, due = S.explained(s, store.recalls(), id, v); store.setRecall(id, v === 'solid' ? 2 : v === 'shaky' || back ? 1 : 0, true); store.setStudy(s); store.comesBack(id); changed();
    const now = S.today(), p = plan(), again = p.days.find(d => d.items.some(i => i.id === id && i.kind === 'learn')); return v === 'solid' ? due ? `It’s solid on your map now. It comes back ${when(due, now)}, just to check.` : 'It has held up every time, so it won’t come back.' : again ? again.d === now ? 'It stays on today’s list.' : `It’s first on your list ${when(again.d, now)}, for a shorter go.` : 'It’s marked shaky on your map.';
  }
  const timer = (id, m) => store.focus().slot.s ? btn('Back to your session', () => focus(), 'pill light') : btn(`Start ${m} minutes`, () => focus(id, m), 'pill light'); // the Focus room keeps the time
  function card(p) {
    const now = S.today(), box = $('#s-card'), s = store.study(), it = p.steps[0], kids = []; box.className = p.state === 'go' ? '' : 'quiet';
    if (it) {
      const t = byId[it.id], src = source(t.src), link = el('a', { href: src.url, target: '_blank', rel: 'noopener', textContent: src.name }), why = S.because(it.id, p.order), total = p.steps.reduce((n, x) => n + x.m, 0);
      if (it.kind === 'again') kids.push(el('h3', { textContent: 'First, say it again. 5 minutes' }), el('p', { className: 'big' }, t.name), el('p', { textContent: 'You could explain this before. Check it still holds before you look anything up.' }), el('div', { className: 'row left' }, btn('Explain it out loud', () => go(it.id), 'pill light'), btn('Not today', act(x => { x.again[it.id].due = S.add(now, 1); }, 'Moved to your next day'), 'pill ghost')));
      else if (short) kids.push(el('h3', { textContent: 'The 10-minute version' }), el('p', { className: 'big' }, t.name), el('ol', {}, el('li', {}, 'Read the start of ', link, ' for 8 minutes.'), el('li', { textContent: 'Close it. Say one sentence about it from memory.' })), el('div', { className: 'row left' }, timer(it.id, S.SHORT), btn('Back to the full one', () => { short = false; card(plan()); }, 'pill ghost'), btn('Done without the timer', act(x => S.sat(x, store.recalls(), it.id, S.SHORT, now, true), 'Done for today'), 'link')));
      else {
        const ready = btn(it.last ? 'I’m ready to explain it' : 'Explain it now', () => go(it.id), 'pill ghost'), more = btn('Done without the timer', act(x => S.sat(x, store.recalls(), it.id, it.m, now), 'Done for today'), 'link');
        kids.push(el('h3', { textContent: `${it.m} minutes${it.of > 1 ? `, part ${it.part} of ${it.of}` : ''}` }), el('p', { className: 'big' }, t.name), el('p', { textContent: t.is }), why ? el('p', {}, `It comes now because it leads to ${why.to}. ${why.why}`) : null,
          el('ol', {}, el('li', {}, 'Learn it from ', link, `, by ${src.by}. Stick to the part about this topic.`), el('li', {}, 'Be ready for this: ', el('q', { textContent: t.q }))), el('div', { className: 'row left' }, timer(it.id, Math.min(50, it.m)), ready, it.m > S.SHORT ? btn('Only have 10 minutes?', () => { short = true; card(plan()); $('#s-card .light').focus({ preventScroll: true }); }, 'link') : null, more));
      }
      if (p.steps.length > 1 && !short) kids.push(el('p', { className: 'then', textContent: `After that: ${listed(p.steps.slice(1).map(x => name(x.id)))}. ${total} minutes in all.` }));
    } else { const next = p.days[0], n = next?.items[0]; if (p.state === 'all') kids.push(el('h3', { textContent: 'Nothing left to learn on this route' }), el('p', { className: 'big' }, n ? `${name(n.id)} comes back ${when(next.d, now)}.` : 'Time to practise the questions.')); else if (n) kids.push(el('h3', { textContent: `Next, ${when(next.d, now).replace('on ', '')}` }), el('p', { className: 'big' }, name(n.id)), el('div', { className: 'row left' }, btn(p.state === 'rest' ? 'Do some today anyway' : 'Keep going', act(x => S.more(x), 'More for today'), 'pill ghost'))); }
    box.replaceChildren(...kids);
  }
  function fit(p) { // offer ways out, never a warning about being behind
    const box = $('#s-fit'), s = store.study(), r = store.recalls(), now = S.today(), bad = p.goals.find(g => g.late); box.hidden = !bad; if (!bad) return;
    const g = bad.goal, gone = g.date <= now, w = S.ways(s, r, g.id), end = bad.finish < '9999' ? nice(bad.finish) : 'over a year from now', opts = [];
    if (!gone && w.mins) opts.push(el('li', {}, btn(`Study ${w.mins} minutes a day`, act(x => { x.mins = w.mins; }, 'Plan updated')), el('span', { textContent: `Instead of ${s.mins}, on the same days.` })));
    if (!gone && w.gone) opts.push(el('li', {}, btn(`Leave out ${plural(w.gone.length, 'topic')}`, act(x => S.leaveOut(x, r, g.id, w.gone), 'Plan updated')), el('span', { textContent: `You’d skip ${listed(w.gone.map(name))}. You can put any of them back.` })));
    if (w.date) opts.push(el('li', {}, btn(`Move the date to ${nice(w.date)}`, act(x => { x.goals.find(y => y.id === g.id).date = w.date; }, 'Plan updated')), el('span', { textContent: gone ? 'Enough time to finish the route.' : 'Only if the date is yours to move.' })));
    opts.push(el('li', {}, btn('Take the date off', act(x => { x.goals.find(y => y.id === g.id).date = ''; }, 'Plan updated')), el('span', { textContent: 'Keep the route and go at your own speed.' })));
    box.replaceChildren(el('h3', { textContent: gone ? `The date for ${g.title} has come.` : `This won’t fit before ${nice(g.date)}.` }), el('p', { textContent: gone ? 'Pick a new date, or carry on without one.' : `At ${s.mins} minutes a day you’d finish ${end}. Pick what gives:` }), el('ul', {}, opts));
  }
  function draw(force) {
    const s = store.study(); if (!s?.goals.length) { if (force || shown !== 'form' && shown !== 'check') openForm(); return; } if (!force && (shown === 'form' || shown === 'check')) return;
    const p = plan(), now = S.today(), last = Object.keys(s.log).sort().at(-1), away = last && S.gap(last, now) > 3 && p.state === 'go' && !s.log[now], near = p.goals.find(g => g.ids.length) || p.goals[0], total = [...new Set(p.goals.flatMap(g => g.all))], done = total.length - p.order.length;
    screen('view'); $('#s-when').textContent = nice(now, { weekday: 'long', day: 'numeric', month: 'long' }); const t = away ? 'Welcome back.' : p.state === 'go' ? (s.log[now] ? 'One more thing.' : 'One thing today.') : p.state === 'done' ? 'Done for today.' : p.state === 'rest' ? 'Rest today.' : 'You can explain all of it.'; title(t[0], t.slice(1));
    lead.textContent = (away ? 'Nothing is late. I moved everything along, starting from today. ' : '') + (near.ids.length ? `${near.goal.title}${near.left > 0 ? `, ${plural(near.left, 'day')} to go` : ''}. ${near.done ? `${near.done} of ${near.all.length} topics explained.` : `${plural(near.all.length, 'topic')} to explain.`}${near.late || near.finish === '9999' ? '' : ` You’d finish ${nice(near.finish)}.`}` : 'Say each one again when it comes back, so it stays that way.');
    card(p); fit(p);
    const r = store.recalls(), order = [...total.filter(id => !p.order.includes(id)), ...p.order]; $('#s-pearls').replaceChildren(...order.map(id => { const st = !p.order.includes(id) ? 2 : r[id] === 1 ? 1 : 0, b = el('button', { type: 'button', className: ['', 'shaky', 'solid'][st] + (id === p.steps[0]?.id ? ' now' : ''), onclick: () => topic(id), title: name(id) }); b.setAttribute('aria-label', `${name(id)}, ${['not yet', 'shaky', 'explained'][st]}${id === p.steps[0]?.id ? ', today' : ''}`); return b; })); $('#s-count').textContent = `${done} of ${total.length} explained`; $('#s-route').hidden = !p.order.length;
    const soon = p.days.filter(d => d.d > now).slice(0, 5), far = p.order.filter(id => p.end[id] > (soon.at(-1)?.d || now)).length; $('#s-soon').hidden = !soon.length; $('#s-ahead').replaceChildren(...soon.map(d => el('li', {}, el('b', { textContent: S.gap(now, d.d) === 1 ? 'Tomorrow' : nice(d.d, { weekday: 'short', day: 'numeric', month: 'short' }) }), el('span', {}, d.items.map((i, k) => (k ? ', then ' : '') + (i.kind === 'again' ? `${name(i.id)} again` : name(i.id) + (i.of > 1 ? ` (${i.part} of ${i.of})` : ''))).join(''))))); $('#s-far').textContent = far ? `Then ${plural(far, 'more topic')}. If you miss a day, this all moves along by itself.` : 'If you miss a day, this all moves along by itself.';
    $('#s-goals').replaceChildren(...p.goals.map(g => { const out = g.goal.skip || [], rm = btn('Remove', () => { if (!rm.dataset.sure) { rm.dataset.sure = 1; rm.textContent = 'Press again to remove'; return; } act(x => { x.goals = x.goals.filter(y => y.id !== g.goal.id); x.first = ''; }, 'Goal removed')(); }, 'link');
      return el('li', {}, el('div', {}, el('b', { textContent: g.goal.title }), el('span', { textContent: [`${g.done} of ${g.all.length} explained`, g.goal.date ? 'by ' + nice(g.goal.date) : 'no date'].join(', ') }), out.length ? el('details', {}, el('summary', { textContent: `${plural(out.length, 'topic')} left out for now` }), el('p', { className: 'sub', textContent: 'Tap one to put it back on your route.' }), el('div', { className: 'chips' }, out.map(id => btn(name(id), act(x => S.putBack(x, store.recalls(), g.goal.id, id), name(id) + ' is back on your route'), '')), btn('Put them all back', act(x => S.leaveOut(x, store.recalls(), g.goal.id, []), 'All back on your route'), 'link'))) : null), el('div', { className: 'row left' }, btn('Change', () => { openForm(s.goals.find(y => y.id === g.goal.id)); top(); }, 'link'), rm)); }));
    const pc = S.pace(s); $('#s-time').textContent = `${s.mins} minutes on ${s.days.length === 7 ? 'every day' : listed(DAYS.filter(d => s.days.includes(d[0])).map(d => d[1]))}.` + (s.pace.length < 3 ? ' Times are rough guesses until you’ve finished three topics.' : pc > 1.1 ? ' You take a little longer than I first guessed, so the dates now use your pace.' : pc < .9 ? ' You’re quicker than I first guessed, so the dates now use your pace.' : ' The dates use your own pace.');
  }
  $('#s-route').onclick = showRoute; $('#s-add').onclick = () => { openForm(); top(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && root.classList.contains('on') && shown === 'view') draw(); }); // the page may have been open overnight

  return { root, draw: () => draw(), start(kind, ids) { openForm(null, { kind, ids }); }, explained: go, plan,
    first: id => { const s = store.study(); s.first = id; s.closed = ''; const p0 = S.schedule(s, store.recalls()); if (p0.state !== 'go') S.more(s); store.setStudy(s); changed(); },
    // What the Focus room suggests first.
    steps() { const p = plan(); return p?.goals.length ? { today: p.steps.map(x => ({ id: x.id, why: x.kind === 'again' ? 'Time to say this one again' : 'Today on your route' })), plan: p.order, planWhy: 'Next on your route' } : {}; },
    // What the map needs: the route in order, today's topic, and the day each one lands on.
    route() { const p = plan(); if (!p || !p.goals.length) return null; const all = [...new Set([...p.goals.flatMap(g => g.all), ...p.order])]; return { all, ends: [...new Set(p.goals.map(g => g.goal.kind).filter(k => byId[k]))], order: p.order, now: p.steps.find(x => x.kind === 'learn')?.id || p.steps[0]?.id || p.order[0] || null, today: p.state === 'go', end: p.end, text: `${all.length - p.order.length} of ${all.length} explained`, when: id => p.end[id] ? when(p.end[id], S.today()) : '' }; } };
}
