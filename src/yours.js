// "Yours": add a resume, a job post and notes, then see the plan.
import * as store from './store.js';
import * as ai from './ai.js';
import { readFile } from './files.js';
import { setText } from './room.js';
import { makePlan, makeSearchPlan, nextUp, daysTo, today, GROUPS, FROM } from './plan.js';

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const $ = s => document.querySelector(s), VERDICT = { solid: 'Solid', shaky: 'Shaky', not: 'Not yet' };
const SAMPLE = {
  resume: 'Asha Rao\nAI engineer, Pune\n\nPolicyBot, 2026\n• Built a RAG assistant over 1,200 insurance PDFs with pgvector and a chunk size of 500 tokens\n• Cut wrong answers from 31% to 12% on 80 questions I wrote myself\n• Added a tool call that looks up a claim in the company CRM\n\nVoice agent evaluation, 2025\n• Wrote the rubric and scored 600 calls with two other raters\n• Built an LLM judge that matched us 84% of the time\n\nSkills: Python, FastAPI, LangGraph, prompt engineering, Docker',
  job: 'Forward Deployed Engineer, Northwind Health\n\nWhat you will do\n• Work on site with hospital teams to scope ambiguous problems\n• Build RAG and agent systems that connect to patient records through REST APIs\n• Design evaluation suites and stop regressions before each release\n• Explain trade-offs to non-technical stakeholders\n\nWhat we look for\n• Strong system design skills\n• Experience deploying models and cutting latency\n• Calm, clear communication with customers',
  notes: [{ name: 'PolicyBot README', text: 'PolicyBot answers questions about insurance policies.\n\nWe split documents by heading, then into 500-token chunks with 50 tokens of overlap. We tried 200 first, but answers lost the exclusions listed further down the page.\n\nRetrieval uses pgvector only. Policy numbers are often missed.\n\nThe test set has 80 questions. I wrote them from the policies, not from real customer chats.' }],
};

