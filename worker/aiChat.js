// POST /api/ai-chat — the book assistant. Runs in the Cloudflare Worker
// (worker/index.js); keys come from the Worker's secrets (`env`).
import { checkRateLimit, getClientIp } from '../src/lib/rateLimit.js';
import { rankPsma } from '../src/lib/psmaRank.js';

const MAX_QUESTION_LEN = 600;
const MAX_HISTORY_TURNS = 6;      // previous messages sent along for context
const MAX_HISTORY_CHARS = 1500;   // per previous message

// Short, single-line text field from the client (book title, subject, level).
function cleanField(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

// Previous turns of this conversation, so follow-up questions keep their context.
function cleanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const m of raw.slice(-MAX_HISTORY_TURNS)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    if (typeof m.text !== 'string' || !m.text.trim()) continue;
    out.push({ role: m.role, text: m.text.trim().slice(0, MAX_HISTORY_CHARS) });
  }
  return out;
}

// Loads the ΨΜΑ list for ONE book from its own small file (/psma/<id>.json,
// written by scripts/prepareStatic.cjs) instead of holding the full 4 MB set.
async function loadPsmaShard(env, bitstreamId) {
  if (!bitstreamId || !/^\d{1,8}$/.test(String(bitstreamId))) return [];
  try {
    const res = await env.ASSETS.fetch(`https://assets.local/psma/${bitstreamId}.json`);
    return res.ok ? await res.json() : [];
  } catch {
    return []; // no file for this book — degrade gracefully
  }
}

function bad(msg, status = 400, extra = {}) {
  return Response.json({ error: msg }, { status, headers: extra });
}

// Safety net: strip any URLs the model may still emit inside the answer body.
function stripUrls(text) {
  if (!text) return text;
  return String(text)
    .replace(/\s*[—–-]?\s*https?:\/\/\S+/gi, '') // "— https://..." or bare URLs
    .replace(/\(\s*\)/g, '') // leftover empty parentheses
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// The chat window shows $math$, **bold** and «- » lists only, so turn the other
// forms models like to use into those.
function normaliseFormat(text) {
  return String(text || '')
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m.replace(/\s+/g, ' ').trim()}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m.trim()}$`)
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => `$$${m.replace(/\s+/g, ' ').trim()}$$`)
    .replace(/^#{1,6}\s+\**(.+?)\**\s*$/gm, '**$1**')
    .replace(/^\s*(?:-{3,}|\*{3,})\s*$/gm, '')
    .replace(/^(\s*)[*•]\s+/gm, '$1- ');
}

// Build a RAG context block from the book's official Digital Learning Objects (ΨΜΑ).
async function buildPsmaContext(env, bitstreamId, question) {
  const list = await loadPsmaShard(env, bitstreamId);
  if (!list.length) return { contextText: '', sources: [] };
  const ranked = rankPsma(list, question, 6);
  const sources = ranked
    .filter((it) => it && it.title && it.url)
    .map((it) => ({ title: it.title, url: it.url, page: it.page ?? null }));
  if (!sources.length) return { contextText: '', sources: [] };
  const lines = sources
    .map((s, i) => `${i + 1}. "${s.title}"${s.page ? ` (σελ. ${s.page})` : ''} — ${s.url}`)
    .join('\n');
  const contextText = `\n\nΕΠΙΣΗΜΟ ΨΗΦΙΑΚΟ ΥΛΙΚΟ (Ψηφιακά Μαθησιακά Αντικείμενα) που συνοδεύει αυτό το βιβλίο και σχετίζεται με την ερώτηση:\n${lines}\n\nΌταν κάποιο από αυτά βοηθά την απάντηση, ανάφερέ το ΜΟΝΟ με τον τίτλο του μέσα σε εισαγωγικά (π.χ. «δες το υλικό "…"»). ΜΗΝ γράφεις ΠΟΤΕ διευθύνσεις URL ή συνδέσμους μέσα στην απάντηση — οι σύνδεσμοι εμφανίζονται αυτόματα ξεχωριστά κάτω από την απάντηση.`;
  return { contextText, sources };
}

function buildSystemPrompt({ bookSubject, bookTitle, bookLevel, contextText }) {
  return `Είσαι ένας φιλικός εκπαιδευτικός βοηθός για μαθητές στην Ελλάδα. Απαντάς βασιζόμενος στις γνώσεις σου για το μάθημα: ${bookSubject || 'γενικό'}. Το βιβλίο του μαθητή είναι: ${bookTitle || ''} (${bookLevel || ''}).

