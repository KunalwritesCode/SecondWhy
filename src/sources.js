// Free places to learn. Every link was opened and checked on the date below.
export const CHECKED = '22 December 2026';
// cert: 'free' (free certificate), 'none' (free to learn, no free certificate), 'paid' (learning is free, certificate costs)
const S = (id, name, by, url, what, level, cert, note) => ({ id, name, by, url, what, level, cert, note });
export const SOURCES = [
  S('hf-agents', 'AI Agents Course', 'Hugging Face', 'https://huggingface.co/learn/agents-course/unit0/introduction', 'Build agents with real frameworks, from first tool call to a final challenge.', 'Intermediate', 'free', 'Free certificate, no deadline'),
  S('hf-mcp', 'MCP Course', 'Hugging Face', 'https://huggingface.co/learn/mcp-course/unit0/introduction', 'Connect models to tools and data through the Model Context Protocol.', 'Intermediate', 'free', 'Free certificate after Units 1 to 3'),
  S('cs50ai', 'CS50’s Introduction to AI with Python', 'Harvard', 'https://cs50.harvard.edu/ai/', 'Search, probability, learning and language, with a project for each.', 'Beginner', 'free', 'Free certificate at 70% on every project'),
  S('anthropic', 'Anthropic Academy', 'Anthropic', 'https://anthropic.skilljar.com/', 'Short courses on the Claude API, tool use, MCP and AI fluency.', 'Beginner', 'free', 'Free certificates, email signup'),
  S('kaggle', 'Kaggle Learn', 'Kaggle', 'https://www.kaggle.com/learn', 'Bite-size Python, pandas and machine learning in the browser.', 'Beginner', 'free', 'Free certificate per course'),
  S('fcc', 'Machine Learning with Python', 'freeCodeCamp', 'https://www.freecodecamp.org/learn/machine-learning-with-python/', 'TensorFlow and neural networks, proved with five projects.', 'Intermediate', 'free', 'Free certification after five projects'),
  S('hf-llm', 'LLM Course', 'Hugging Face', 'https://huggingface.co/learn/llm-course/chapter1/1', 'Transformers, tokenizers, datasets and fine-tuning, chapter by chapter.', 'Intermediate', 'none', 'No certificate yet'),
  S('fastai', 'Practical Deep Learning for Coders', 'fast.ai', 'https://course.fast.ai/', 'Train useful models from lesson one, theory after.', 'Intermediate', 'none', 'Needs about a year of coding'),
  S('mlcc', 'Machine Learning Crash Course', 'Google', 'https://developers.google.com/machine-learning/crash-course', 'Regression to embeddings and LLMs, with interactive exercises.', 'Beginner', 'none', 'Go at your own pace'),
  S('3b1b-la', 'Essence of linear algebra', '3Blue1Brown', 'https://www.3blue1brown.com/lessons/vectors', 'What vectors and matrices do, drawn so you can see it.', 'Beginner', 'none', 'Video lessons'),
  S('3b1b-nn', 'Neural networks', '3Blue1Brown', 'https://www.3blue1brown.com/topics/neural-networks', 'Gradient descent, backprop, transformers and attention, animated.', 'Beginner', 'none', 'Video lessons'),
  S('seeing', 'Seeing Theory', 'Brown University', 'https://seeing-theory.brown.edu/', 'Probability and statistics you can poke at and watch change.', 'Beginner', 'none', 'Interactive pages'),
  S('zero2hero', 'Neural Networks: Zero to Hero', 'Andrej Karpathy', 'https://karpathy.ai/zero-to-hero.html', 'Write backprop, then a small GPT, from an empty file.', 'Advanced', 'none', 'Long videos, worth it'),
  S('illustrated', 'The Illustrated Transformer', 'Jay Alammar', 'https://jalammar.github.io/illustrated-transformer/', 'The clearest picture-by-picture walk through attention.', 'Intermediate', 'none', 'One long read'),
  S('attn-paper', 'Attention Is All You Need', 'Vaswani et al.', 'https://arxiv.org/abs/1706.03762', 'The paper that introduced the transformer.', 'Advanced', 'none', 'Research paper'),
  S('lora', 'LoRA', 'Hu et al.', 'https://arxiv.org/abs/2106.09685', 'Fine-tune a large model by training a tiny part of it.', 'Advanced', 'none', 'Research paper'),
  S('hf-rag', 'Advanced RAG', 'Hugging Face Cookbook', 'https://huggingface.co/learn/cookbook/en/advanced_rag', 'Chunking, embedding, retrieval and reranking with runnable code.', 'Intermediate', 'none', 'Notebook'),
  S('agents-post', 'Building effective AI agents', 'Anthropic', 'https://www.anthropic.com/engineering/building-effective-agents', 'When a workflow is enough, and when an agent earns its cost.', 'Intermediate', 'none', 'One read'),
  S('primer', 'The System Design Primer', 'Donne Martin', 'https://github.com/donnemartin/system-design-primer', 'The standard way to work through a design interview.', 'Intermediate', 'none', 'Open source'),
  S('aws', 'Timeouts, retries and backoff', 'AWS', 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter', 'How to call an unreliable service without making it worse.', 'Intermediate', 'none', 'One read'),
  S('vllm', 'vLLM documentation', 'vLLM', 'https://docs.vllm.ai/en/latest/', 'How batching and memory tricks make model serving fast.', 'Advanced', 'none', 'Docs'),
  S('hamel-evals', 'Your AI Product Needs Evals', 'Hamel Husain', 'https://hamel.dev/blog/posts/evals/', 'Three levels of evals, and why reading your logs comes first.', 'Intermediate', 'none', 'One read'),
  S('hamel-judge', 'Using LLM-as-a-Judge', 'Hamel Husain', 'https://hamel.dev/blog/posts/llm-judge/', 'Pass or fail, written critiques, and one expert to agree with.', 'Intermediate', 'none', 'One read'),
  S('judge-paper', 'Judging LLM-as-a-Judge', 'Zheng et al.', 'https://arxiv.org/abs/2306.05685', 'How well models grade models, and the biases to expect.', 'Advanced', 'none', 'Research paper'),
  S('sklearn', 'Metrics and scoring', 'scikit-learn', 'https://scikit-learn.org/stable/modules/model_evaluation.html', 'Precision, recall, F1 and Cohen’s kappa with small examples.', 'Intermediate', 'none', 'Docs'),
  S('pair', 'Errors + Graceful Failure', 'Google PAIR', 'https://pair.withgoogle.com/chapter/errors-failing/', 'What people count as an error, and how to help them past it.', 'Beginner', 'none', 'One chapter'),
  S('fde', 'Forward deployed engineer interview guide', 'Aced', 'https://www.aced.io/blog/forward-deployed-engineer-interview-the-definitive-2026-guide-fde', 'Each round of an FDE loop, with the case and role-play in detail.', 'Intermediate', 'none', 'One long read'),
];
export const source = id => SOURCES.find(s => s.id === id);