export function buildYours({ start, topic, showPath, onGlass, onStudy, say, changed }) {
  const root = $('#yours'), form = $('#y-form'), view = $('#y-plan'), err = $('#y-err'), go = $('#y-go'), box = { resume: $('#y-resume'), job: $('#y-job') }, date = $('#y-date'), list = $('#y-notes');
  let notes = [], run = null;
  // The page's own words are true without Claude. Where Claude is here, say what changes.
  ai.ready().then(on => { if (!on) return;
    $('#y-intro .lead').textContent = 'Add your resume and one job post. You get the topics that matter, and six questions about your own work.';
    $('#y-form .fine').textContent = 'Files are read in your browser. When you press the button, the text goes to Claude on your own account. It’s saved privately for you, and you can delete it any time.'; });

  // --- the form
  const saveDraft = () => { store.draft.set('resume', box.resume.value); store.draft.set('job', box.job.value); store.draft.set('date', date.value); store.draft.set('notes', notes.length ? JSON.stringify(notes) : ''); };
  function fill(d) { box.resume.value = d.resume || ''; box.job.value = d.job || ''; notes = (d.notes || []).map(n => ({ ...n })); date.value = d.date || ''; drawNotes(); }
  function drawNotes() {
    list.replaceChildren(...notes.map((n, i) => { const t = el('textarea', { value: n.text, rows: 4, ariaLabel: 'Notes: ' + n.name, oninput: e => { n.text = e.target.value; saveDraft(); } }); return el('div', { className: 'note' }, el('b', { textContent: n.name }), el('button', { type: 'button', textContent: 'Remove', onclick: () => { notes.splice(i, 1); drawNotes(); saveDraft(); } }), t); }));
  }
  const fail = m => { err.textContent = m || ''; };
  async function take(files, where) {
    fail(''); for (const f of files) { try { const t = await readFile(f); if (where === 'notes') { notes.push({ name: f.name.replace(/\.\w+$/, ''), text: t.slice(0, 20000) }); drawNotes(); } else box[where].value = t.slice(0, 24000); saveDraft(); say(f.name + ' added'); } catch (e) { fail(e.message); } }
  }
  root.querySelectorAll('input[type=file]').forEach(i => { i.onchange = () => { take([...i.files], i.dataset.for); i.value = ''; }; });
  root.querySelectorAll('[data-drop]').forEach(d => { d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); if (e.dataTransfer.files.length) take([...e.dataTransfer.files], d.dataset.drop); }; });
  $('#y-addnote').onclick = () => { notes.push({ name: 'Project ' + (notes.length + 1), text: '' }); drawNotes(); list.lastElementChild.querySelector('textarea').focus(); };
  $('#y-sample').onclick = () => { fill({ ...SAMPLE, date: today(12) }); saveDraft(); fail(''); say('Sample added'); };
  [box.resume, box.job, date].forEach(b => b.addEventListener('input', () => { fail(''); saveDraft(); }));

  form.onsubmit = async e => {
    e.preventDefault(); if (run) { run.abort(); return; }
    const docs = { resume: box.resume.value.trim().slice(0, 24000), job: box.job.value.trim().slice(0, 16000), notes: notes.filter(n => n.text.trim()).slice(0, 6).map(n => ({ name: n.name.slice(0, 60), text: n.text.trim().slice(0, 16000) })) };
    if (docs.resume.length < 80) { fail('Add your resume first. A few lines about your projects is enough.'); return box.resume.focus(); }
    if (docs.job.length < 80) { fail('Paste the job post too, so I know what they’ll ask.'); return box.job.focus(); }
    run = new AbortController(); fail(''); go.textContent = 'Stop'; form.classList.add('busy'); $('#y-wait').hidden = false; say('Reading your resume and the job post');
    let plan = null; const mine = run;
    try { plan = await ai.ready() ? await makePlan(docs, date.value, run.signal) : makeSearchPlan(docs, date.value); if (!plan) fail('I found no AI topics in that job post. Is it the right one?'); }
    catch (x) { if (!mine.signal.aborted) { fail(x.message); if (x.code === 'not_granted') plan = makeSearchPlan(docs, date.value); else offerSearch(docs); } }
    if (mine !== run) return; run = null; go.textContent = 'Build my plan'; form.classList.remove('busy'); $('#y-wait').hidden = true;
    if (plan && !mine.signal.aborted) save(docs, plan);
  };
  function save(docs, plan) { store.setPlan(docs, plan); changed(); draw(); root.scrollTop = 0; $('#p-title').focus({ preventScroll: true }); say('Your plan is ready'); }
  function offerSearch(docs) { err.append(' ', el('button', { type: 'button', className: 'link', textContent: 'Or match by keywords instead', onclick: () => { const p = makeSearchPlan(docs, date.value); if (p) save(docs, p); else fail('I found no AI topics in that job post. Is it the right one?'); } })); }

  // --- the plan
  function draw(edit) {
    const p = store.plan(); form.hidden = !!p && !edit; view.hidden = !p || !!edit; $('#y-cancel').hidden = !p; $('#y-intro').hidden = !!p && !edit; if (!p || edit) return;
    const t = p.role || 'Your interview', left = p.date ? daysTo(p.date) : null, up = nextUp(p), n = p.questions.filter(q => q.state === 'solid').length;
    $('#p-title').textContent = p.company ? `${t}, ${p.company}` : t; $('#p-when').textContent = left == null ? '' : left > 1 ? `${left} days to go` : left === 1 ? 'It’s tomorrow' : left === 0 ? 'It’s today' : 'That date has passed'; $('#p-sum').textContent = p.summary;
    const nx = $('#p-next'); nx.querySelector('h3').textContent = up ? (up.kind === 'due' ? 'Do this next: say it again' : 'Do this next') : 'Nothing due today'; setText(nx.querySelector('p'), up ? up.q.q : n === 6 ? 'All six are solid. Come back when one is due.' : 'Rest helps it stick. The shaky ones come back tomorrow.');
    const rest = p.questions.filter(q => !q.state || (q.due && q.due <= today())); nx.querySelector('.row').replaceChildren(...(up ? [el('button', { type: 'button', className: 'pill light', textContent: 'Just this one', onclick: () => start([up.q.id]) }), rest.length > 1 ? el('button', { type: 'button', className: 'pill ghost', textContent: `All ${rest.length}`, onclick: () => start(rest.map(q => q.id)) }) : null].filter(Boolean) : []));
    $('#p-groups').replaceChildren(...Object.entries(GROUPS).map(([g, [name, note]]) => { const ts = p.topics.filter(x => x.group === g); return ts.length ? el('section', {}, el('h3', { textContent: name }), el('p', { className: 'sub', textContent: note }), el('ul', {}, ...ts.map(x => el('li', {}, x.id ? el('button', { type: 'button', className: 'link', textContent: x.name, title: 'Open on the map', onclick: () => topic(x.id) }) : el('b', { textContent: x.name }), el('span', { textContent: x.why }), x.quote ? el('q', { textContent: x.quote, title: 'From ' + FROM[x.from] }) : null)))) : null; }).filter(Boolean));
    $('#p-qs').replaceChildren(...p.questions.map(q => el('li', {}, el('div', {}, (b => (setText(b, q.q), b))(el('b')), el('span', { textContent: q.label + (q.from ? ', from ' + FROM[q.from] : '') })), el('i', { className: q.state || 'new', textContent: q.state ? VERDICT[q.state] + (q.due && q.due > today() ? `, again in ${daysTo(q.due)} ${daysTo(q.due) === 1 ? 'day' : 'days'}` : ', due now') : 'New' }), el('button', { type: 'button', className: 'pill', textContent: q.state ? 'Try again' : 'Practise', ariaLabel: (q.state ? 'Try again: ' : 'Practise: ') + q.q, onclick: () => start([q.id]) }))));
    $('#p-path').hidden = $('#p-study').hidden = !p.topics.some(x => x.id); $('#p-del').textContent = 'Delete my resume and plan'; $('#p-del').dataset.sure = '';
  }
  $('#p-path').onclick = () => showPath(store.plan().topics.map(x => x.id).filter(Boolean)); $('#p-glass').onclick = onGlass; $('#p-study').onclick = onStudy;
  $('#p-edit').onclick = () => { fill({ ...store.docs(), date: store.plan().date }); draw(true); root.scrollTop = 0; box.resume.focus({ preventScroll: true }); }; $('#y-cancel').onclick = () => { run?.abort(); draw(); };
  $('#p-del').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again to delete for good'; return; } store.forget(); fill({}); changed(); draw(); say('Deleted'); root.scrollTop = 0; };
  let n = []; try { n = JSON.parse(store.draft.get('notes') || '[]'); } catch { } fill({ resume: store.draft.get('resume'), job: store.draft.get('job'), date: store.draft.get('date'), notes: n }); draw();
  return { root, draw };
}
