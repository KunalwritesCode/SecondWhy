// The study planner's thinking, with no page in it: a goal, the route to it through the map, and what fits each day.
// The days are worked out again from today every time, so nothing is ever overdue. Tested in test/study.test.mjs.
import { TOPICS, LINKS } from './map-data.js';

const byId = Object.fromEntries(TOPICS.map(t => [t.id, t])), into = Object.fromEntries(TOPICS.map(t => [t.id, LINKS.filter(l => l[1] === t.id).map(l => l[0])]));

// Minutes to be able to explain a topic, not to master it. These are guesses until your own pace replaces them.
export const MINUTES = { small: 25, medium: 50, large: 90 };
export const SIZE = {
  linalg: 'medium', prob: 'small', calc: 'small', stats: 'medium', gd: 'small', split: 'small', overfit: 'small', metrics: 'medium', nn: 'medium', backprop: 'large', embed: 'medium',
  tokens: 'small', attention: 'large', transformer: 'large', prompting: 'small', finetune: 'medium', vector: 'medium', rag: 'large', tools: 'medium', agents: 'large', system: 'large', integrate: 'medium', serving: 'large',
  testset: 'medium', errors: 'medium', rubric: 'small', judge: 'medium', agree: 'small', regress: 'small', case: 'medium', roleplay: 'small', tradeoff: 'small', projects: 'large',
};
export const REVIEW = 5, SHORT = 10, WAITS = [3, 7, 21], CHOICES = [15, 30, 45, 60, 90, 120], MOST = 6;

// --- dates as plain 2026-12-22 text
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const utc = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const add = (iso, n) => new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((utc(b) - utc(a)) / 864e5), weekday = iso => new Date(utc(iso)).getUTCDay();

export const blank = () => ({ goals: [], days: [1, 2, 3, 4, 5], mins: 30, first: '', spent: {}, parts: {}, size: {}, pace: [], again: {}, log: {}, closed: '', more: null, seen: null });
// A role is not something you study, so its goal is the topics that lead straight to it.
export const targetsOf = id => byId[id]?.g === 'roles' ? into[id] : byId[id] ? [id] : [];

// --- the route: everything the goal rests on, each topic after the ones it needs
export function reach(goal, recall) { // topic -> how many steps it is from the goal. Stops at what you can already explain.
  const far = new Map(), out = new Set(goal.skip || []), ok = id => recall[id] !== 2 && !out.has(id); let edge = goal.targets.filter(ok), n = 0;
  edge.forEach(id => far.set(id, 0)); while (edge.length) { n++; edge = edge.flatMap(id => into[id]).filter(id => ok(id) && !far.has(id) && far.set(id, n)); } return far;
}
export function routeOf(goal, recall, study = blank()) {
  const far = reach(goal, recall), done = new Set(), out = [], under = id => { const s = new Set(); (function go(x) { if (s.has(x) || done.has(x) || !far.has(x)) return; s.add(x); into[x].forEach(go); })(id); return s; };
  const put = id => { if (done.has(id) || !far.has(id)) return; done.add(id); into[id].forEach(put); out.push(id); };
  let left = goal.targets.filter(id => far.has(id)); const cost = id => [...under(id)].reduce((s, x) => s + minutes(x, study, recall), 0);
  while (left.length) { left.sort((a, b) => cost(a) - cost(b)); put(left.shift()); left = left.filter(id => !done.has(id)); } // the quickest win first
  return out;
}

// --- time
export function pace(study) { const p = study.pace.slice(-8); if (p.length < 3) return 1; const e = p.reduce((s, x) => s + x.e, 0), t = p.reduce((s, x) => s + x.s, 0); return Math.min(2, Math.max(.5, t / e)); }
const guess = (id, recall) => MINUTES[SIZE[id] || 'medium'] * (recall[id] === 1 ? .5 : 1); // shaky means half the work is done
export const minutes = (id, study, recall) => Math.max(SHORT, Math.round((guess(id, recall) * pace(study) - (study.spent[id] || 0)) / 5) * 5);

