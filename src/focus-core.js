// The focus session, as plain data and pure functions. Time is always worked out from the clock,
// never counted, so a sleeping laptop or a throttled tab can't make it drift.
export const LENGTHS = [10, 25, 50];
export const VIBES = [{ id: 'rain', name: 'Rain' }, { id: 'forest', name: 'Forest' }, { id: 'train', name: 'Night train' }, { id: 'lofi', name: 'Lo-fi' }, { id: 'quiet', name: 'Silence' }];
export const RECALL = ['Not yet', 'Shaky', 'I can explain it'];
export const MIN = 60000, AWAY = 60; // minutes past the end before we assume you walked off

const pad = n => String(n).padStart(2, '0');
export const dayKey = (t = Date.now(), plus = 0) => { const d = new Date(t); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const uid = now => now.toString(36) + Math.random().toString(36).slice(2, 7);
const step = (s, now, more) => ({ ...s, ...more, at: Math.max(now, (s.at || 0) + 1) }); // `at` only moves forward, so the newest copy wins

// --- one session
export const begin = ({ topic, min = 25, vibe = 'rain', vol = .6 }, now = Date.now()) => ({ id: uid(now), phase: 'focus', topic: { id: topic.id, name: topic.name, q: topic.q, why: topic.why }, min, vibe, vol, start: now, paused: 0, gap: 0, parked: [], done: 0, away: false, brk: null, at: now });
export const elapsed = (s, now = Date.now()) => s.phase === 'focus' ? Math.max(0, (s.paused || now) - s.start - s.gap) : s.done;
export const left = (s, now) => s.min * MIN - elapsed(s, now); // below zero once you're past the end
export const progress = (s, now) => Math.min(1, elapsed(s, now) / (s.min * MIN));
export const over = (s, now) => s.phase === 'focus' && left(s, now) <= 0;
export const endsAt = s => s.start + s.gap + s.min * MIN;
export const pause = (s, now = Date.now()) => s.phase !== 'focus' || s.paused ? s : step(s, now, { paused: now });
export const resume = (s, now = Date.now()) => !s.paused ? s : step(s, now, { paused: 0, gap: s.gap + now - s.paused });
export const park = (s, text, now = Date.now()) => { const t = String(text).trim().slice(0, 200); return t && s.parked.length < 30 ? step(s, now, { parked: [...s.parked, t] }) : s; };
export const setVibe = (s, vibe, vol = s.vol, now = Date.now()) => step(s, now, { vibe, vol });
// If you never came back, only the time you planned is counted.
export const wrapUp = (s, now = Date.now()) => { if (s.phase !== 'focus') return s; const e = elapsed(s, now), away = e > (s.min + AWAY) * MIN; return step(s, now, { phase: 'close', done: away ? s.min * MIN : e, paused: 0, away }); };
export const breakFor = s => s.done >= 40 * MIN ? 10 : 5;
export const takeBreak = (s, now = Date.now()) => step(s, now, { phase: 'break', brk: { start: now, min: breakFor(s) } });
export const breakLeft = (s, now = Date.now()) => s.brk ? s.brk.start + s.brk.min * MIN - now : 0;

// --- what is kept afterwards
export const entry = (s, { recall, focus = 0, text = '' }, now = Date.now()) => ({ id: s.id, d: dayKey(now), h: new Date(s.start).getHours(), t: s.topic.id, m: Math.max(1, Math.round(s.done / MIN)), p: s.min, f: focus, r: recall, v: s.vibe, x: String(text).trim().slice(0, 400), at: now });
// Solid topics come back after 3, 7 and 21 days. Anything else comes back tomorrow.
export function nextDue(prev, recall, now = Date.now()) { const wins = recall === 2 ? (prev?.wins || 0) + 1 : 0; return { wins, due: dayKey(now, wins ? [3, 7, 21][Math.min(2, wins - 1)] : 1) }; }
export const mergeLog = (a, b) => { const by = new Map(); for (const e of [...a, ...b]) by.set(e.id, e); return [...by.values()].sort((x, y) => x.at - y.at).slice(-300); };

// --- one topic to start with. Today's step in your study plan first, if you have one. Then reviews, then your interview plan, then shaky ones, then the map in order.
export function queue({ topics, recall, due = {}, plan = [], today = [], planWhy = 'From your interview plan' }, now = Date.now()) {
  const day = dayKey(now), out = [], seen = new Set(), add = (id, why) => { const t = topics.find(x => x.id === id); if (t && t.g !== 'roles' && !seen.has(id)) { seen.add(id); out.push({ ...t, reason: why }); } }, waits = id => due[id] && due[id].due > day;
  today.forEach(t => add(t.id, t.why));
  Object.entries(due).filter(([, v]) => v.due <= day).sort((a, b) => a[1].due < b[1].due ? -1 : 1).forEach(([id]) => add(id, 'Time to say this one again'));
  plan.filter(id => recall(id) < 2 && !waits(id)).forEach(id => add(id, planWhy));
  topics.filter(t => recall(t.id) === 1 && !waits(t.id)).forEach(t => add(t.id, 'Shaky last time'));
  topics.filter(t => !recall(t.id) && !waits(t.id)).forEach(t => add(t.id, 'Next on your map'));
  topics.forEach(t => add(t.id, 'You know this one. Keep it warm'));
  return out;
}

// --- your week
export function week(log, now = Date.now()) {
  const days = Array.from({ length: 7 }, (_, i) => { const t = new Date(now); t.setDate(t.getDate() - 6 + i); const k = dayKey(t.getTime()), e = log.filter(x => x.d === k); return { k, name: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getDay()], m: e.reduce((n, x) => n + x.m, 0), n: e.length }; }), first = days[0].k, mine = log.filter(e => e.d >= first && e.d <= days[6].k);
  return { days, min: mine.reduce((n, e) => n + e.m, 0), n: mine.length, solid: new Set(mine.filter(e => e.r === 2).map(e => e.t)).size };
}
export const hours = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const part = h => h >= 5 && h < 12 ? 'in the morning' : h >= 12 && h < 17 ? 'in the afternoon' : h >= 17 && h < 22 ? 'in the evening' : 'late at night';
const size = m => m <= 15 ? 'in short sessions' : m <= 35 ? 'in 25-minute sessions' : 'in long sessions';
// One pattern, and only when the numbers support it: at least three rated sessions on each side.
export function pattern(log) {
  const rated = log.filter(e => e.f), V = Object.fromEntries(VIBES.map(v => [v.id, v.id === 'quiet' ? 'in silence' : 'with ' + v.name.toLowerCase()])); if (rated.length < 6) return { need: 6 - rated.length };
  let best = null; for (const by of [e => part(e.h), e => size(e.m), e => V[e.v]]) { const g = {}; for (const e of rated) (g[by(e)] ||= []).push(e.f); const a = Object.entries(g).filter(([, v]) => v.length >= 3).map(([k, v]) => [k, v.reduce((x, y) => x + y) / v.length]).sort((x, y) => y[1] - x[1]); if (a.length > 1) { const gap = a[0][1] - a.at(-1)[1]; if (gap >= .7 && (!best || gap > best.gap)) best = { gap, hi: a[0], lo: a.at(-1) }; } }
  return best ? { say: `You focus better ${best.hi[0]} (${best.hi[1].toFixed(1)} out of 5) than ${best.lo[0]} (${best.lo[1].toFixed(1)}).` } : { say: 'No clear pattern yet. Your focus is steady across times, lengths and sounds.' };
}
