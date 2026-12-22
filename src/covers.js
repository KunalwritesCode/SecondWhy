// What a strong answer covers, for the topics that have no glass tile of their own.
import { ROLES } from './content.js';
const MORE = {
  linalg: ['It turns one vector into another: stretched, turned or squashed', 'Each output number is a weighted sum of the inputs', 'A picture, or a 2 by 2 example you can say out loud', 'In a network, one matrix holds a whole layer’s weights'],
  prob: ['Likely is about how sure you are. True is about the world', 'If you say 90% often enough, you should be wrong 1 time in 10', 'A model scores every possible next token, then one is picked', 'So a fluent, confident answer can still be false'],
  calc: ['It says how much the error changes when you nudge each weight', 'It points the way the error grows fastest', 'So you step the opposite way', 'It only holds close by, so the steps stay small'],
  stats: ['Ask how many examples are behind each score', 'With 50 examples, 3 points is one or two answers', 'Give a range: at 50 examples it is roughly 10 points each way', 'Compare both versions on the same examples and count what changed'],
  gd: ['Each step moves the weights a little, against the gradient', 'Too high, and it overshoots, bounces or blows up', 'Too low, and it crawls', 'You can’t see the lowest point, only the slope where you stand'],
  split: ['A score on data it learned from only shows memory', 'Train to learn, validate to choose, test once at the end', 'Every time you tune on the test set, you fit to it a little', 'Watch for leaks, such as the same person on both sides'],
  metrics: ['Precision: of what you flagged, how much was right', 'Recall: of the real cases, how many you found', 'A screen leans to recall, because a missed case costs the most', 'If 1 in 100 is ill, saying “healthy” every time is 99% accurate'],
  nn: ['Each layer takes weighted sums, then bends the result', 'Hidden layers find useful in-between patterns you didn’t name', 'Later layers combine the simple patterns from earlier ones', 'Without the bend, many layers collapse into one'],
  tokens: ['Models read tokens, which are pieces of words', 'Languages the tokenizer saw less of break into more pieces', 'You pay per token, and long inputs are slower', 'Details buried in a long context are easier to miss'],
  transformer: ['Attention lets every token gather from the others', 'Then a small network works on each token by itself', 'Skip connections and normalisation keep training stable', 'Tokens are handled at once, so training runs in parallel'],
  prompting: ['Read the 2 failures before you change a word', 'Add the missing context, or one example of the hard case', 'Change one thing at a time and rerun the same cases', 'If it lacks facts or needs a firm rule, use retrieval or code'],
  vector: ['Vectors find the same meaning in different words', 'Keywords win on exact things: codes, names, policy numbers', 'Run both, merge the lists, then rerank the top results', 'Check it with recall on real questions'],
  tools: ['Few tools, with clear names that don’t overlap', 'Check the arguments against a schema before running anything', 'Ask a person before anything that can’t be undone', 'Send back clear errors, so it can correct itself'],
  agents: ['If you can list the steps in advance, use a workflow', 'An agent earns its place when the path depends on what it finds', 'Set limits on steps, spend and what it may touch', 'Say what a failure costs and who catches it'],
  projects: ['One real failure, named plainly', 'How you found it: a log, a test or a user', 'What you changed, with the number before and after', 'What that number does not prove'],
};
export const COVERS = { ...MORE, ...Object.fromEntries(ROLES.flatMap(r => r.tiles).map(t => [t.id, t.covers])) };
