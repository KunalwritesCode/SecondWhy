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