const byDate = (a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : (a.date || '9999') > (b.date || '9999') ? 1 : a.at - b.at;
export function schedule(study, recall, now = today()) {
  const goals = [...study.goals].sort(byDate), order = [], need = {};
  for (const g of goals) { need[g.id] = routeOf(g, recall, study); need[g.id].forEach(id => { if (!order.includes(id)) order.push(id); }); }
  if (order.includes(study.first)) order.unshift(...order.splice(order.indexOf(study.first), 1));
  const queue = order.map(id => ({ id, left: minutes(id, study, recall) })), end = {}, days = [], used = study.log[now] || 0, most = Math.min(3, Math.max(1, Math.floor((study.mins - SHORT) / REVIEW)));
  let backs = Object.entries(study.again).filter(([id]) => recall[id] === 2).map(([id, a]) => ({ id, due: a.due }));
  const planned = weekday(now), isDay = d => study.days.includes(weekday(d));
  let room = (isDay(now) ? study.mins : 0) + (study.more?.d === now ? study.more.m : 0) - used; if (room < REVIEW || study.closed === now) room = 0;
  for (let i = 0, d = now; i < 1100 && (queue.length || i < 60); i++, d = add(now, i)) {
    let c = i ? (isDay(d) ? study.mins : 0) : room, seen = !i && study.seen?.d === now ? study.seen.n : 0; if (!c) continue; const items = [];
    backs.sort((a, b) => a.due < b.due ? -1 : 1);
    while (backs.length && backs[0].due <= d && seen < most && c >= REVIEW) { const b = backs.shift(); items.push({ kind: 'again', id: b.id, m: REVIEW, guess: b.guess }); c -= REVIEW; seen++; }
    while (queue.length && c > 0) {
      const t = queue[0], m = Math.min(c, t.left); if (m < SHORT && t.left > m) break; // too little to start on
      items.push({ kind: 'learn', id: t.id, m, last: t.left <= m }); t.left -= m; c -= m;
      if (t.left <= 0) { queue.shift(); end[t.id] = d; let w = d; WAITS.forEach(n => { w = add(w, n); backs.push({ id: t.id, due: w, guess: true }); }); }
    }
    if (items.length) days.push({ d, items });
  }
  const count = {}, n = {}; days.forEach(x => x.items.forEach(s => { if (s.kind === 'learn') count[s.id] = (count[s.id] || 0) + 1; }));
  days.forEach(x => x.items.forEach(s => { if (s.kind === 'learn') { n[s.id] = (n[s.id] || 0) + 1; const before = study.parts[s.id] || 0; s.part = before + n[s.id]; s.of = before + count[s.id]; } }));
  const steps = days[0]?.d === now ? days[0].items : [];
  return { order, end, steps, days, room, state: !study.goals.length ? 'none' : steps.length ? 'go' : !order.length ? 'all' : used || study.closed === now ? 'done' : 'rest', planned,
    goals: goals.map(g => { const ids = need[g.id], all = [...new Set([...(g.base || []), ...ids])].filter(id => !(g.skip || []).includes(id)), finish = ids.reduce((m, id) => !end[id] ? '9999' : end[id] > m ? end[id] : m, ids.length ? '' : now); return { goal: g, ids, all, done: all.length - ids.length, finish, left: g.date ? gap(now, g.date) : null, late: !!(ids.length && g.date && finish >= g.date) }; }) };
}

// --- when it doesn't fit: honest ways out, each one checked by planning it again.
// Topics go in this order: the furthest from the goal first, and the ones interviews for that role ask about last.
const same = x => JSON.parse(JSON.stringify(x));
export function ways(study, recall, goalId, now = today()) {
  const fits = s => !schedule(s, recall, now).goals.find(g => g.goal.id === goalId).late, g = study.goals.find(x => x.id === goalId), plan = schedule(study, recall, now).goals.find(x => x.goal.id === goalId), out = {};
  out.mins = CHOICES.find(m => m > study.mins && fits({ ...study, mins: m })) || null;
  const far = reach(g, recall), core = id => (g.core || []).includes(id) ? 1 : 0, can = [...far].filter(([, n]) => n > 0).sort((a, b) => core(a[0]) - core(b[0]) || b[1] - a[1] || minutes(b[0], study, recall) - minutes(a[0], study, recall)).map(x => x[0]), t = same(study), me = t.goals.find(x => x.id === goalId), drop = [];
  me.skip = me.skip || []; out.drop = null; for (const id of can) { me.skip.push(id); drop.push(id); if (fits(t)) { out.drop = drop; break; } }
  if (out.drop) for (const id of [...drop].reverse()) { me.skip = [...(g.skip || []), ...out.drop.filter(x => x !== id)]; if (fits(t)) out.drop = out.drop.filter(x => x !== id); } // put back any that fit after all
  out.gone = null; if (out.drop) { const left = reach({ ...g, skip: [...(g.skip || []), ...out.drop] }, recall); out.gone = plan.ids.filter(id => !left.has(id)); } // leaving one out also removes what only led to it
  out.date = plan.finish < '9999' ? add(plan.finish, 1) : null; return out;
}
// Leave topics out, or put them all back with an empty list. Progress is counted again from what you have already explained.
export function leaveOut(study, recall, goalId, ids) { const g = study.goals.find(x => x.id === goalId); g.skip = ids.length ? [...new Set([...(g.skip || []), ...ids])] : []; return settle(g, recall); }
export function putBack(study, recall, goalId, id) { const g = study.goals.find(x => x.id === goalId); g.skip = g.skip.filter(x => x !== id); return settle(g, recall); }
export function settle(g, recall) { g.base = [...new Set([...(g.base || []).filter(id => recall[id] === 2), ...routeOf(g, recall)])]; return g; }

// --- what you did
const forgetTime = (s, id) => { for (const k of ['spent', 'parts', 'size']) delete s[k][id]; };
const log = (s, now, m) => { s.log[now] = (s.log[now] || 0) + m; const k = Object.keys(s.log).sort(); while (k.length > 120) delete s.log[k.shift()]; };
export function sat(study, recall, id, m, now = today(), close) { // time spent, not explained yet
  log(study, now, m); study.size[id] ??= guess(id, recall); // the guess it started with, so turning shaky halfway doesn't look like being slow
  study.spent[id] = (study.spent[id] || 0) + m; study.parts[id] = (study.parts[id] || 0) + 1; if (close) study.closed = now;
}
export function more(study, now = today()) { study.closed = ''; study.more = { d: now, m: (study.more?.d === now ? study.more.m : 0) + study.mins }; const base = (study.days.includes(weekday(now)) ? study.mins : 0) + study.more.m - (study.log[now] || 0); if (base < study.mins) study.more.m += study.mins - base; }
// You explained it. Call this before the map's colour changes, because the guess depends on it.
export function explained(study, recall, id, verdict, now = today()) {
  const again = study.again[id];
  if (recall[id] === 2 && again) { // a topic that came back
    log(study, now, REVIEW); study.seen = { d: now, n: (study.seen?.d === now ? study.seen.n : 0) + 1 };
    if (verdict !== 'solid') { delete study.again[id]; return ''; } const wins = again.wins + 1; if (wins > WAITS.length) { delete study.again[id]; return ''; }
    study.again[id] = { wins, due: add(now, WAITS[wins - 1]) }; return study.again[id].due;
  }
  const plan = schedule(study, recall, now), m = Math.min(minutes(id, study, recall), plan.room || study.mins); sat(study, recall, id, m, now);
  if (verdict !== 'solid') return '';
  study.pace.push({ e: study.size[id], s: study.spent[id] }); study.pace = study.pace.slice(-20); forgetTime(study, id); if (study.first === id) study.first = '';
  study.again[id] = { wins: 1, due: add(now, WAITS[0]) }; return study.again[id].due;
}
// A finished Focus session: real minutes, and your own mark. e is a Focus log entry, due is when it comes back.
export function timed(study, recall, e, due) {
  const id = e.t, back = recall[id] === 2 && study.again[id]; if (!back && !schedule(study, recall, e.d).order.includes(id)) { if (e.r === 2) study.again[id] = { ...due }; return; } // not on your route, so today's plan stays as it is
  log(study, e.d, e.m); if (back) study.seen = { d: e.d, n: (study.seen?.d === e.d ? study.seen.n : 0) + 1 }; else { study.size[id] ??= guess(id, recall); study.spent[id] = (study.spent[id] || 0) + e.m; study.parts[id] = (study.parts[id] || 0) + 1; }
  if (e.r === 2) { if (!back) { study.pace.push({ e: study.size[id], s: study.spent[id] }); study.pace = study.pace.slice(-20); forgetTime(study, id); if (study.first === id) study.first = ''; } if (due.wins > WAITS.length) delete study.again[id]; else study.again[id] = { ...due }; }
  else { delete study.again[id]; if (!back && e.p <= SHORT) study.closed = e.d; } // ten minutes counts as a day
}
// The map's own buttons change what you can explain too.
export function recalled(study, id, v, now = today()) { if (v < 2) delete study.again[id]; else if (!study.again[id]) { study.again[id] = { wins: 1, due: add(now, WAITS[0]) }; forgetTime(study, id); if (study.first === id) study.first = ''; } }
// Why this topic comes now: the next thing on the route that needs it.
export function because(id, order) { const l = LINKS.filter(l => l[0] === id && order.includes(l[1])).sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]))[0]; return l ? { to: byId[l[1]].name, why: l[2] } : null; }
