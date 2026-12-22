// Interaction: hold to close the gap, pick a tile, answer it, crack it, mend it.
import { gsap } from '../vendor/libs.js';
import { Stage } from './stage.js';
import { ROLES, TITLES, QUESTIONS } from './content.js';
import * as store from './store.js';
import { MapUi } from './mapui.js';
import { buildLibrary } from './library.js';
import { buildYours } from './yours.js';
import { buildRoom } from './room.js';
import { buildStudy } from './studyui.js';
import { buildStart } from './start.js';
import { buildFocus } from './focusroom.js';
import { asRole } from './plan.js';
import * as sfx from './sound.js';

const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = { load: $('#load'), hold: $('#hold'), ring: $('#hold circle'), hint: $('#hint'), sound: $('#sound'), hits: $('#hits'), bar: $('#bar'), pips: $('#pips'), count: $('#count'), ask: $('#ask'), crack: $('#crack'), roles: $('#roles'), next: $('#next'), nav: $('#nav'), see: $('#see'), back: $('#back'), card: $('#card'), end: $('#end'), again: $('#again'), live: $('#live') };
const show = (e, v) => { e.classList.toggle('on', v); e.inert = !v; };
const say = t => { el.live.textContent = t; };
const T = s => calm ? Math.min(s, .25) : s;
let S, P, state = 'load', holding = false, cur = null, breaking = null, hovered = null, drag = null, vel = 0, slow = 0, frames = 0, asked = 0, slot = 'A', early = null, role = ROLES[0], met = false, ui = null, lib = null, yours = null, room = null, desk = null, study = null, start = null, session = null, voice = null, sheet = null, far = 0, before = 'practice', frozen = false;

function plain() { // no WebGL, or the 3D failed to load: the questions still work
  document.body.classList.add('plain'); el.load.remove(); state = 'plain';
}