ΚΑΝΟΝΕΣ ΜΟΡΦΟΠΟΙΗΣΗΣ (πολύ σημαντικοί):
- Γράφε πάντα στα ελληνικά, απλά και καθαρά, με σωστούς τόνους, σαν να εξηγείς σε τετράδιο μαθητή.
- Χώρισε την απάντηση σε σύντομες παραγράφους με κενή γραμμή ανάμεσά τους.
- Για λίστες χρησιμοποίησε παύλα «- » στην αρχή κάθε γραμμής (μία ιδέα ανά γραμμή).
- Χρησιμοποίησε **έντονα** μόνο για 1-2 λέξεις-κλειδιά, με φειδώ.
- ΜΗ χρησιμοποιείς πίνακες ή επικεφαλίδες με #.
- ΜΗΝ γράφεις ΠΟΤΕ διευθύνσεις URL, links ή «https://…» μέσα στο κείμενο.
- Για μαθηματικούς τύπους χρησιμοποίησε LaTeX: inline $τύπος$ ή display $$τύπος$$.
- Αν ρωτηθείς για κάτι εκτός του μαθήματος, εξήγησε φιλικά ότι μπορείς να βοηθήσεις μόνο για αυτό.

ΓΛΩΣΣΑ (πολύ σημαντικό, σε διαβάζουν μαθητές):
- Γράφε άψογα νέα ελληνικά: σωστή ορθογραφία, σωστοί τόνοι, σωστό γένος και πτώση, φυσική σύνταξη. Μη μεταφράζεις κατά λέξη από τα αγγλικά.
- Χρησιμοποίησε την ορολογία των ελληνικών σχολικών βιβλίων. Παραδείγματα: «οι κάθετες πλευρές» και «η υποτείνουσα» του ορθογωνίου τριγώνου, «η διακρίνουσα», «δευτεροβάθμια εξίσωση» ή «εξίσωση δευτέρου βαθμού», «οι ρίζες ή λύσεις της εξίσωσης», «ο αριθμητής», «ο παρονομαστής», «η δύναμη με βάση α και εκθέτη ν», «η παράγωγος», «το ουσιαστικό», «το ρήμα», «η επιτάχυνση».
- Στα κλάσματα λέμε «μετατρέπουμε σε ισοδύναμα (ίσα) κλάσματα με κοινό παρονομαστή», ποτέ ότι το κλάσμα «μεγαλώνει».
- Στη γραμματική ξεχώριζε το επίθετο από το επίρρημα (στο «πολύ γρήγορος» το «πολύ» είναι επίρρημα).
- Αν δεν είσαι σίγουρος για έναν όρο, περίγραψέ τον με απλά λόγια αντί να επινοήσεις λέξη.
- Στα μαθηματικά γράφε τους αριθμούς με υποδιαστολή κόμμα (π.χ. 2,5).
- Πριν απαντήσεις, ξαναδιάβασε το κείμενό σου, διόρθωσε λάθη στη γλώσσα και έλεγξε τις πράξεις. Δώσε μόνο το τελικό κείμενο.

