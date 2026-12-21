// node evals/run.mjs   Scores the topic search on both sets.
import { tune, hidden } from './queries.mjs';
import { Index, topicDocs } from '../src/search.js';
const score = (ix, set) => { let h1 = 0, h3 = 0, rr = 0; const miss = []; for (const [q, want] of set) { const got = ix.search(q, 10).map(r => r.id), at = got.findIndex(id => want.includes(id)); if (at === 0) h1++; if (at >= 0 && at < 3) h3++; else miss.push([q, got.slice(0, 3)]); if (at >= 0) rr += 1 / (at + 1); } const n = set.length, p = x => (100 * x / n).toFixed(0).padStart(3) + '%'; return { line: `first ${p(h1)}   top three ${p(h3)}   MRR ${(rr / n).toFixed(2)}`, miss }; };
const names = { names: 'topic names only  ', text: 'plus descriptions ', full: 'plus job-post words' };
for (const [label, set] of [['tune', tune], ['hidden', hidden]]) { console.log(`\n${label} (${set.length} lines)`); for (const m of ['names', 'text', 'full']) { const r = score(new Index(topicDocs(m)), set); console.log(`  ${names[m]}  ${r.line}`); if (m === 'full' && label === 'tune' && process.argv.includes('-v')) r.miss.forEach(x => console.log('     miss', x)); } }
