// Read a resume or a notes file in the browser. Nothing is uploaded.
const clean = s => s.replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();

async function pdf(buf) {
  const lib = await import('../vendor/pdf.js'); lib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.js', import.meta.url).href;
  const task = lib.getDocument({ data: buf, isEvalSupported: false }), doc = await task.promise, pages = [];
  for (let p = 1; p <= Math.min(doc.numPages, 12); p++) {
    const { items } = await (await doc.getPage(p)).getTextContent(); let out = '', y = null, h = 10;
    for (const it of items) { if (typeof it.str !== 'string') continue; const ny = it.transform[5]; if (y !== null && Math.abs(ny - y) > h * .4) out += Math.abs(ny - y) > h * 1.9 ? '\n\n' : '\n'; else if (out && !/\s$/.test(out) && it.str && !/^\s/.test(it.str) && it.hasEOL === false && it.width && out.length) out += ''; out += it.str; if (it.str.trim()) { y = ny; h = it.height || h; } }
    pages.push(out);
  }
  task.destroy(); return pages.join('\n\n');
}
async function docx(buf) {
  const { unzipSync, strFromU8 } = await import('../vendor/unzip.js'), z = unzipSync(new Uint8Array(buf), { filter: f => f.name === 'word/document.xml' && f.originalSize < 2e7 }), xml = z['word/document.xml']; if (!xml) throw new Error('empty');
  const d = new DOMParser().parseFromString(strFromU8(xml), 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  return [...d.getElementsByTagNameNS(W, 'p')].map(p => [...p.getElementsByTagNameNS(W, '*')].map(n => n.localName === 't' ? n.textContent : n.localName === 'tab' && n.parentNode.localName === 'r' ? ' ' : n.localName === 'br' ? '\n' : '').join('')).join('\n');
}
export async function readFile(file) {
  if (file.size > 12e6) throw new Error('That file is over 12 MB. Paste the text instead.');
  const n = file.name.toLowerCase(); let t;
  try { t = n.endsWith('.pdf') ? await pdf(await file.arrayBuffer()) : n.endsWith('.docx') ? await docx(await file.arrayBuffer()) : /\.(txt|md|markdown|text)$/.test(n) ? await file.text() : null; }
  catch (e) { console.warn(e); throw new Error('I couldn’t open that file. Paste the text instead.'); }
  if (t === null) throw new Error('Use a PDF, Word (.docx), text or Markdown file.');
  t = clean(t); if (t.length < 40) throw new Error('I found no text in that file. It may be a scan. Paste the text instead.'); return t;
}
