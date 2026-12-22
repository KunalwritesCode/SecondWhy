// The Focus room. One topic, one button. The sun over the valley is the timer: it sinks as you work,
// the hills turn warm, and by the end it's a quiet forest night.
import * as F from './focus-core.js';
import * as store from './store.js';
import { TOPICS, GROUPS } from './map-data.js';
import { COVERS } from './covers.js';
import { BOOKS, suggest, book, mins } from './books.js';
import { Ambience } from './ambience.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const $ = s => document.querySelector(s), show = (e, v) => { e.classList.toggle('on', v); e.inert = !v; };
const nameOf = id => TOPICS.find(t => t.id === id)?.name || id;
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const streams = !/claudeusercontent\.com$/.test(location.hostname); // claude.ai pages can't play audio from other sites, so there we link out
const chips = (box, items, on, pick) => box.replaceChildren(...items.map(([v, t]) => el('button', { type: 'button', textContent: t, ariaPressed: String(v === on), onclick: () => { [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', items[i][0] === v)); pick(v); } })));

export function buildFocus({ S, P, calm, say, onSheet, onStart, steps, stopped, changed, tts }) {
  const root = $('#desk'), card = $('#f-close'), rest = $('#f-rest'), bar = $('#f-bar'), parkForm = $('#f-park'), sound = new Ambience(); let here = false, view = '', topic = null, asked = false, idleAt = 0, rung = '', kept = '', recall = null, rate = 0, player = null, muted = false;
  const f = () => store.focus(), now = () => f().slot.s, set = s => { const slot = { at: Math.max(s ? s.at : Date.now(), f().slot.at + 1), s }; if (s) s = slot.s = { ...s, at: slot.at }; store.setFocus({ slot }); sync(); };
  const plan = () => (store.plan()?.topics || []).map(t => t.id).filter(Boolean), next = () => F.queue({ topics: TOPICS, recall: store.recall, due: f().due, plan: plan(), ...steps() });
  // --- what's on screen follows the session
  function sync() {
    const s = now(), v = !s ? 'start' : s.phase === 'focus' ? 'focus' : s.phase; hear(); label(); if (!here) return; if (v !== view) { view = v; root.dataset.view = v; idleAt = performance.now() + 4000; if (v !== 'focus') wake(); ({ start: drawStart, focus: drawFocus, close: drawClose, break: drawBreak })[v](); }
    show(card, v === 'close'); show(rest, v === 'break'); show(root, v === 'start' || v === 'focus'); if (v === 'focus') clock();
  }
  function hear() {
    const s = now(); if (s?.phase === 'focus') return s.paused || muted ? sound.stop() : void sound.play(s.vibe, s.vol).catch(quiet); if (!s && here && preview) return void sound.play(f().vibe, f().vol).catch(quiet); sound.stop();
  }
  const quiet = e => { console.warn('no sound', e); $('#f-err').textContent = 'The sound couldn’t start. The timer still works.'; }; let preview = false;

  // --- 1. start
  function drawStart(keep) {
    const q = next(); if (!keep && !asked || !topic) topic = q[0]; asked = false; $('#f-why').textContent = q.find(t => t.id === topic.id)?.reason || 'Your pick'; $('#f-q').textContent = topic.q; $('#f-is').textContent = topic.is;
    const pick = $('#f-pick'); pick.replaceChildren(...GROUPS.filter(g => g.id !== 'roles').map(g => el('optgroup', { label: g.name }, ...TOPICS.filter(t => t.g === g.id).map(t => el('option', { value: t.id, textContent: t.name }))))); pick.value = topic.id;
    chips($('#f-len'), [...new Set([...F.LENGTHS, f().min])].sort((a, b) => a - b).map(n => [n, n + ' min']), f().min, min => { store.setFocus({ min }); go(); }); chips($('#f-vibe'), F.VIBES.map(v => [v.id, v.name]), f().vibe, vibe => { store.setFocus({ vibe }); preview = true; hear(); }); $('#f-vol').value = Math.round(f().vol * 100); go();
    const w = F.week(f().log); $('#f-week').textContent = w.n ? `Your week: ${F.hours(w.min)}` : 'Your week';
  }
  const go = () => { $('#f-go').textContent = `Begin ${f().min} minutes`; };
  $('#f-pick').onchange = e => { topic = TOPICS.find(t => t.id === e.target.value); drawStart(true); };
  $('#f-vol').oninput = e => { const vol = e.target.value / 100; sound.volume(vol); store.setFocus({ vol }); };
  $('#f-go').onclick = () => { sound.wake(); preview = false; muted = false; rung = ''; $('#f-err').textContent = ''; set(F.begin({ topic, min: f().min, vibe: f().vibe, vol: f().vol })); say(`${f().min} minutes. ${topic.q}`); };
  $('#f-week').onclick = () => onSheet('week'); $('#f-shelf').onclick = () => onSheet('listen');

  // --- 2. focus
  function drawFocus() { const s = now(); $('#f-now').textContent = s.topic.q; closePark(); clock(); $('#f-pause').focus({ preventScroll: true }); }
  function clock() {
    const s = now(); if (!s || s.phase !== 'focus') return; const l = F.left(s), o = l <= 0, m = Math.ceil(l / F.MIN), past = Math.floor(-l / F.MIN); bar.classList.toggle('over', o && kept !== s.id); $('#f-left').textContent = s.paused ? 'Paused' : o ? (past ? `${past} min extra` : 'Time') : m === 1 ? 'Last minute' : `${m} min left`;
    $('#f-pause').setAttribute('aria-label', s.paused ? 'Carry on' : 'Pause'); $('#f-pause').title = s.paused ? 'Carry on (space)' : 'Pause (space)'; bar.classList.toggle('paused', !!s.paused); $('#f-mute').hidden = s.vibe === 'quiet'; $('#f-mute').setAttribute('aria-pressed', !muted); $('#f-more').hidden = !o || kept === s.id; $('#f-end').textContent = o ? 'Wrap up' : 'Finish early'; $('#f-end').classList.toggle('dark', o); $('#f-count').textContent = s.parked.length ? `Park a thought (${s.parked.length})` : 'Park a thought';
    if (o && rung !== s.id && !s.paused) { rung = s.id; if (here) { wake(); say('Time. Wrap up, or keep going if it’s flowing.'); } if (F.left(s) > -20 * F.MIN) sound.bell(s.vol); }
  }
  function label() { const s = now(), a = $('#nav [data-v=focus]'); const on = s?.phase === 'focus' && !here, t = on && (F.over(s) ? 'time' : Math.ceil(F.left(s) / F.MIN) + ' min'); a.textContent = on ? (innerWidth <= 600 ? t : 'Focus, ' + t) : 'Focus'; on ? a.setAttribute('aria-label', 'Focus, ' + t) : a.removeAttribute('aria-label'); }
  const toggle = () => { const s = now(); if (s?.phase === 'focus') set(s.paused ? F.resume(s) : F.pause(s)); };
  $('#f-pause').onclick = toggle; $('#f-end').onclick = () => set(F.wrapUp(now())); $('#f-more').onclick = () => { kept = now().id; clock(); idleAt = performance.now() + 1500; };
  $('#f-mute').onclick = () => { muted = !muted; hear(); clock(); };
  const closePark = () => { parkForm.hidden = true; $('#f-thought').value = ''; }, openPark = () => { parkForm.hidden = false; $('#f-thought').focus(); };
  $('#f-count').onclick = () => parkForm.hidden ? openPark() : closePark(); parkForm.onsubmit = e => { e.preventDefault(); const t = $('#f-thought').value; if (t.trim()) { set(F.park(now(), t)); say('Parked'); } closePark(); clock(); $('#f-pause').focus({ preventScroll: true }); };
  // The controls fade when you stop moving, and come back at a touch.
  const wake = () => { idleAt = performance.now() + 4000; document.body.classList.remove('hush'); };
  for (const k of ['pointermove', 'pointerdown', 'keydown']) addEventListener(k, () => { if (here) wake(); });
  addEventListener('pointerdown', () => { const s = now(); if (s?.phase === 'focus' && !s.paused && !muted) sound.wake(); });
  addEventListener('keydown', e => {
    if (!here || view !== 'focus' || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && !parkForm.hidden) { closePark(); $('#f-count').focus(); return e.stopImmediatePropagation(); }
    if (e.target.closest?.('input,textarea,select')) return; if (e.key.toLowerCase() === 'p') { e.preventDefault(); openPark(); } else if (e.key === ' ' && !e.target.closest?.('button,a')) { e.preventDefault(); toggle(); }
  });

  // --- 3. close
  function drawClose() {
    const s = now(), c = COVERS[s.topic.id]; recall = null; rate = 0; $('#k-q').textContent = s.topic.q; $('#k-text').value = store.draft.get('focus') || ''; $('#k-err').textContent = '';
    $('#k-time').textContent = `${F.hours(Math.max(1, Math.round(s.done / F.MIN)))} on ${s.topic.name}.` + (s.away ? ' It looked like you’d stepped away, so I only counted the time you planned.' : '');
    const d = $('#k-check'); d.open = false; d.querySelector('ul').replaceChildren(...(c || []).map(x => el('li', { textContent: x }))); d.querySelector('p').textContent = s.topic.why ? 'The second why: ' + s.topic.why : ''; d.hidden = !c && !s.topic.why;
    chips($('#k-recall'), F.RECALL.map((t, i) => [i, t]), null, v => { recall = v; $('#k-err').textContent = ''; }); chips($('#k-rate'), [1, 2, 3, 4, 5].map(n => [n, String(n)]), null, v => { rate = v; });
    $('#k-parked').hidden = !s.parked.length; $('#k-parked ul').replaceChildren(...s.parked.map(t => el('li', { textContent: t }))); $('#k-drop').dataset.sure = ''; $('#k-drop').textContent = 'Don’t save this one'; $('#k-break').textContent = `Save and take ${F.breakFor(s)} minutes`; card.scrollTop = 0; setTimeout(() => $('#k-h').focus({ preventScroll: true }), 60);
  }
  $('#k-text').oninput = e => store.draft.set('focus', e.target.value);
  function keep(then) { const s = now(); if (recall == null) { $('#k-err').textContent = 'Pick how well you can explain it.'; $('#k-recall button').focus(); return; } const e = F.entry(s, { recall, focus: rate, text: $('#k-text').value }); store.addSessions([e]); store.draft.set('focus', ''); topic = null; changed(); say('Saved'); set(then ? F.takeBreak(s) : null); }
  $('#k-break').onclick = () => keep(true); $('#k-save').onclick = () => { keep(false); if (!now()) stopped(); };
  $('#k-drop').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to drop it'; return; } store.draft.set('focus', ''); set(null); };

  // --- 4. break
  function drawBreak() {
    const { book: b, i } = suggest(f().place), c = b.ch[i]; $('#b-title').textContent = b.title; $('#b-ch').textContent = `${c.name}, ${mins(c.sec)}`; $('#b-sum').textContent = b.sum; breakClock();
    const a = $('#b-link'), p = $('#b-play'), can = streams; a.href = b.page; a.hidden = can; p.hidden = !can; const on = player && !player.paused; p.textContent = on ? 'Pause' : 'Play this chapter';
    p.onclick = () => { if (!player || player.src !== c.url) { player?.pause(); player = new Audio(c.url); player.onended = () => { place(b, i + 1); drawBreak(); }; player.onerror = () => { p.hidden = true; a.hidden = false; $('#b-err').textContent = 'It wouldn’t play here. LibriVox has the same chapter.'; }; player.onplay = player.onpause = drawBreak; } player.paused ? player.play().catch(() => { }) : player.pause(); };
    $('#b-next').hidden = i >= b.ch.length - 1; $('#b-next').onclick = () => { player?.pause(); place(b, i + 1); $('#b-err').textContent = ''; drawBreak(); };
  }
  const place = (b, i) => store.setFocus({ place: { book: b.id, i: Math.min(i, b.ch.length - 1) } }), breakClock = () => { const s = now(), m = Math.ceil(F.breakLeft(s) / F.MIN); $('#b-left').textContent = m > 0 ? `${m} ${m === 1 ? 'minute' : 'minutes'} away from the screen` : 'Break’s over, whenever you’re ready'; };
  $('#b-again').onclick = () => { player?.pause(); set(null); }; $('#b-shelf').onclick = () => onSheet('listen');

  // --- the bookshelf and your week, each on its own page
  function drawShelf() {
    const at = f().place?.book, voice = tts(); $('#s-rows').replaceChildren(...BOOKS.map(b => el('li', {}, el('div', { className: 'n' }, el('a', { href: b.page, target: '_blank', rel: 'noopener', textContent: b.title }), el('span', { textContent: b.by })), el('div', {}, el('p', { textContent: b.sum }), el('div', { className: 'tp' }, voice ? el('button', { type: 'button', textContent: 'Hear this summary', onclick: () => voice.speak(b.title + '. ' + b.sum).catch(() => { }) }) : null, b.ch ? el('button', { type: 'button', textContent: at === b.id ? 'On your breaks now' : 'Use this on my breaks', ariaPressed: String(at === b.id), onclick: () => { if (at !== b.id) store.setFocus({ place: { book: b.id, i: 0 } }); drawShelf(); say(b.title + ' is on your breaks'); } }) : null)), el('div', { className: 'm' }, el('span', { textContent: b.time + (b.ch ? `, ${b.ch.length} chapters` : '') }), el('span', { textContent: b.paid ? 'Paid, on ' + b.paid : 'Free, on LibriVox' }), el('span', { textContent: b.best })))));
  }
  function drawWeek() {
    const w = F.week(f().log), top = Math.max(30, ...w.days.map(d => d.m)), p = F.pattern(f().log), log = f().log.slice(-12).reverse(); $('#w-big').replaceChildren(...[[F.hours(w.min), 'of focus'], [w.n, w.n === 1 ? 'session' : 'sessions'], [w.solid, w.solid === 1 ? 'topic you can explain' : 'topics you can explain']].map(([a, b]) => el('div', {}, el('b', { textContent: a }), el('span', { textContent: b }))));
    $('#w-days').replaceChildren(...w.days.map((d, i) => { const bar = el('i'); bar.style.height = d.m ? Math.max(6, d.m / top * 100) + '%' : '3px'; return el('li', { className: d.m ? '' : 'none' }, el('span', { textContent: d.m ? d.m + ' min' : '' }), el('div', {}, bar), el('b', { textContent: i === 6 ? 'Today' : d.name })); }));
    $('#w-say').textContent = p.need ? `Rate ${p.need} more ${p.need === 1 ? 'session' : 'sessions'} and I’ll look for when you focus best.` : p.say; $('#w-none').hidden = !!log.length; $('#w-log').hidden = !log.length;
    $('#w-log').replaceChildren(...log.map(e => el('li', {}, el('b', { textContent: nameOf(e.t) }), el('span', { textContent: `${new Date(e.at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}, ${F.hours(e.m)}${e.f ? `, focus ${e.f} of 5` : ''}` }), el('i', { className: ['not', 'shaky', 'solid'][e.r], textContent: F.RECALL[e.r] }), e.x ? el('q', { textContent: e.x }) : null)));
  }

  setInterval(() => { const s = now(); label(); if (s?.phase === 'focus') { if (!s.paused && F.left(s) < -F.AWAY * F.MIN) set(F.wrapUp(s)); else clock(); } else if (s?.phase === 'break' && here) breakClock(); }, 1000);
  return {
    open(id, min) { here = true; view = ''; const t = !now() && TOPICS.find(t => t.id === id && t.g !== 'roles'); if (t) { topic = t; asked = true; if (min) store.setFocus({ min }); } sync(); if (view === 'start') $('#f-q').focus({ preventScroll: true }); },
    close() { if (!here) return; here = false; view = ''; preview = false; [root, card, rest].forEach(e => show(e, false)); document.body.classList.remove('hush'); player?.pause(); sync(); },
    sheet(name) { name === 'week' ? drawWeek() : drawShelf(); }, refresh: () => { view = ''; sync(); }, get still() { return here && document.body.classList.contains('hush'); },
    // The sky. p is how much of the session has gone: morning, a warm dusk, then night.
    tick(dt) {
      const s = now(), p = !s ? 0 : s.phase === 'focus' ? F.progress(s) : s.phase === 'close' ? Math.min(1, s.done / (s.min * F.MIN)) : Math.max(0, Math.min(1, F.breakLeft(s) / (s.brk.min * F.MIN))) * .5, dark = ease(.80, 1, p), k = Math.min(1, dt * (calm ? 8 : 1.4)), quietNow = document.body.classList.contains('hush'), soft = s ? { rain: 0, train: 0, quiet: 0 }[s.vibe] ?? .5 : .8;
      const want = { sun: .60 - .66 * p, dusk: ease(.15, .60, p) * (1 - ease(.90, 1, p)), dark, disc: s ? 1 : .001, mist: s ? (s.vibe === 'rain' ? .16 : .06) : .30, petals: quietNow || s?.phase === 'close' ? 0 : soft }; for (const n in want) P[n] += (want[n] - P[n]) * k; document.body.classList.toggle('night', P.dark > .5);
      if (view === 'focus' && s && !s.paused && !bar.classList.contains('over') && parkForm.hidden && performance.now() > idleAt && !bar.querySelector(':focus-visible')) document.body.classList.add('hush');
    },
  };
}
