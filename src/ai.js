// Asks Claude through the page, on the visitor's own account. Outside claude.ai there is no Claude,
// so everything that uses this file also has a version that works without it.
let sample = null;
const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
const asked = Promise.resolve(window.claude?.use?.('sample')).then(s => (sample = s || null)).catch(() => null);
export const ready = async () => { if (!sample) await wait(asked, 9000); return !!sample; };
export const now = () => !!sample;

const SAY = { not_granted: 'Claude isn’t allowed on this page, so I’ll carry on without it.', rate_limited: 'Claude is busy, or you’ve reached your limit for now. Nothing you typed is lost. Try again in a few minutes.' };
export async function askJson(prompt, { tier = 'default', signal } = {}) {
  if (!await ready()) throw Object.assign(new Error('Claude isn’t available here.'), { code: 'none' });
  try { return await sample.json(prompt, { modelTier: tier, signal, cache: false }); }
  catch (e) { if (e?.code === 'not_granted') sample = null; throw Object.assign(new Error(SAY[e?.code] || 'No usable answer came back. Nothing you typed is lost. Try again.'), { code: e?.code || 'failed' }); }
}