async function boot() {
  buildUi();
  try {
    await Promise.all(['40px "Instrument Serif"', '40px "Pinyon Script"', '600 40px "Instrument Sans"'].map(f => document.fonts.load(f, 'A')));
    S = new Stage($('#stage')); P = S.P;
    await S.load('assets/hand.txt', p => el.load.style.setProperty('--p', p));
  } catch (e) { console.error(e); return plain(); }
  S.update(0); S.render(); addEventListener('resize', () => S.resize());
  if (window.SW_DEBUG) { gsap.ticker.remove(gsap.updateRoot); let t = 0; window.SW = { S, P, get state() { return state; }, step(sec) { for (let k = 0; k < sec * 30; k++) { t += 1 / 30; gsap.updateRoot(t); tick(1 / 30); } S.render(); } }; window.ready = 1; }
  else { let last = performance.now(); requestAnimationFrame(function f(n) { if (frozen) { last = n; return requestAnimationFrame(f); } const slowly = state === 'desk' && desk.still; if (slowly && n - last < 60) return requestAnimationFrame(f); const dt = Math.min(.07, (n - last) / 1000), raw = n - last; last = n; tick(dt); S.render(); if (!slowly) quality(raw); requestAnimationFrame(f); }); }
  study = buildStudy({ say, topic: id => toMap(id), explain: s => toRoom([s.questions[0].id], s), focus: (id, min) => toDesk(id, min), showRoute: () => toMap(null, 'route'), changed: () => { if (S.mode === 'map') ui.refresh(); } });
  ui = new MapUi({ S, calm, say, sfx, study, onPractice: practice, onStudy: id => { if (id) study.start(/^r-/.test(id) ? id : 'own', [id]); toStudy(!!id); } });
  start = buildStart({ study, go: to => goTo({ practice, study: () => toStudy(), yours: toYours }[to]) });
  addEventListener('resize', () => ui.resize()); addEventListener('hashchange', route);
  yours = buildYours({ say, topic: id => toMap(id), start: ids => toRoom(ids), showPath: ids => toMap(null, ids), onGlass: () => glass(), onStudy: () => { study.start('job'); toStudy(true); }, changed: roleButtons });
  room = buildRoom({ say, sfx, close: () => session ? toStudy() : toYours(), thinking, nearer, finish: endRoom });
  window.claude?.use?.('tts')?.then(t => { voice = t; }).catch(() => { });
  desk = buildFocus({ S, P, calm, say, onSheet: name => { desk.sheet(name); openSheet($('#' + name), name); }, onStart: () => { }, steps: () => study.steps(), stopped: () => { if (store.study()?.goals.length) toStudy(); }, changed: () => { if (S.mode === 'map') ui.refresh(); }, tts: () => voice });
  document.querySelectorAll('.sheet .back').forEach(b => { b.onclick = () => toDesk(); }); $('#t-focus').onclick = () => toDesk(ui.topic);
  store.connect(() => { roleButtons(); yours.draw(); study.draw(); progress(); desk.refresh(); });
  if (/^#(practice|map|library|study|how|yours|focus|listen|week|topic-)/.test(location.hash)) { el.load.classList.add('gone'); P.mist = .5; P.petals = 1; state = 'ready'; route(); } else open();
}

// Titles sit in two slots, so one can dissolve while the next sharpens out of the light.
const spot = () => S.port ? [.62, .185] : [.66, .27];
function title(text, y, size, time = 1.5) {
  slot = slot === 'A' ? 'B' : 'A'; const now = S.bg.f['s' + slot].value, old = S.bg.f['s' + (slot === 'A' ? 'B' : 'A')].value;
  gsap.killTweensOf([now, old]); if (old.x > 0) gsap.to(old, { y: 1, duration: T(time * .4), ease: 'power2.in', onComplete() { old.x = 0; } });
  if (!text) { now.x = 0; return; }
  S.bg.word(slot, text, y, size); now.x = 0; now.y = 0; gsap.to(now, { x: 1, duration: T(time), ease: 'power1.out' });
}
const ask = () => TITLES.ask[S.port ? 1 : 0];

function open() {
  el.load.classList.add('gone'); state = 'intro'; asked = 0; show(el.nav, true); mark('home'); welcome(true);
  gsap.to(P, { petals: 1, duration: T(2.5) }); title(TITLES.open, .03, S.port ? .24 : .42, 1.9); say('You studied it.');
  early = gsap.delayedCall(calm ? 1.2 : 3.1, arrive);
}
const welcome = v => { if (v) start.draw(); show(start.root, v); };
function arrive() {
  if (state !== 'intro') return; state = 'arrive'; early?.kill(); title(ask(), ...spot(), 1.7); say('Can you explain it?');
  gsap.to(P, { mist: .06, duration: T(2.6), ease: 'power2.inOut' }); gsap.to(P, { intro: 1, duration: T(2.8), ease: 'power3.out', delay: T(.35) });
  gsap.delayedCall(T(1.9), () => { if (state !== 'arrive') return; state = 'gap'; show(el.hold, true); show(el.hint, true); });
}

// A menu click made during an animation is kept, and runs as soon as it ends.
let wanted = null; const goTo = f => { if (busy()) wanted = f; else { wanted = null; f(); } };
function tick(dt) {
  if (wanted && !busy()) { const f = wanted; wanted = null; return f(); }
  if (S.mode === 'map') { S.update(dt); ui.tick(); return; }
  if (S.mode === 'valley') { desk.tick(dt); S.update(dt); return; }
  if (state === 'hold' || state === 'gap') {
    if (holding) P.hold = Math.min(1, P.hold + dt / (calm ? .8 : 3.6)); else P.hold = Math.max(0, P.hold - dt * (.35 + P.hold * 1.1));
    if (!calm) P.shiver = holding ? Math.max(0, P.hold - .45) * 1.8 : 0;
    const dk = Math.min(1, P.hold * 2.6); P.dark = dk * dk * (3 - 2 * dk); document.body.classList.toggle('night', P.dark > .5);
    const q = holding ? Math.min(QUESTIONS.length - 1, Math.floor(P.hold * QUESTIONS.length)) : P.hold < .12 ? 0 : asked;
    if (q !== asked) { asked = q; title(q ? QUESTIONS[q] : ask(), ...spot(), q ? .7 : 1.1); if (q) sfx.tick(q); }
    const calmNow = !holding && P.hold < .02; if (calmNow !== start.root.classList.contains('on')) welcome(calmNow); // the words step back while you hold
    el.ring.style.strokeDashoffset = 1 - P.hold; el.hold.style.setProperty('--k', 1 - P.hold * .30);
    sfx.strain(holding ? P.hold : 0);
    if (P.hold >= 1) contact(); else if (!holding && P.hold === 0 && state === 'hold') state = 'gap';
  }
  if (state === 'orbit') { const still = hovered || drag || calm || S.port; vel += ((still ? 0 : .035) - vel) * Math.min(1, dt * 2.4); if (!drag) P.spin += vel * dt; }
  for (const t of S.tiles) t.hover += ((hovered === t && state === 'orbit' ? 1 : 0) - t.hover) * Math.min(1, dt * 11);
  S.update(dt);
  if (state === 'orbit' || state === 'focus') for (const t of S.tiles) {
    const r = S.rect(t), b = t.btn; b.style.transform = `translate(${r.x}px,${r.y}px)`; b.style.width = r.w + 'px'; b.style.height = r.h + 'px'; b.style.zIndex = t === cur ? 99 : Math.round(r.z * 100 + (t.hover * 50));
  }
}

// Drop the resolution on slower machines instead of dropping frames.
function quality(ms) { if (document.hidden || ms > 400) return; slow += ms; if (++frames < 50) return; const avg = slow / frames; slow = frames = 0; if (avg > 25 && S.dpr > .75) S.setQuality(Math.max(.75, S.dpr * .8)); }

function press(v) { if (v && (state === 'gap' || state === 'hold')) { holding = true; state = 'hold'; el.hint.textContent = 'Keep holding'; } else if (!v && holding) { holding = false; el.hint.textContent = P.hold > .5 ? 'So close. Hold again' : 'Hold to try a question'; } el.hold.classList.toggle('down', holding); }

function contact() {
  met = true; mark('practice'); setHash('#practice');
  dress();
  state = 'snap'; holding = false; sfx.strain(0); [el.hold, el.hint, start.root].forEach(e => show(e, false)); el.hold.classList.remove('down');
  title(null, 0, 0, .8); const tl = gsap.timeline();
  tl.to(P, { hold: 1, shut: 1, duration: T(.42), ease: 'power3.in' }).to(P, { shiver: 0, touch: 1, duration: T(.3) }, '<.1')
    .add(() => { sfx.hit(); if (!calm) gsap.fromTo(P, { jolt: .6 }, { jolt: 0, duration: .9, ease: 'power2.out' }); })
    .to(P, { flare: 1.5, duration: T(.22), ease: 'power2.out' }).to(P, { white: 1, duration: T(.75), ease: 'power1.in' }, '<')
    .add(() => { P.dark = 0; P.dawn = 1; document.body.classList.remove('night'); })
    .to(P, { burst: 1, duration: T(2.6), ease: 'power3.out', onComplete() { gsap.to(P, { burst: 0, duration: 16, ease: 'sine.inOut' }); } }, '<').to(P, { white: 0, duration: T(1.9), ease: 'power2.inOut' }, '<').to(P, { flare: 0, duration: T(1.3), ease: 'power2.out' }, '<')
    .add(() => {
      popIn(() => say('The hands met. Six interview questions appeared. Pick one.'));
    }, '<' + T(.55));
}

// Put a role's six questions on the tiles, keeping the ones already answered in gold.
function dress() {
  S.tiles.forEach((t, i) => { t.setData(role.tiles[i]); if (store.isDone(role.id, t.data.id)) t.mended(); t.dim = t.focus = 0; t.big = false; t.draw(S.face(t)); label(t); });
  [...el.roles.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === role.id)); progress();
}
const label = t => t.btn.setAttribute('aria-label', t.data.label + (t.done ? ', done. ' : '. ') + t.data.q);
function popIn(then) {
  S.tiles.forEach((t, i) => gsap.to(t, { pop: 1, duration: T(1.5), delay: T(i * .09), ease: 'power3.out' }));
  gsap.delayedCall(T(1.4), () => { state = 'orbit'; show(el.hits, true); show(el.bar, true); show(el.nav, true); then?.(); });
}
function setRole(r) {
  if (state !== 'orbit' || r.id === role.id) return; state = 'swap'; role = r; show(el.hits, false); [...el.roles.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === r.id));
  S.tiles.forEach((t, i) => gsap.to(t, { pop: 0, duration: T(.6), delay: T(i * .04), ease: 'power2.in' }));
  gsap.delayedCall(T(.85), () => { dress(); sfx.tick(1); popIn(() => say(r.full + ' questions.')); });
}

