// The opening screen's words: what this is for, and three ways in, picked by why you came.
import * as store from './store.js';
import * as ai from './ai.js';
import { TOPICS } from './map-data.js';
import { nextUp, daysTo } from './plan.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const $ = s => document.querySelector(s);

export function buildStart({ study, go }) {
  const root = $('#start'), ways = $('#st-ways'), FIRST = $('#st-h').textContent;
  const way = (title, text, to) => el('button', { type: 'button', className: 'way', onclick: () => go(to) }, el('b', { textContent: title }), el('span', { textContent: text }));
  // If you've been here before, each way in says where you left off.
  function study1() {
    const p = study.plan(); if (!p?.goals.length) return null; const it = p.steps[0], g = p.goals.find(x => x.ids.length) || p.goals[0], name = id => TOPICS.find(t => t.id === id).name, n = p.days[0]?.items[0], so = `${g.goal.title}, ${g.done} of ${g.all.length} explained.`;
    return it ? way(`Today: ${name(it.id)}`, `${it.kind === 'again' ? 'Say it again, 5 minutes' : it.m + ' minutes'}. ${so}`, 'study') : way(p.state === 'all' ? 'You can explain all of it' : p.state === 'rest' ? 'Rest today' : 'Done for today', n ? `Next: ${name(n.id)}. ${so}` : so, 'study');
  }
  function yours1() {
    const p = store.plan(); if (!p) return null; const left = p.date ? daysTo(p.date) : -1, up = nextUp(p), n = p.questions.filter(q => q.state === 'solid').length;
    return way([p.role, p.company].filter(Boolean).join(', ') || 'Your interview', `${left > 1 ? left + ' days to go. ' : left === 1 ? 'It’s tomorrow. ' : left === 0 ? 'It’s today. ' : ''}${n} of 6 questions solid. ${up ? 'One is ready for you now.' : 'Nothing due today.'}`, 'yours');
  }
  function draw() {
    const s = study1(), y = yours1(), back = s || y; root.classList.toggle('back', !!back); $('#st-h').textContent = back ? 'Welcome back. Pick up where you left off.' : FIRST; if (back) back.classList.add('main');
    const list = [
      y || way('I have an interview coming', ai.now() ? 'Add your resume and the job post. Get six questions about your own work.' : 'Add your resume and the job post. Get the topics that matter and six questions.', 'yours'),
      s || way('I want to learn the topics', 'Pick a goal. You get a route and one small thing to do each day.', 'study'),
      way('Just ask me something', 'Six questions for your role. Say your answer, then crack the glass to check it.', 'practice')];
    ways.replaceChildren(...(s && back === s ? [s, list[0], list[2]] : list));
  }
  ai.ready().then(() => { if (root.classList.contains('on')) draw(); });
  return { root, draw };
}
