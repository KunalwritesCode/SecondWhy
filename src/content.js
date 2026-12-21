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
const FDE = [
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

const AIML = [
  {
    id: 'backprop', label: 'Backprop',
    q: 'Explain backprop to me without any equations.',
    covers: [
      'The network guesses, and we measure how wrong it was',
      'That error is passed back, layer by layer',
      'Each weight learns how much of the blame is its own',
      'Then every weight takes a small step to reduce it',
    ],
    why: 'Why do gradients vanish in deep networks?',
    src: { name: 'Neural Networks: Zero to Hero, Karpathy', url: 'https://karpathy.ai/zero-to-hero.html', note: 'Free videos' },
  },
  {
    id: 'attention', label: 'Attention',
    q: 'What do query, key and value mean in attention?',
    covers: [
      'Query: what this word is looking for',
      'Key: what each other word offers',
      'Value: what it passes on when they match',
      'The scores decide how much of each value to mix in',
    ],
    why: 'Why divide by the square root of the size?',
    src: { name: 'The Illustrated Transformer, Jay Alammar', url: 'https://jalammar.github.io/illustrated-transformer/', note: 'Free to read' },
  },
  {
    id: 'finetune', label: 'Fine-tuning',
    q: 'You have 300 examples. Fine-tune, or keep prompting?',
    covers: [
      'Start with the best prompt and a score to beat',
      'Fine-tune for style or format, not for new facts',
      'Watch for memorising with so few examples',
      'Compare both on data neither has seen',
    ],
    why: 'Why does LoRA train so few weights and still work?',
    src: { name: 'LoRA paper, arXiv', url: 'https://arxiv.org/abs/2106.09685', note: 'Free paper' },
  },
  {
    id: 'overfit', label: 'Overfitting',
    q: 'Training score is 98%. Test score is 71%. What happened?',
    covers: [
      'Say what the gap means: it memorised',
      'Check the split first: is anything leaking or different?',
      'Try more data, a simpler model, or stopping earlier',
      'Change one thing at a time and measure again',
    ],
    why: 'Why does stopping early help?',
    src: { name: 'Machine Learning Crash Course, Google', url: 'https://developers.google.com/machine-learning/crash-course', note: 'Free course' },
  },
  {
    id: 'embed', label: 'Embeddings',
    q: 'How would you find similar support tickets?',
    covers: [
      'Turn each ticket into a vector that holds its meaning',
      'Compare vectors by angle, not by exact words',
      'Test on pairs that people marked as similar',
      'Say where it fails: product codes, negation, rare terms',
    ],
    why: 'Why might two opposite tickets land close together?',
    src: { name: 'Machine Learning Crash Course, Google', url: 'https://developers.google.com/machine-learning/crash-course', note: 'Free course' },
  },
  {
    id: 'serving', label: 'Serving models',
    q: 'Your model takes 6 seconds to reply. Make it feel fast.',
    covers: [
      'Find out where the time goes before changing anything',
      'Stream the reply so the first word arrives early',
      'Batch requests and reuse repeated prompt text',
      'Try a smaller model and prove quality held',
    ],
    why: 'Why can batching make one user wait longer?',
    src: { name: 'vLLM documentation', url: 'https://docs.vllm.ai/en/latest/', note: 'Free docs' },
  },
];

const EVALS = [
  {
    id: 'testset', label: 'Test sets',
    q: 'You have 50 test cases. Where did they come from?',
    covers: [
      'Start from real user requests, not invented ones',
      'Cover the common cases and the painful ones',
      'Write the expected answer before seeing the model’s',
      'Keep some hidden, and never tune on those',
    ],
    why: 'Why are 50 enough, or not enough?',
    src: { name: 'Your AI Product Needs Evals, Hamel Husain', url: 'https://hamel.dev/blog/posts/evals/', note: 'Free to read' },
  },
  {
    id: 'rubric', label: 'Rubrics',
    q: 'Write a rule for scoring a helpful reply.',
    covers: [
      'Say what a pass looks like in one sentence',
      'List what makes it fail, with an example of each',
      'Use pass or fail before you try a scale',
      'Test the rule on ten replies with a second person',
    ],
    why: 'Why pass or fail, and not 1 to 5?',
    src: { name: 'Using LLM-as-a-Judge, Hamel Husain', url: 'https://hamel.dev/blog/posts/llm-judge/', note: 'Free to read' },
  },
  {
    id: 'judge', label: 'LLM judges',
    q: 'You used a model to grade a model. Why should I trust it?',
    covers: [
      'Compare it with labels from a person who knows the domain',
      'Report false passes and false fails separately',
      'Check known biases: position, length, its own style',
      'Recheck whenever the judge or the task changes',
    ],
    why: 'Why might it prefer longer answers?',
    src: { name: 'Judging LLM-as-a-Judge, arXiv', url: 'https://arxiv.org/abs/2306.05685', note: 'Free paper' },
  },
  {
    id: 'agree', label: 'Human agreement',
    q: 'Two raters agree 85% of the time. Is that good?',
    covers: [
      'Ask how often they would agree by luck',
      'Use kappa, which takes that luck out',
      'Read the cases where they disagreed',
      'Fix the rule before blaming the raters',
    ],
    why: 'Why can 85% be a bad result?',
    src: { name: 'Metrics and scoring, scikit-learn', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html', note: 'Free docs' },
  },
  {
    id: 'errors', label: 'Error analysis',
    q: 'Your bot fails 1 time in 5. What do you fix first?',
    covers: [
      'Read the failures one by one before counting',
      'Group them and name each group',
      'Rank by how often and how harmful',
      'Fix one group, then measure again',
    ],
    why: 'Why that group, and not the biggest one?',
    src: { name: 'Your AI Product Needs Evals, Hamel Husain', url: 'https://hamel.dev/blog/posts/evals/', note: 'Free to read' },
  },
  {
    id: 'regress', label: 'Regression checks',
    q: 'The new prompt scores 2 points higher. Do we ship it?',
    covers: [
      'Look case by case, not only at the average',
      'List what got worse, and who it hurts',
      'Ask whether 2 points is more than noise',
      'Ship behind a check that can roll it back',
    ],
    why: 'Why can a better average be a worse product?',
    src: { name: 'Your AI Product Needs Evals, Hamel Husain', url: 'https://hamel.dev/blog/posts/evals/', note: 'Free to read' },
  },
];

export const ROLES = [
  { id: 'fde', name: 'FDE', full: 'Forward deployed engineer', tiles: FDE },
  { id: 'aiml', name: 'AI/ML', full: 'AI/ML engineer', tiles: AIML },
  { id: 'evals', name: 'Evals', full: 'Evals engineer', tiles: EVALS },
];
