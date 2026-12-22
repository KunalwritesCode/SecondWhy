import test from 'node:test'; import assert from 'node:assert/strict';
import { TOPICS, LINKS } from '../src/map-data.js';
import * as S from '../src/study.js';
const NOW = '2026-12-22', goal = (id, x = {}) => ({ id: 'g1', title: id, targets: S.targetsOf(id), date: '', skip: [], base: [], at: 1, ...x }), plan = (g, x = {}) => ({ ...S.blank(), goals: [].concat(g), ...x });
const after = (order, r = {}) => LINKS.every(([a, b]) => !order.includes(a) || !order.includes(b) || order.indexOf(a) < order.indexOf(b));
test('every topic you can study has a size, and the map has no loops', () => {
  for (const t of TOPICS) if (t.g !== 'roles') assert.ok(S.MINUTES[S.SIZE[t.id]], t.id);
  const left = new Set(TOPICS.map(t => t.id)); for (let n = -1; n !== left.size;) { n = left.size; for (const id of [...left]) if (!LINKS.some(l => l[1] === id && left.has(l[0]))) left.delete(id); } assert.equal(left.size, 0);
});
test('your own pace moves the guess after three topics, within limits', () => { const s = S.blank(); s.pace = [{ e: 50, s: 100 }, { e: 50, s: 100 }]; assert.equal(S.pace(s), 1); s.pace.push({ e: 50, s: 100 }); assert.equal(S.pace(s), 2); assert.equal(S.minutes('embed', s, {}), 100); s.pace = Array(5).fill({ e: 50, s: 1 }); assert.equal(S.pace(s), .5); });
test('dates cross months, years and clock changes', () => { assert.equal(S.add('2026-12-31', 1), '2027-01-01'); assert.equal(S.add('2028-02-28', 1), '2028-02-29'); assert.equal(S.add('2027-03-27', 2), '2027-03-29'); });
