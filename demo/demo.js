// The search part of GST RAG, running inside the visitor's browser. Nothing typed here leaves the device.
const $ = id => document.getElementById(id), say = t => { $('demo-say').textContent = t; };
const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1', ASK = 'Represent this sentence for searching relevant passages: ', DIM = 384;
let embed, data, vec, starting;

async function start() {
  say('Downloading the model to your browser. This happens only once.');
  const { pipeline, env } = await import(LIB);
  env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = new URL('./', import.meta.url).href;
  const [d, v, e] = await Promise.all([
    fetch(new URL('faqs.json', import.meta.url)).then(r => r.json()),
    fetch(new URL('vectors.bin', import.meta.url)).then(r => r.arrayBuffer()),
    pipeline('feature-extraction', 'bge-small-gst', { dtype: 'q8', progress_callback: p => { if (p.status === 'progress' && p.total > 5e6) $('demo-bar').style.width = p.progress + '%'; } }),
  ]);
  data = d; vec = new Int8Array(v); embed = e; $('demo-bar').parentElement.hidden = true;
}

async function search(text) {
  const out = await embed(ASK + text, { pooling: 'cls', normalize: true }), q = out.data, n = data.items.length;
  const score = k => { let s = 0; for (let i = 0; i < DIM; i++) s += q[i] * vec[k * DIM + i]; return s * data.scale; };
  return data.items.map((it, i) => ({ ...it, score: Math.max(score(i), score(n + i)) })).sort((a, b) => b.score - a.score).slice(0, 3);
}

function show(hits, ms) {
  const box = $('demo-out'); box.replaceChildren();
  if (hits[0].score < data.cut) { say("I don't know. The GST FAQs don't seem to cover this, so I won't guess."); return; }
  say(`Searched ${data.items.length} FAQs on your device in ${Math.max(1, Math.round(ms))} ms. Best match first:`);
  hits.forEach((h, i) => {
    const li = document.createElement('li'), b = document.createElement('strong'), a = document.createElement('a'), s = data.sources[h.s];
    b.textContent = h.q || `GST FAQ number ${h.n}`; a.href = `${s.u}#page=${h.p}`; a.target = '_blank'; a.rel = 'noopener'; a.className = 'more';
    a.textContent = `Read the official answer: ${s.t}, page ${h.p}`;
    if (i === 0) li.className = 'best';
    li.append(b, a); box.append(li);
  });
}

async function run(text) {
  if (!text) { $('demo-q').focus(); return; }
  $('demo-q').value = text; $('demo-go').disabled = true; $('demo-out').replaceChildren();
  try {
    if (!embed) { $('demo-bar').parentElement.hidden = false; await (starting ||= start()); }
    say('Searching...');
    const t = performance.now(), hits = await search(text); show(hits, performance.now() - t);
  } catch (e) {
    starting = undefined; $('demo-bar').parentElement.hidden = true; console.warn(e);
    say('The demo could not load here. Check your connection and press Ask again, or see the code on GitHub.');
  }
  $('demo-go').disabled = false;
}

$('demo-form').addEventListener('submit', e => { e.preventDefault(); run($('demo-q').value.trim()); });
document.querySelectorAll('#demo .chip').forEach(b => b.addEventListener('click', () => run(b.textContent)));
