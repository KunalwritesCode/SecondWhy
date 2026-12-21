// Small keyword search (BM25) that runs in the page. It does two jobs:
// match a job post to topics on the map, and find the lines of your own documents that a question or an answer is about.
import { TOPICS, LINKS } from './map-data.js';
import { ROLES } from './content.js';

const STOP = new Set('a an and are as at be been by can do for from has have how if in into is it its of on or our so such that the their them they this to up us use used using was we what when which who will with you your not no than then more most very all any each other out over also must should would could about across'.split(' '));
export const words = s => (s || '').toLowerCase().replace(/[’']/g, '').replace(/c\+\+/g, 'cpp').match(/[a-z0-9]+/g) || [];
export function stem(w) { // enough to join "evaluating", "evaluation" and "evaluate"
  if (w.length < 5) return w.replace(/s$/, m => w.endsWith('ss') ? 's' : '');
  return w.replace(/isation/, 'ization').replace(/(ization|izations|izing|ized|izer|izers|ise|ize)$/, 'iz').replace(/ies$/, 'y').replace(/(ations|ation|ating|ated|ators|ator|ate|ates)$/, 'at').replace(/(ments|ment)$/, '').replace(/(ings|ing|edly|ed|ers|er|es|s|ly)$/, '').replace(/(.)\1$/, '$1');
}
export const terms = s => words(s).filter(w => !STOP.has(w) && w.length > 1).map(stem);

export class Index {
  constructor(docs, { k1 = 1.3, b = .6 } = {}) { // docs: [{ id, text, boost? }], boost words count extra
    this.k1 = k1; this.b = b; this.docs = docs.map(d => { const tf = new Map(); let n = 0; const add = (s, w) => { for (const t of terms(s)) { tf.set(t, (tf.get(t) || 0) + w); n += w; } }; add(d.text, 1); if (d.boost) add(d.boost, 3); return { ...d, tf, n }; });
    this.avg = this.docs.reduce((s, d) => s + d.n, 0) / (this.docs.length || 1); this.df = new Map(); this.docs.forEach(d => { for (const t of d.tf.keys()) this.df.set(t, (this.df.get(t) || 0) + 1); });
  }
  idf(t) { const n = this.df.get(t) || 0; return n ? Math.log(1 + (this.docs.length - n + .5) / (n + .5)) : 0; }
  search(q, k = 5) {
    const qs = [...new Set(terms(q))];
    return this.docs.map(d => { let s = 0; const hits = []; for (const t of qs) { const f = d.tf.get(t); if (!f) continue; hits.push(t); s += this.idf(t) * f * (this.k1 + 1) / (f + this.k1 * (1 - this.b + this.b * d.n / this.avg)); } return { id: d.id, doc: d, score: s, hits }; }).filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
  }
}

const covers = Object.fromEntries(ROLES.flatMap(r => r.tiles).map(t => [t.id, [t.q, t.why, ...t.covers].join(' ')]));
export const topicDocs = mode => TOPICS.filter(t => t.g !== 'roles').map(t => ({ id: t.id, boost: mode === 'names' ? '' : t.name + ' ' + (mode === 'full' ? ALIASES[t.id] || '' : ''), text: mode === 'names' ? t.name : [t.name, t.is, t.q, t.why, covers[t.id] || '', ...LINKS.filter(l => l[1] === t.id).map(l => l[2])].join(' ') }));
// Words job posts use for each topic. Adjusted on the tuning set in evals/, never on the hidden one.
export const ALIASES = {
  linalg: 'vectors matrices matrix tensors', prob: 'bayesian distributions uncertainty', calc: 'calculus gradient chain rule', stats: 'statistical significance a/b testing ab experiments experimentation confidence variance sample',
  gd: 'optimiser optimizer adam sgd learning rate schedule convergence loss', split: 'data leakage validation set cross validation holdout', overfit: 'regularisation regularization dropout early stopping generalisation generalization memorise', metrics: 'f1 accuracy recall precision roc auc classification classifier confusion matrix',
  nn: 'pytorch tensorflow jax neural deep learning layers mlp', backprop: 'autograd gradients chain rule', embed: 'embedding sentence similarity representation semantic',
  tokens: 'tokenizer tokenization context window long context', attention: 'self-attention multi-head query key value', transformer: 'transformers gpt bert llm architecture encoder decoder', prompting: 'prompt prompts few-shot system prompt instruction chain of thought', finetune: 'fine-tune finetuning lora qlora peft sft rlhf dpo domain adaptation post-training',
  vector: 'vector database pinecone weaviate qdrant pgvector faiss milvus elasticsearch opensearch nearest neighbour hybrid search rerank', rag: 'retrieval-augmented generation retrieval augmented rag knowledge base chatbot question answering documents grounding chunking', tools: 'function calling mcp tool use structured output json schema plugins', agents: 'agent agentic langgraph langchain crewai autonomous multi-step orchestration planning', system: 'architecture architect scalable scale backend distributed microservices infrastructure reliability', integrate: 'integration integrations api apis rest webhook crm salesforce third-party retries timeouts legacy enterprise systems', serving: 'deploy deployment inference latency throughput gpu vllm tensorrt quantisation quantization batching kubernetes docker mlops',
  testset: 'evaluation dataset benchmark golden dataset eval suite evals test cases ground truth', errors: 'failure failures root cause analysis debugging hallucination hallucinations failure modes traces logs', rubric: 'annotation guidelines scoring criteria labelling labeling instructions quality standards', judge: 'llm-as-a-judge judges grader graders autograder automated grading model-graded', agree: 'inter-annotator inter-rater agreement kappa raters annotators human evaluation', regress: 'regression regressions release ci cd monitoring quality gate',
  case: 'ambiguous ambiguity scope scoping discovery requirements problem solving', roleplay: 'customer client stakeholder stakeholders non-technical communication customer-facing present', tradeoff: 'trade-off tradeoffs decisions cost versus quality judgement', projects: 'portfolio shipped ship built production end-to-end ownership track record',
};
let topics;
export const findTopics = (text, k = 5) => (topics ||= new Index(topicDocs('full'))).search(text, k);
// True when a line uses one of the topic's own words, not just a word from its description.
const VAGUE = new Set(terms('call calls ai ml model models system systems tool tools test tests set data sample design engineer team work product build built language search answer question context release quality tests docker python deploy production customer client decisions present problem solving scale')), own = {};
export const names = (id, hits) => { own[id] ||= new Set(terms(TOPICS.find(t => t.id === id).name + ' ' + ALIASES[id]).filter(t => !VAGUE.has(t))); const full = terms(TOPICS.find(t => t.id === id).name).every(t => hits.includes(t)); return hits.filter(h => own[id].has(h)).length + (full ? 3 : 0); };
