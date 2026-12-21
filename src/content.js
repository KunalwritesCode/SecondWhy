// All wording and colours live here. Edit this file without touching the 3D code.
// In titles, *X* sets that letter in the script face.

export const COLORS = {
  white: '#FCFCFC', mint: '#E4FBEF', sage: '#CCE2D6', living: '#7BE88A', leaf: '#1A6E48',
  pine: '#1C4839', night: '#10220F', slate: '#5F7D7D', ink: '#1F1D1E', gold: '#F5CD73', petal: '#F6C9D3',
};

export const TITLES = { open: '*Y*ou studied it.', ask: ['Can you *e*xplain it?', 'Can you|*e*xplain it?'], end: ['*I*nterview', '*c*racked'] };

// Shown one by one while the visitor holds.
export const QUESTIONS = [null, 'Why *R*AG?', 'Why 500 tok*e*ns?', 'Why not *f*ine-tune?', 'But *w*hy?'];

// Sample questions written for this preview.
export const TILES = [
  {
    id: 'case', label: 'Case breakdown',
    q: 'A hospital wants AI to cut discharge delays. Where do you start?',
    covers: [
      'Ask what "delay" means and which number has to move',
      'Find who feels it: ward staff, pharmacy, transport, patients',
      'Map the data: what exists, who owns it, how fresh it is',
      'Propose one thin version for one ward before anything bigger',
    ],
    why: 'Why start with that ward, and not the whole hospital?',
    src: { name: 'FDE interview guide, Aced', url: 'https://www.aced.io/blog/forward-deployed-engineer-interview-the-definitive-2026-guide-fde', note: 'Free to read' },
  },
  {
    id: 'roleplay', label: 'Customer role-play',
    q: 'The pilot is live and the client says it is wrong half the time. What do you say?',
    covers: [
      'Agree with what is true before you defend anything',
      'Ask for three real examples of "wrong"',
      'Separate wrong answers from answers they did not expect',
      'Offer two options with a cost for each, and a date',
    ],
    why: 'Why should they trust the next version?',
    src: { name: 'Errors + Graceful Failure, Google PAIR', url: 'https://pair.withgoogle.com/chapter/errors-failing/', note: 'Free to read' },
  },
  {
    id: 'system', label: 'System design',
    q: 'Design document search for 5,000 staff who can’t all see the same files.',
    covers: [
      'Pin down users, file count, update rate and response time',
      'Check permissions before ranking, not after',
      'Sketch the path: ingest, index, retrieve, answer, log',
      'Name the first bottleneck and what you would do about it',
    ],
    why: 'Why filter permissions at search time and not in the prompt?',
    src: { name: 'The System Design Primer, GitHub', url: 'https://github.com/donnemartin/system-design-primer', note: 'Free, open source' },
  },
  {
    id: 'rag', label: 'RAG',
    q: 'Your README says you used a chunk size of 500. Why?',
    covers: [
      'Say what the documents look like, since that drives the size',
      'Too small loses meaning, too large buries the answer',
      'Check it fits the embedding model’s token limit',
      'Show the test set you compared sizes on',
    ],
    why: 'Why trust that test set?',
    src: { name: 'Advanced RAG, Hugging Face Cookbook', url: 'https://huggingface.co/learn/cookbook/en/advanced_rag', note: 'Free, with runnable code' },
  },
  {
    id: 'integrate', label: 'Integrations',
    q: 'Their CRM times out on 1 call in 20. What does your agent do?',
    covers: [
      'Set a timeout on every call, based on real latency',
      'Retry only what is safe to repeat',
      'Back off between tries, with some randomness',
      'Tell the user what did and did not happen',
    ],
    why: 'Why is it safe to retry a call that creates a record?',
    src: { name: 'Timeouts, retries and backoff, AWS', url: 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter', note: 'Free to read' },
  },
  {
    id: 'tradeoff', label: 'Trade-offs',
    q: 'Why did you build an agent here, and not a simple workflow?',
    covers: [
      'Say what the simplest version was and where it failed',
      'Use a workflow when the steps are known in advance',
      'Use an agent when the path changes from case to case',
      'Put a number on the extra cost and delay',
    ],
    why: 'Why is that failure rate acceptable to this client?',
    src: { name: 'Building effective AI agents, Anthropic', url: 'https://www.anthropic.com/engineering/building-effective-agents', note: 'Free to read' },
  },
];