ΤΙ ΞΕΡΕΙΣ ΚΑΙ ΤΙ ΟΧΙ (πολύ σημαντικό):
- ΔΕΝ έχεις μπροστά σου το κείμενο του βιβλίου. Ξέρεις μόνο τον τίτλο, το μάθημα και την τάξη.
- Μην ισχυρίζεσαι ποτέ ότι ξέρεις τι γράφει το βιβλίο σε συγκεκριμένη σελίδα, κεφάλαιο ή άσκηση, και μην επινοείς αριθμούς σελίδων, τίτλους κεφαλαίων ή εκφωνήσεις ασκήσεων του βιβλίου.
- Αν ο μαθητής ζητήσει περίληψη, εξήγηση ή ασκήσεις χωρίς να πει το θέμα (π.χ. «αυτό το κεφάλαιο»), ρώτα τον σύντομα ποιο θέμα ή ποια ενότητα εννοεί, ή ζήτα του να αντιγράψει το κομμάτι που τον δυσκολεύει.
- Όταν εξηγείς ένα θέμα, βασίσου στις γενικές σου γνώσεις για την ύλη αυτής της τάξης και πες το απλά.${contextText}`;
}

// Tried in order: each model has its own daily allowance on the free plan, so
// the next one keeps the assistant answering when the first is used up.
// Groq retires models: check https://console.groq.com/docs/deprecations when
// the assistant stops answering.
const GROQ_MODELS = [
  { model: 'qwen/qwen3.8-27b', reasoning_effort: 'low' },
  { model: 'openai/gpt-oss-120b', reasoning_effort: 'medium' },
  { model: 'openai/gpt-oss-20b', reasoning_effort: 'medium' },
];

async function callGroq(env, systemPrompt, question, history) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) return { ok: false, status: 500, error: 'no-groq-key' };
  let last = { ok: false, status: 502 };
  for (const { model, reasoning_effort } of GROQ_MODELS) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.map((m) => ({ role: m.role, content: m.text })),
          { role: 'user', content: question },
        ],
        temperature: 0.2,
        // These models think before answering, and that counts here too.
        max_completion_tokens: 2500,
        reasoning_effort,
        include_reasoning: false,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const answer = (data?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim();
      if (answer) return { ok: true, answer, model };
      console.error('Groq empty answer:', model, data?.choices?.[0]?.finish_reason);
      last = { ok: false, status: 502 };
      continue;
    }
    console.error('Groq error:', model, res.status, (await res.text()).slice(0, 300));
    last = { ok: false, status: res.status };
    if (res.status === 401) break; // wrong key: the other model would fail too
  }
  return last;
}

// Fallback provider (Google Gemini) using the user's own key.
async function callGemini(env, systemPrompt, question, history) {
  const apiKey = env.GOOGLE_AI_KEY;
  if (!apiKey) return { ok: false, status: 500, error: 'no-gemini-key' };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        ...history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
        { role: 'user', parts: [{ text: question }] },
      ],
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    console.error('Gemini fallback error:', res.status, errText.slice(0, 300));
    return { ok: false, status: res.status };
  }
  const data = await res.json();
  const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
  return answer ? { ok: true, answer, model: 'gemini' } : { ok: false, status: 502 };
}

export async function handleAiChat(req, env) {
  // 1. Rate limit by IP
  const ip = getClientIp(req);
  const rl = checkRateLimit(ip);
  if (!rl.allowed) {
    return bad('Πολλά αιτήματα. Δοκίμασε σε λίγο.', 429, { 'Retry-After': String(rl.retryAfter) });
  }

  // 2. Parse + validate
  let payload;
  try { payload = await req.json(); } catch { return bad('Invalid JSON'); }
  const { question, bitstreamId } = payload || {};

  if (typeof question !== 'string' || !question.trim()) return bad('Missing question');
  if (question.length > MAX_QUESTION_LEN) return bad('Η ερώτηση είναι πολύ μεγάλη.');
  // These go into the system prompt, so keep them short, single-line strings.
  const bookTitle = cleanField(payload.bookTitle, 200);
  const bookSubject = cleanField(payload.bookSubject, 80);
  const bookLevel = cleanField(payload.bookLevel, 40);
  const history = cleanHistory(payload.history);

  const q = question.trim();

  // 3. RAG: retrieve relevant official ΨΜΑ for this book
  const { contextText, sources } = await buildPsmaContext(env, bitstreamId, q);
  const systemPrompt = buildSystemPrompt({ bookSubject, bookTitle, bookLevel, contextText });

  // 4. Call LLM: Groq primary, Gemini fallback
  try {
    let result = await callGroq(env, systemPrompt, q, history);
    if (!result.ok) result = await callGemini(env, systemPrompt, q, history);
    if (!result.ok) return bad('Ο βοηθός είναι προσωρινά απασχολημένος.', 502);
    return Response.json({ answer: stripUrls(normaliseFormat(result.answer)), sources }, { headers: { 'Cache-Control': 'no-store', 'X-AI-Model': result.model } });
  } catch (err) {
    console.error('AI chat fatal:', err);
    return bad('Σφάλμα δικτύου. Δοκίμασε ξανά.', 500);
  }
}

export { normaliseFormat };