function select(t) {
  if (state !== 'orbit') return; state = 'focus'; cur = t; hovered = null; gsap.killTweensOf(P, 'ring,back');
  S.tiles.forEach(o => { gsap.to(o, { dim: o === t ? 0 : 1, focus: o === t ? 1 : 0, duration: T(.85), ease: 'expo.out' }); o.btn.disabled = o !== t; });
  t.big = true; t.draw(S.face(t));
  gsap.to(P, { ring: 1.14, back: 1, duration: T(.9), ease: 'expo.out' }); t.btn.setAttribute('aria-label', 'Crack the glass: ' + t.data.q);
  show(el.bar, false); show(el.ask, true); say(t.data.q + ' Say your answer out loud, then crack it open.');
}
function unselect() {
  if (state !== 'focus') return; const t = cur; release(); show(el.ask, false); t.btn.focus({ preventScroll: true });
}
function release() {
  const t = cur; cur = null; state = 'orbit'; S.tiles.forEach(o => { gsap.to(o, { dim: 0, focus: 0, duration: T(.8), ease: 'expo.out' }); o.btn.disabled = false; });
  gsap.to(P, { ring: 1, back: 0, duration: T(.9), ease: 'expo.out' }); gsap.delayedCall(T(.2), () => { t.big = false; t.draw(S.face(t)); });
  label(t); show(el.bar, true);
}

