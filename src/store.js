// What you have done and what you added. It is saved in this browser and, on claude.ai,
// in a private space that only your account can read, so it follows you to your phone.
const KEY = 'second-why-1', blank = () => ({ at: 0, done: {}, recall: {}, docs: null, plan: null });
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
export const setRecall = (id, v) => { data.recall[id] = v; save(); };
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
