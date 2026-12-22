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