function crackIt(x, y) {
  if (state !== 'focus') return; state = 'crack'; const t = cur, u = t.u; show(el.ask, false); show(el.hits, false);
  const [ix, iy] = x == null ? [.12, .05] : S.hitPoint(t, x, y); t.crack(ix, iy); u.uGold.value = t.done ? 1 : 0; sfx.crack();
  if (!calm) gsap.fromTo(P, { jolt: .4 }, { jolt: 0, duration: .4 });
  breaking = gsap.timeline().fromTo(u.uReach, { value: 0 }, { value: 1.1, duration: T(.26), ease: 'power2.out' })
    .add(sfx.burst, T(.5)).to(u.uT, { value: calm ? .3 : .26, duration: T(1.0), ease: 'power3.out' }, T(.5)).to(u.uT, { value: .34, duration: 16, ease: 'none' })
    .add(() => openCard(t), T(.78));
}
function openCard(t) {
  state = 'card'; const d = t.data; $('#c-label').textContent = d.label; $('#c-q').textContent = d.q; $('#c-why').textContent = d.why;
  $('#c-list').replaceChildren(...d.covers.map(c => Object.assign(document.createElement('li'), { textContent: c })));
  const a = $('#c-src'); a.href = d.src.url; a.textContent = d.src.name; $('#c-note').textContent = d.src.note;
  el.card.scrollTop = 0; show(el.card, true); $('#c-q').focus({ preventScroll: true });
}
function closeCard() {
  if (state !== 'card') return; state = 'mend'; const t = cur, u = t.u, first = !t.done; show(el.card, false); breaking.kill();
  gsap.timeline().to(u.uT, { value: 0, duration: T(.95), ease: 'power2.inOut' }).to(u.uDone, { value: 1, duration: T(.5) }, T(.5)).to(u.uGold, { value: 1, duration: T(.4) }, T(.6))
    .add(() => sfx.mend(S.tiles.filter(o => o.done).length), T(.85))
    .add(() => { t.done = true; store.setDone(role.id, t.data.id); progress(); release(); show(el.hits, true); if (S.tiles.every(o => o.done) && first) finale(); else { t.btn.focus({ preventScroll: true }); say(count() + ' of 6 cracked.'); } }, T(1.25));
}
const count = () => S.tiles.filter(t => t.done).length;
function progress() { if (!S?.tiles[0].btn) return; const n = count(); el.count.textContent = n ? `${n} of 6 cracked` : 'Pick a question'; [...el.pips.children].forEach((p, i) => p.classList.toggle('on', S.tiles[i].done)); }

