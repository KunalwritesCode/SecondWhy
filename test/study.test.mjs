import test from 'node:test'; import assert from 'node:assert/strict';
import { TOPICS, LINKS } from '../src/map-data.js';
import * as S from '../src/study.js';
const NOW = '2026-12-22', goal = (id, x = {}) => ({ id: 'g1', title: id, targets: S.targetsOf(id), date: '', skip: [], base: [], at: 1, ...x }), plan = (g, x = {}) => ({ ...S.blank(), goals: [].concat(g), ...x });
const after = (order, r = {}) => LINKS.every(([a, b]) => !order.includes(a) || !order.includes(b) || order.indexOf(a) < order.indexOf(b));

test('every topic you can study has a size, and the map has no loops', () => {
  for (const t of TOPICS) if (t.g !== 'roles') assert.ok(S.MINUTES[S.SIZE[t.id]], t.id);
  const left = new Set(TOPICS.map(t => t.id)); for (let n = -1; n !== left.size;) { n = left.size; for (const id of [...left]) if (!LINKS.some(l => l[1] === id && left.has(l[0]))) left.delete(id); } assert.equal(left.size, 0);
});
test('the route puts every topic after the ones it needs, for every possible goal', () => { for (const t of TOPICS) { const r = S.routeOf(goal(t.id), {}); assert.ok(after(r), t.id); assert.equal(new Set(r).size, r.length); assert.ok(!r.some(id => id.startsWith('r-'))); if (t.g !== 'roles') assert.equal(r.at(-1), t.id); } });
test('what you can explain is skipped, along with what only leads to it', () => {
  const r = S.routeOf(goal('rag'), { vector: 2 }); assert.ok(!r.includes('vector') && !r.includes('metrics') && !r.includes('embed')); assert.ok(r.includes('tokens') && r.includes('prompting')); assert.deepEqual(S.routeOf(goal('rag'), { rag: 2 }), []);
});
test('no day holds more than you said, and only your days are used', () => {
  for (const mins of S.CHOICES) for (const days of [[1, 2, 3, 4, 5], [6], [0, 3]]) { const p = S.schedule(plan(goal('r-fde'), { mins, days }), {}, NOW); assert.equal(Object.keys(p.end).length, p.order.length, `${mins} ${days}`); for (const x of p.days) { assert.ok(x.items.reduce((s, i) => s + i.m, 0) <= mins); assert.ok(days.includes(new Date(x.d + 'T00:00Z').getUTCDay())); } }
});
test('all the minutes a topic needs are planned', () => { const s = plan(goal('rag')), p = S.schedule(s, {}, NOW); for (const id of p.order) assert.equal(p.days.flatMap(d => d.items).filter(i => i.kind === 'learn' && i.id === id).reduce((a, i) => a + i.m, 0), S.minutes(id, s, {})); });
test('miss two weeks and nothing is late: the same work starts again from today', () => {
  const s = plan(goal('rag')), a = S.schedule(s, {}, NOW), b = S.schedule(s, {}, '2027-01-05'); assert.equal(b.days[0].d, '2027-01-05'); assert.deepEqual(b.order, a.order); assert.equal(b.steps[0].id, a.steps[0].id);
});
test('a full day: sit, sit, explain, then it comes back after 3, 10 and 31 days', () => {
  const s = plan(goal('embed')), r = {}; let d = NOW; const first = S.schedule(s, r, d).steps[0]; assert.equal(first.part, 1); assert.equal(first.id, 'linalg'); assert.equal(first.of, 2);
  S.sat(s, {}, 'linalg', 30, d); assert.equal(S.schedule(s, r, d).state, 'done'); d = '2026-12-23'; const two = S.schedule(s, r, d).steps[0]; assert.deepEqual([two.id, two.part, two.of, two.last], ['linalg', 2, 2, true]);
  assert.equal(S.explained(s, r, 'linalg', 'solid', d), '2026-12-26'); r.linalg = 2; assert.equal(s.pace[0].s, 50);
  const back = S.schedule(s, r, '2026-12-28').steps[0]; assert.deepEqual([back.kind, back.id], ['again', 'linalg']); // 26 is a Saturday
  assert.equal(S.explained(s, r, 'linalg', 'solid', '2026-12-28'), '2027-01-04'); assert.equal(S.explained(s, r, 'linalg', 'solid', '2027-01-04'), '2027-01-25'); assert.equal(S.explained(s, r, 'linalg', 'solid', '2027-01-25'), ''); assert.ok(!s.again.linalg);
});
test('a topic that slips comes back onto the route as half the work', () => { const s = plan(goal('embed')), r = { linalg: 2 }; s.again.linalg = { wins: 2, due: NOW }; S.explained(s, r, 'linalg', 'shaky', NOW); r.linalg = 1; const p = S.schedule(s, r, NOW); assert.ok(p.order.includes('linalg')); assert.equal(S.minutes('linalg', s, r), 25); });
test('not explained yet leaves at least ten more minutes', () => { const s = plan(goal('prob')); S.explained(s, {}, 'prob', 'not', NOW); assert.equal(S.schedule(s, {}, NOW).order[0], 'prob'); assert.equal(S.minutes('prob', s, {}), 10); });
test('the ten-minute day counts and ends the day', () => { const s = plan(goal('rag')), id = S.schedule(s, {}, NOW).steps[0].id; S.sat(s, {}, id, S.SHORT, NOW, true); const p = S.schedule(s, {}, NOW); assert.equal(p.state, 'done'); assert.equal(p.steps.length, 0); S.more(s, NOW); assert.equal(S.schedule(s, {}, NOW).state, 'go'); });
test('a rest day says so, and you can still study', () => { const s = plan(goal('rag'), { days: [1] }); assert.equal(S.schedule(s, {}, NOW).state, 'rest'); S.more(s, NOW); const p = S.schedule(s, {}, NOW); assert.equal(p.state, 'go'); assert.equal(p.room, 30); });
test('keep going gives a full session, however many times you press it', () => { const s = plan(goal('rag')); for (let i = 0; i < 4; i++) { const p = S.schedule(s, {}, NOW); assert.equal(p.state, 'go'); assert.equal(p.room, 30); S.sat(s, {}, p.steps[0].id, 30, NOW); assert.equal(S.schedule(s, {}, NOW).state, 'done'); S.more(s, NOW); } });
test('your own pace moves the guess after three topics, within limits', () => { const s = S.blank(); s.pace = [{ e: 50, s: 100 }, { e: 50, s: 100 }]; assert.equal(S.pace(s), 1); s.pace.push({ e: 50, s: 100 }); assert.equal(S.pace(s), 2); assert.equal(S.minutes('embed', s, {}), 100); s.pace = Array(5).fill({ e: 50, s: 1 }); assert.equal(S.pace(s), .5); });
test('when it does not fit, every way out really does fit', () => {
  for (const id of ['r-fde', 'r-aiml', 'r-evals', 'rag', 'system']) for (const date of ['2027-01-05', '2027-01-20', '2027-02-20']) { const s = plan(goal(id, { date })), g = S.schedule(s, {}, NOW).goals[0]; if (!g.late) continue; const w = S.ways(s, {}, 'g1', NOW), ok = x => !S.schedule(x, {}, NOW).goals[0].late;
    if (w.mins) assert.ok(ok({ ...s, mins: w.mins }), 'mins'); if (w.drop) { assert.ok(ok(plan(goal(id, { date, skip: w.drop }))), 'drop'); assert.ok(!w.drop.some(x => S.targetsOf(id).includes(x)), 'never drops the goal itself'); } assert.ok(ok(plan(goal(id, { date: w.date }))), 'date');
    console.log(`   ${id} by ${date}: finishes ${g.finish}, ${g.ids.length} topics. More time: ${w.mins}. Leave out: ${w.gone?.length ?? 'not enough'}. Date: ${w.date}`); }
});
test('trimming an FDE plan keeps the topics FDE interviews ask about', () => { const core = ['case', 'roleplay', 'system', 'rag', 'integrate', 'tradeoff'], w = S.ways(plan(goal('r-fde', { date: '2027-01-20', core })), {}, 'g1', NOW); assert.ok(w.drop); assert.deepEqual(w.gone.filter(id => core.includes(id)), []); console.log('   left out:', w.gone.join(' ')); });
test('two goals share topics, and the nearer date goes first', () => { const s = plan([goal('r-evals', { id: 'a', at: 1 }), goal('rag', { id: 'b', at: 2, date: '2027-02-01' })]), p = S.schedule(s, {}, NOW); assert.equal(p.goals[0].goal.id, 'b'); assert.equal(new Set(p.order).size, p.order.length); assert.ok(p.end.rag <= p.goals[1].finish); assert.ok(after(p.order)); });
test('progress counts from where you started', () => { const g = goal('rag'); g.base = S.routeOf(g, {}); const p = S.schedule(plan(g), { linalg: 2, prompting: 2 }, NOW).goals[0]; assert.equal(p.all.length, g.base.length); assert.equal(p.done, 2); });
test('pick another topic for today and it comes first', () => { const p = S.schedule(plan(goal('rag'), { first: 'prompting' }), {}, NOW); assert.equal(p.steps[0].id, 'prompting'); });
test('dates cross months, years and clock changes', () => { assert.equal(S.add('2026-12-31', 1), '2027-01-01'); assert.equal(S.add('2028-02-28', 1), '2028-02-29'); assert.equal(S.add('2027-03-27', 2), '2027-03-29'); });
test('leaving topics out never counts them as explained', () => { const s = plan(goal('r-fde', { date: '2027-01-20' })), g = S.settle(s.goals[0], {}), w = S.ways(s, {}, 'g1', NOW), before = g.base.length; S.leaveOut(s, {}, 'g1', w.drop); const p = S.schedule(s, {}, NOW).goals[0]; assert.equal(p.done, 0); assert.equal(p.all.length, before - w.gone.length); assert.ok(!p.late); S.leaveOut(s, {}, 'g1', []); assert.equal(S.schedule(s, {}, NOW).goals[0].all.length, before); });
test('one left-out topic can come back without dragging the others along', () => { const s = plan(goal('r-fde', { date: '2027-01-20' })); S.settle(s.goals[0], {}); const w = S.ways(s, {}, 'g1', NOW), kept = S.leaveOut(s, {}, 'g1', w.gone).base.length; S.putBack(s, {}, 'g1', 'errors'); assert.equal(S.schedule(s, {}, NOW).goals[0].all.length, kept + (w.gone.includes('errors') ? 1 : 0)); });
// --- with the Focus room
import * as F from '../src/focus-core.js';
const ses = (t, m, r, d, p = m) => ({ id: t + d + m, d, t, m, p, r, at: Date.parse(d + 'T12:00Z') });
test('a Focus session uses the minutes you really spent', () => { const s = plan(goal('embed')), r = {}; S.timed(s, r, ses('linalg', 34, 1, NOW), { wins: 0, due: '2026-12-23' }); assert.equal(s.spent.linalg, 34); assert.equal(S.schedule(s, r, NOW).state, 'done'); r.linalg = 1; S.timed(s, r, ses('linalg', 12, 2, '2026-12-23'), { wins: 1, due: '2026-12-26' }); assert.deepEqual(s.pace[0], { e: 50, s: 46 }); assert.deepEqual(s.again.linalg, { wins: 1, due: '2026-12-26' }); });
test('ten minutes in the Focus room counts as the day', () => { const s = plan(goal('embed')); S.timed(s, {}, ses('linalg', 10, 0, NOW, 10), { wins: 0, due: '2026-12-23' }); assert.equal(S.schedule(s, {}, NOW).state, 'done'); });
test('focusing on something off your route leaves the plan alone', () => { const s = plan(goal('embed')); S.timed(s, {}, ses('roleplay', 25, 1, NOW), { wins: 0, due: '2026-12-23' }); assert.equal(S.schedule(s, {}, NOW).state, 'go'); assert.deepEqual(s.log, {}); });
test('a review in the Focus room moves the next one out', () => { const s = plan(goal('rag')), r = { linalg: 2 }; s.again.linalg = { wins: 1, due: NOW }; S.timed(s, r, ses('linalg', 8, 2, NOW), F.nextDue({ wins: 1 }, 2, Date.parse(NOW + 'T12:00Z'))); assert.equal(s.again.linalg.wins, 2); assert.equal(s.pace.length, 0); });
test('the Focus room opens on today’s step', () => { const s = plan(goal('rag')), p = S.schedule(s, {}, NOW), q = F.queue({ topics: TOPICS, recall: () => 0, due: { judge: { wins: 1, due: '2026-12-01' } }, today: p.steps.map(x => ({ id: x.id, why: 'Today on your route' })), plan: p.order, planWhy: 'Next on your route' }); assert.equal(q[0].id, p.steps[0].id); assert.equal(q[1].id, 'judge'); assert.equal(q[2].reason, 'Next on your route'); });
