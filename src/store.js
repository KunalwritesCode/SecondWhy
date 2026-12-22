// What you have done and what you added. It is saved in this browser and, on claude.ai,
// in a private space that only your account can read, so it follows you to your phone.
import { recalled, timed } from './study.js';
import { mergeLog, nextDue } from './focus-core.js';
const KEY = 'second-why-1', blank = () => ({ at: 0, done: {}, recall: {}, docs: null, plan: null, focus: null, study: null });
let data = blank(), ref = null, timer = 0, writing = false, again = false;
try { data = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { } };
const copy = x => JSON.parse(JSON.stringify(x));
async function push() { // one write at a time
  if (!ref) return; if (writing) { again = true; return; } writing = true;
  try { await ref.set(copy(data)); } catch (e) { console.warn('not saved to your account', e?.code || e); } writing = false; if (again) { again = false; push(); }
}
const save = () => { data.at = Date.now(); local(); clearTimeout(timer); timer = setTimeout(push, 900); };

export async function connect(onNewer) { // pick up newer progress from another device
  try {
    const use = window.claude?.use; if (!use) return; const [db, user] = await Promise.all([use('db'), use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/save'), snap = await doc.get(); ref = doc;
    const there = snap.exists ? snap.data() : null; if (there && (there.at || 0) > data.at) { data = { ...blank(), ...copy(there) }; local(); onNewer?.(); } else if (data.at && !snap.metadata?.fromCache) push();
  } catch (e) { console.warn('working from this browser only', e?.code || e); }
}
export const isDone = (role, id) => !!data.done[role + ':' + id];
export const setDone = (role, id) => { data.done[role + ':' + id] = 1; save(); };
export const clearRole = role => { for (const k in data.done) if (k.startsWith(role + ':')) delete data.done[k]; save(); };
export const recall = id => data.recall[id] || 0; // 0 not yet, 1 shaky, 2 can explain it
export const recalls = () => data.recall;
export const setRecall = (id, v, quiet) => { data.recall[id] = v; if (data.study && !quiet) { recalled(data.study, id, v); comesBack(id); } save(); }; // quiet: you said so while setting a goal, so it won't come back for review
export const study = () => data.study, setStudy = s => { data.study = s; const f = focus(); for (const id in s.again) f.due = { ...f.due, [id]: { ...s.again[id] } }; save(); };
// The study plan and the Focus room share one answer to "when is this due again".
export const comesBack = id => { const a = data.study?.again[id], f = focus(); f.due = { ...f.due, [id]: a ? { ...a } : nextDue(f.due[id], data.recall[id]) }; save(); };
export const solidDue = () => Object.fromEntries(Object.entries(focus().due).filter(([id, d]) => data.recall[id] === 2 && d.wins > 0).map(([id, d]) => [id, { ...d }]));
// The Focus room: your sessions, when each topic is due again, your settings and your place in a book.
const FOCUS = { log: [], due: {}, place: null, min: 25, vibe: 'rain', vol: .6, slot: { at: 0, s: null } };
export const focus = () => data.focus = { ...FOCUS, ...data.focus };
export const setFocus = more => { Object.assign(focus(), more); save(); };
export function addSessions(list) { // new ones only, oldest first, so the latest answer wins
  const f = focus(), known = new Set(f.log.map(e => e.id)), fresh = list.filter(e => !known.has(e.id)).sort((a, b) => a.at - b.at); if (!fresh.length) return 0;
  const due = { ...f.due }; for (const e of fresh) { due[e.t] = nextDue(due[e.t], e.r, e.at); if (data.study) timed(data.study, data.recall, e, due[e.t]); data.recall[e.t] = e.r; } setFocus({ log: mergeLog(f.log, fresh), due }); return fresh.length;
}
export const docs = () => data.docs, plan = () => data.plan;
export const setPlan = (docs, plan) => { data.docs = docs; data.plan = plan; save(); };
export const touch = () => save(); // after changing the plan in place
export const forget = () => { data.docs = data.plan = null; for (const k in data.done) if (k.startsWith('mine')) delete data.done[k]; draft.clear(); save(); clearTimeout(timer); push(); };
// Half-typed text, so a refresh never eats it. This browser only.
export const draft = {
  get(k) { try { return localStorage.getItem(KEY + ':' + k) || ''; } catch { return ''; } },
  set(k, v) { try { v ? localStorage.setItem(KEY + ':' + k, v) : localStorage.removeItem(KEY + ':' + k); } catch { } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith(KEY + ':')).forEach(k => localStorage.removeItem(k)); } catch { } },
};