function finale() {
  state = 'end'; show(el.bar, false); show(el.hits, false);
  const [y1, y2, sz] = S.port ? [.52, -.34, .24] : [.64, -.60, .40], A = S.bg.f.sA.value, B = S.bg.f.sB.value;
  gsap.timeline({ delay: T(.9) }).to(P, { spin: '+=1.1', ring: .84, duration: T(1.3), ease: 'power2.in' })
    .add(() => { sfx.hit(); sfx.burst(); if (!calm) gsap.fromTo(P, { jolt: .5 }, { jolt: 0, duration: .9 }); S.tiles.forEach(t => { gsap.to(t.u.uT, { value: 1.0, duration: T(2.4), ease: 'power3.out' }); gsap.to(t, { pop: 0, duration: T(.7), delay: T(1.6), ease: 'power1.in' }); }); })
    .to(P, { flare: .8, duration: T(.2) }, '<').to(P, { flare: 0, duration: T(1.2) }).to(P, { shake: 1, duration: T(1.5), ease: 'power2.inOut' }, '<-.2').to(P, { mist: .86, duration: T(1.8), ease: 'power2.inOut' }, '<')
    .add(() => { S.bg.word('A', TITLES.end[0], y1, sz); S.bg.word('B', TITLES.end[1], y2, sz); A.x = B.x = A.y = B.y = 0; gsap.to(A, { x: 1, duration: T(1.6), ease: 'power1.out' }); gsap.to(B, { x: 1, duration: T(1.6), delay: T(.35), ease: 'power1.out' }); }, '-=.9')
    .fromTo(P, { pump: 0 }, { pump: 1, duration: T(2.0), ease: 'none' }, '-=.4')
    .add(() => { $('#end p').textContent = `${role.full} round done.`; const n = following(); el.next.textContent = `Try ${n.name}`; show(el.end, true); el.see.focus({ preventScroll: true }); say('Interview cracked. You opened all six ' + role.full + ' questions.'); }, '-=1.1');
}
// After the handshake: let go, clear the mist and float the next six tiles in.
function resume(r) {
  if (state !== 'end') return; state = 'swap'; show(el.end, false); role = r; [S.bg.f.sA.value, S.bg.f.sB.value].forEach(v => gsap.to(v, { y: 1, duration: T(.7), onComplete() { v.x = 0; } }));
  gsap.to(P, { shake: 0, ring: 1, pump: 0, duration: T(1.5), ease: 'power2.inOut' }); gsap.to(P, { mist: .06, duration: T(1.8), ease: 'power2.inOut' });
  gsap.delayedCall(T(1.1), () => { dress(); popIn(() => say(r.full + ' questions.')); });
}
const following = () => { const a = allRoles(); return a[(a.findIndex(r => r.id === role.id) + 1) % a.length]; };
function restart() { store.clearRole(role.id); resume(role); }

