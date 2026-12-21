// Progress, kept only in this browser. Works without storage too, it just forgets.
const KEY = 'second-why-1', blank = () => ({ done: {}, recall: {} });
let data = blank();
try { data = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { } };
export const isDone = (role, id) => !!data.done[role + ':' + id];
export const setDone = (role, id) => { data.done[role + ':' + id] = 1; save(); };
export const clearRole = role => { for (const k in data.done) if (k.startsWith(role + ':')) delete data.done[k]; save(); };
export const recall = id => data.recall[id] || 0; // 0 not yet, 1 shaky, 2 can explain it
export const setRecall = (id, v) => { data.recall[id] = v; save(); };
