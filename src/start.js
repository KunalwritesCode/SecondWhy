// The opening screen's words: what this is for, and three ways in, picked by why you came.
import * as store from './store.js';
import * as ai from './ai.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const $ = s => document.querySelector(s);

export function buildStart({ study, go }) {
  const root = $('#start'), ways = $('#st-ways');
  const way = (title, text, to) => el('button', { type: 'button', className: 'way', onclick: () => go(to) }, el('b', { textContent: title }), el('span', { textContent: text }));
  function draw() {
    ways.replaceChildren(
      way('I have an interview coming', ai.now() ? 'Add your resume and the job post. Get six questions about your own work.' : 'Add your resume and the job post. Get the topics that matter and six questions.', 'yours'),
      way('I want to learn the topics', 'Pick a goal. You get a route and one small thing to do each day.', 'study'),
      way('Just ask me something', 'Six questions for your role. Say your answer, then crack the glass to check it.', 'practice'));
  }
  ai.ready().then(() => { if (root.classList.contains('on')) draw(); });
  return { root, draw };
}