// --- moving between the hands, the map and the library. The address bar follows: #map, #library, #topic-rag
const mark = v => { el.nav.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.v === v)); document.body.dataset.view = v; };
const setHash = h => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
function route() {
  const h = location.hash.slice(1); if (h === 'library') library(); else if (h === 'study') toStudy(); else if (h === 'how') openSheet($('#how'), 'how'); else if (h === 'yours') toYours(); else if (h === 'focus') toDesk(); else if (h === 'listen' || h === 'week') { desk.sheet(h); openSheet($('#' + h), h); } else if (h === 'map') toMap(); else if (h.startsWith('topic-')) toMap(h.slice(6)); else if (h === 'practice') practice();
}
function hideHands() { gsap.killTweensOf([S.bg.f.sA.value, S.bg.f.sB.value]); room?.shut(); desk?.close(); Object.assign(P, { disc: 0, dusk: 0 }); [el.hold, el.hint, start?.root, el.hits, el.bar, el.ask, el.card, el.end].forEach(e => e && show(e, false)); hovered = drag = null; }
const tidy = () => { if (state === 'focus' || state === 'card') { breaking?.kill(); S.tiles.forEach(t => { if (t.u.uT.value > 0) t.reset(); t.dim = t.focus = 0; }); cur = null; } }; // put a picked or cracked glass away
const busy = () => ['snap', 'swap', 'crack', 'mend', 'fly', 'load'].includes(state);
function enterMap(topic, set) {
  S.mode = 'map'; state = 'map'; show(el.nav, true); mark('map'); [S.bg.f.sA.value, S.bg.f.sB.value].forEach(v => { v.x = 0; });
  gsap.to(P, { mist: .30, duration: T(1) }); ui.enter(topic); if (set) lit(set); else say('Topic map. Eight groups, from maths to roles.');
}
const lit = set => set === 'route' ? ui.showRoute() : ui.showSet(set, 'Your plan on the map');
function toMap(topic, set) {
  if (state === 'map' && !frozen) return ui.go(topic);
  if (busy()) return; closeSheet(); early?.kill();
  if (S.mode === 'map') { state = 'map'; mark('map'); ui.show(true); return set ? lit(set) : ui.go(topic); }
  hideHands(); tidy();
  document.body.classList.remove('night'); P.dark = 0; mark('map'); setHash(topic ? '#topic-' + topic : '#map');
  if (!met || calm || far) { far = 0; gsap.killTweensOf(P); Object.assign(P, { petals: 1, white: 0, fly: 0 }); return enterMap(topic, set); }
  // fly between the fingertips, through the light, and out over the map
  state = 'fly'; sfx.hit(); [S.bg.f.sA.value, S.bg.f.sB.value].forEach(v => gsap.to(v, { y: 1, duration: .4 }));
  gsap.timeline().to(P, { shake: 0, duration: P.shake > 0 ? .8 : .01, ease: 'power2.inOut' }).to(P, { back: 0, ring: 2.1, duration: 1.7, ease: 'power2.in' }).to(P, { fly: 1, duration: 1.9, ease: 'power3.in' }, '<.1')
    .to(P, { flare: 1.2, duration: 1.0, ease: 'power2.in' }, '<.8').to(P, { white: 1, duration: .75, ease: 'power2.in' }, '-=.75')
    .add(() => { P.flare = 0; P.fly = 0; P.ring = 1; S.tiles.forEach(t => { t.pop = 0; }); enterMap(topic, set); gsap.to(P, { white: 0, duration: 1.5, ease: 'power2.out' }); });
}
// Back to the opening screen, from anywhere.
function home() {
  if (busy()) return; if (opening()) return; closeSheet(); tidy(); state = 'swap'; far = 0; mark('home'); setHash(''); ui.show(false); hideHands(); show(el.nav, true); document.body.classList.remove('night');
  gsap.timeline().to(P, { white: 1, duration: T(.5), ease: 'power2.in' }).add(() => {
    S.mode = 'hands'; gsap.killTweensOf(P); S.tiles.forEach(t => { t.pop = 0; }); S.bg.f.sA.value.x = S.bg.f.sB.value.x = 0;
    Object.assign(P, { mist: .5, intro: 0, hold: 0, shut: 0, touch: 0, shake: 0, pump: 0, back: 0, fly: 0, flare: 0, ring: 1, burst: 0, dark: 0, dawn: 0, petals: 1, white: 1 }); gsap.to(P, { white: 0, duration: T(1.1) }); asked = 0; el.hint.textContent = 'Hold to try a question'; state = 'intro'; welcome(true); arrive();
  });
}
const opening = () => ['intro', 'arrive', 'gap', 'hold'].includes(state);
function practice() { // always ends on the six glasses, whether or not you held the button
  if (busy()) return; closeSheet(); if (S.mode !== 'map' && state === 'orbit') { mark('practice'); return setHash('#practice'); }
  if (opening()) { early?.kill(); gsap.killTweensOf(P); gsap.to(P, { mist: .06, intro: 1, petals: 1, duration: T(.7), ease: 'power2.out' }); return contact(); }
  tidy(); state = 'swap'; far = 0; mark('practice'); setHash('#practice'); ui.show(false); hideHands();
  gsap.timeline().to(P, { white: 1, duration: T(.6), ease: 'power2.in' }).add(() => {
    S.mode = 'hands'; gsap.killTweensOf(P); Object.assign(P, { fly: 0, back: 0, ring: 1, shake: 0, flare: 0, dark: 0, white: 1 });
    met = true; Object.assign(P, { mist: .06, intro: 1, hold: 1, shut: 1, touch: 1 }); S.tiles.forEach(t => { t.pop = 0; }); dress(); popIn(); gsap.to(P, { white: 0, duration: T(1.4) });
  });
}
// The library, "Study" and "Yours" are sheets over a still picture of the valley.
function openSheet(node, name) {
  if (busy() || (sheet === node && frozen)) return; early?.kill(); if (frozen) show(sheet, false);
  else if (S.mode === 'map') { before = 'map'; ui.show(false); } else { if (state === 'room' || S.mode === 'valley') far = 1; before = S.mode === 'valley' ? 'desk' : opening() ? 'home' : 'practice'; hideHands(); tidy(); }
  sheet = node; state = 'sheet'; mark(name === 'listen' || name === 'week' ? 'focus' : name); show(el.nav, true); setHash('#' + name); show(node, true); document.body.classList.remove('night');
  if (!frozen) { S.bg.f.sA.value.x = S.bg.f.sB.value.x = 0; gsap.killTweensOf(P); Object.assign(P, { dark: 0, mist: .30, white: 0, flare: 0, petals: 1 }); S.map.group.visible = S.root.visible = S.petals.visible = false; S.bg.u.uMist.value = .3; S.bg.u.uDark.value = S.bg.u.uDisc.value = S.bg.u.uDusk.value = 0; S.bg.f.uWhite.value = 0; S.tiles.forEach(t => { t.group.visible = false; }); S.glow.visible = S.flies.visible = false; S.render(); frozen = true; }
  node.scrollTop = 0; const h = [...node.querySelectorAll('h2')].find(x => x.offsetParent); h?.focus({ preventScroll: true });
}
function closeSheet() { if (!frozen) return; frozen = false; show(sheet, false); sheet = null; state = before === 'map' ? 'map' : 'orbit-back'; }
const library = () => openSheet(lib ||= buildLibrary({ topic: id => toMap(id) }), 'library');
function toYours() { yours.draw(); openSheet(yours.root, 'yours'); }
function toStudy(keep) { if (!keep) study.draw(); openSheet(study.root, 'study'); }

// --- the Focus room: only the valley, with the sun as the clock
function toDesk(topic, min) {
  if (busy()) return; closeSheet(); if (state === 'desk') return desk.open(topic, min); early?.kill(); ui.show(false);
  tidy();
  state = 'swap'; hideHands(); show(el.nav, true); mark('focus'); setHash('#focus'); far = 1;
  gsap.timeline().to(P, { white: 1, duration: T(.45), ease: 'power2.in' }).add(() => {
    S.mode = 'valley'; gsap.killTweensOf(P); S.bg.f.sA.value.x = S.bg.f.sB.value.x = 0; S.tiles.forEach(t => { t.pop = 0; });
    Object.assign(P, { mist: .5, dark: 0, dusk: 0, disc: 0, sun: .6, hold: 0, shut: 0, touch: 0, shake: 0, back: 0, fly: 0, flare: 0, ring: 1, burst: 0, dawn: 0, petals: .6, white: 1 }); gsap.to(P, { white: 0, duration: T(1.1) }); state = 'desk'; desk.open(topic, min);
  });
}

// --- the interview room: the same two hands, apart, with the gap closing as you answer
let step = 0, reachTo = .1;
function toRoom(ids, topicCheck) { // topicCheck: one map topic from the study plan, not the interview questions
  if (busy()) return; closeSheet(); session = topicCheck || null; state = 'swap'; ui.show(false); hideHands(); mark(session ? 'study' : 'yours'); setHash(session ? '#study' : '#yours'); step = .8 / ids.length; reachTo = .1;
  gsap.timeline().to(P, { white: 1, duration: T(.5), ease: 'power2.in' }).add(() => {
    S.mode = 'hands'; far = 1; gsap.killTweensOf(P); S.bg.f.sA.value.x = S.bg.f.sB.value.x = 0; S.tiles.forEach(t => { t.pop = 0; });
    Object.assign(P, { mist: .10, intro: calm ? 1 : .55, hold: .1, shut: 0, touch: 0, shake: 0, back: 0, fly: 0, dark: 0, flare: 0, ring: 1, burst: 0, dawn: 0, petals: 1, white: 1 });
    gsap.to(P, { white: 0, duration: T(1.2) }); gsap.to(P, { intro: 1, duration: T(1.8), ease: 'power3.out' }); state = 'room'; room.open(ids, session);
  });
}
function thinking(on) { gsap.killTweensOf(P, 'flare'); if (on && !calm) gsap.fromTo(P, { flare: .05 }, { flare: .34, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }); else gsap.to(P, { flare: 0, duration: .4 }); }
function nearer(k, settle) { gsap.to(P, { hold: Math.min(.96, reachTo + step * k), duration: T(1.4), ease: 'power2.inOut' }); if (settle) reachTo = Math.min(.96, reachTo + step * k); }
function endRoom(results) { // the hands meet, then back to the plan
  if (session && !Object.values(results).includes('solid')) return toStudy();
  state = 'snap'; const v = Object.values(results), solid = v.filter(x => x === 'solid').length;
  gsap.timeline().to(P, { hold: 1, shut: 1, duration: T(.7), ease: 'power3.in' }).to(P, { touch: 1, duration: T(.3) }, '<.2').add(() => sfx.hit()).to(P, { flare: 1, duration: T(.25) }).to(P, { flare: 0, duration: T(1.1) }).to(P, { burst: 1, duration: T(2.2), ease: 'power3.out' }, '<')
    .add(() => { state = 'orbit-back'; if (session) return toStudy(); toYours(); say(`${solid} of ${v.length} solid.`); }, T(2.6));
}

// --- your own six questions on the glass
const mine = () => { const p = store.plan(); return p ? asRole(p) : null; };
const allRoles = () => { const m = mine(); return m ? [...ROLES, m] : ROLES; };
function roleButtons() {
  el.roles.replaceChildren(...[...ROLES, mine() || { id: 'add', name: 'Yours', full: 'Add your resume and a job post' }].map(r => { const b = document.createElement('button'); b.type = 'button'; b.textContent = r.name; b.dataset.id = r.id; b.title = r.full; b.setAttribute('aria-pressed', r.id === role.id); b.onclick = () => r.tiles ? setRole(r) : toYours(); return b; }));
  if (role.id.startsWith('mine') && role.id !== mine()?.id) { role = ROLES[0]; if (S?.tiles[0].btn) dress(); }
}
function glass() { // from the plan straight to the tiles
  const m = mine(); if (!m) return; role = m; if (met) return practice(); met = true; Object.assign(P, { intro: 1 }); practice();
}

function buildUi() {
  el.pips.replaceChildren(...role.tiles.map(() => document.createElement('i')));
  roleButtons();
  $('#list').replaceChildren(...ROLES.flatMap(r => r.tiles).map(d => { const x = document.createElement('details'), s = document.createElement('summary'), ul = document.createElement('ul'), w = document.createElement('p'), l = document.createElement('p'), a = document.createElement('a'); s.textContent = d.q; ul.append(...d.covers.map(c => Object.assign(document.createElement('li'), { textContent: c }))); w.textContent = 'The second why: ' + d.why; a.href = d.src.url; a.textContent = d.src.name; l.append(a, ' (' + d.src.note + ')'); x.append(s, ul, w, l); return x; }));
  addEventListener('pointermove', e => { if (!S || calm) return; S.mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0); });
  // hold: anywhere on the stage, or the button by keyboard
  const st = $('#stage'); for (const t of [st, el.hold]) { t.addEventListener('pointerdown', e => { if (e.button) return; if (state === 'gap' || state === 'hold') { e.preventDefault(); try { t.setPointerCapture(e.pointerId); } catch { } press(true); } }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(k, () => press(false)); t.addEventListener('contextmenu', e => e.preventDefault()); }
  el.hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(true); } }); el.hold.addEventListener('keyup', () => press(false)); el.hold.addEventListener('blur', () => press(false));
  el.sound.onclick = () => { const v = sfx.toggle(); el.sound.setAttribute('aria-pressed', v); el.sound.title = v ? 'Turn sound off' : 'Turn sound on'; };
  // drag to turn the ring
  const ang = e => Math.atan2(innerHeight / 2 - e.clientY, e.clientX - innerWidth / 2);
  addEventListener('pointerdown', e => { if (state === 'orbit' && !e.button) drag = { a: ang(e), x: e.clientX, y: e.clientY, far: 0, t: performance.now() }; });
  addEventListener('pointermove', e => { if (!drag) return; let d = ang(e) - drag.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.far > 7 && state === 'orbit') { const n = performance.now(); P.spin += d; vel = Math.max(-3, Math.min(3, d / Math.max(.008, (n - drag.t) / 1000))); drag.t = n; } drag.a = ang(e); });
  let moved = false; const drop = () => { moved = !!drag && drag.far > 7; drag = null; }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  requestAnimationFrame(function link() { if (!S?.tiles) return state === 'plain' ? 0 : requestAnimationFrame(link);
    S.tiles.forEach(t => { const b = t.btn = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', t.data.label + '. ' + t.data.q);
      b.onpointerenter = e => { if (e.pointerType === 'mouse') hovered = t; }; b.onpointerleave = () => { if (hovered === t) hovered = null; }; b.onfocus = () => { if (b.matches(':focus-visible')) hovered = t; }; b.onblur = () => { if (hovered === t) hovered = null; };
      b.onclick = e => { if (moved) { moved = false; return; } if (state === 'orbit') select(t); else if (state === 'focus' && cur === t) e.detail ? crackIt(e.clientX, e.clientY) : crackIt(); }; el.hits.append(b); }); });
  el.crack.onclick = () => crackIt(); el.back.onclick = unselect; $('#c-close').onclick = closeCard; el.again.onclick = restart; el.see.onclick = () => toMap(); $('#home').onclick = () => { if (state !== 'load') goTo(home); };
  document.querySelectorAll('a[data-v]').forEach(a => { a.onclick = e => { e.preventDefault(); goTo({ practice, how: () => openSheet($('#how'), 'how'), map: () => toMap(), library, study: () => toStudy(), yours: toYours, focus: () => toDesk() }[a.dataset.v]); }; }); el.next.onclick = () => resume(following());
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (state === 'sheet') before === 'map' ? toMap() : before === 'desk' ? toDesk() : before === 'home' ? home() : practice(); else if (state === 'desk') return; else if (state === 'room') $('#r-leave').click(); else if (state === 'map') ui.back(); else state === 'card' ? closeCard() : unselect(); });
}
boot();
