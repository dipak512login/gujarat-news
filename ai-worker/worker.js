// Free AI helper for the newsroom dashboard. Runs on Cloudflare Workers (free plan).
// It keeps the API key secret, only answers our website, and only accepts our own kinds of editing prompts.
// If Google's model is busy ("high demand") it waits a moment, retries, then tries the next free model.
const ALLOWED_ORIGINS = ["https://gujarat-news-desk.pages.dev", "https://dipak512login.github.io"];
const PROMPT_STARTS = ["You are a senior sub-editor at a Gujarati", "You are a social media editor at a Gujarati", "You are a senior news editor at a Gujarati"];
const FORMAT = "\n\nOUTPUT FORMAT (overrides any format above): reply with ONLY a JSON array, no markdown, no extra words. Each item is an object {\"text\": \"the rewritten version\", \"why\": \"one short line on what you changed\"}.";
const FORMAT_PLAN = "\n\nOUTPUT FORMAT (overrides any format above): reply with ONLY a JSON array, no markdown, no extra words. Each item is one section of the plan: {\"title\": \"section name\", \"text\": \"the content; put each point on its own line starting with '- '\"}.";
const LANG = "\n\nLANGUAGE RULE (overrides any language instruction above): our team works in Gujarati. Write every explanation, reason, section title, label, finding, advice and note in simple, natural Gujarati (ગુજરાતી) as used in a Gujarati newsroom. Only the publishable copy you create (headlines, titles, post text, hooks, captions, scripts, subheads) stays in the language of the original text: Gujarati stays Gujarati, and if the original is English then that copy is English but your explanation is still Gujarati. Keep numbers, channel names and common terms such as YouTube, Shorts, AQI, CTR in English letters. Keep the JSON keys (text, why, title) in English. Never write explanations in English.";
// Stronger model first (better Gujarati and framing); the lighter ones are only a fallback when it is busy.
const FALLBACK_MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"];
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PER_TRY_MS = 40000, DEADLINE_MS = 85000;     // one slow model must not hold the editor for minutes: give up on it and try the next
async function askGemini(env, full, plan, temp) {
  const models = [...new Set([env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))].slice(0, 4);
  let busy = false, lastErr = "";
  const t0 = Date.now();
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = DEADLINE_MS - (Date.now() - t0);
      if (left < 5000) return { error: "Google ની મફત AI અત્યારે ધીમી છે. એક મિનિટ પછી બટન ફરી દબાવો.", busy: true };
      let r, j = {};
      try {
        r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          signal: AbortSignal.timeout(Math.min(PER_TRY_MS, left)),
          body: JSON.stringify({ contents: [{ parts: [{ text: full }] }], generationConfig: { temperature: temp, maxOutputTokens: plan ? 12000 : 6000, responseMimeType: "application/json" } })
        });
        try { j = await r.json(); } catch (e) { /* not JSON */ }
      } catch (e) {                                                // this model took too long or the connection dropped: next model
        busy = true; lastErr = "timeout"; break;
      }
      if (r.ok) {
        const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
        const text = parts.map(p => p.text || "").join("");
        const cut = ((j.candidates || [])[0] || {}).finishReason === "MAX_TOKENS";
        if (text) return { text, cut, model };
        lastErr = "empty answer"; break;                          // try the next model
      }
      const msg = (j.error && j.error.message) || String(r.status);
      lastErr = msg;
      if (r.status === 404) break;                                 // model name retired: next model
      if (r.status === 429 || r.status >= 500 || /high demand|overload|unavailable/i.test(msg)) {
        busy = true;
        if (attempt === 0) await sleep(900);                      // short wait, one retry, then next model
        continue;
      }
      return { error: "Gemini: " + msg };                          // wrong key, bad request: no point retrying
    }
  }
  return busy ? { error: "Google ની મફત AI અત્યારે વ્યસ્ત છે. લગભગ એક મિનિટ રાહ જોઈને બટન ફરી દબાવો.", busy: true } : { error: "Gemini: " + lastErr };
}

// ---- Backup AI on Cloudflare itself (no key; nothing is kept; Cloudflare says it does not train on it) ----
const BACKUP_MS = 45000;
const BUSY_MSG = "બંને AI (Google અને Cloudflare બેકઅપ) અત્યારે વ્યસ્ત છે. એક-બે મિનિટ પછી ફરી પ્રયત્ન કરો.";
const QUOTA_MSG = "આજની મફત AI મર્યાદા પૂરી થઈ ગઈ છે. થોડા કલાક પછી અથવા આવતી કાલે સવારે ફરી પ્રયત્ન કરો. ત્યાં સુધી હેડલાઇન જાતે લખી શકાય.";
async function askBackup(env, full, plan, temp) {
  if (!env.AI) return { error: "બેકઅપ AI જોડાયેલ નથી.", noBackup: true };
  const model = env.CF_MODEL || "@cf/google/gemma-3-12b-it";
  try {
    const run = env.AI.run(model, { messages: [{ role: "user", content: full }], max_tokens: plan ? 4000 : 2500, temperature: temp });
    const r = await Promise.race([run, sleep(BACKUP_MS).then(() => { throw new Error("timeout"); })]);
    let text = (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content))) || "";
    if (typeof text !== "string") text = JSON.stringify(text);
    text = text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
    if (!text) return { error: BUSY_MSG, busy: true };
    return { text, cut: false, model: "બેકઅપ: " + model.replace(/^@cf\//, "") };
  } catch (e) {
    const m = String(e && e.message || e);
    if (/neuron|daily free|4006|quota|limit/i.test(m)) return { error: QUOTA_MSG, quota: true, busy: true };
    return { error: BUSY_MSG, busy: true };
  }
}
const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
async function aiState(env, msg) {                              // cache + daily counters live in one small Durable Object instance
  if (!env.STATS) return null;
  try {
    const stub = env.STATS.get(env.STATS.idFromName("ai"));
    const r = await stub.fetch("https://stats/ai", { method: "POST", body: JSON.stringify(msg) });
    return await r.json();
  } catch (e) { return null; }
}


// ---- Read a published story from a link (only from allowed news sites) ----
const READ_HOSTS = ["bbc.com", "bbc.co.uk"];
const hostOk = (h) => READ_HOSTS.some((d) => h === d || h.endsWith("." + d));
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const unent = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(n); } catch (x) { return " "; } }
  return ENT[e.toLowerCase()] !== undefined ? ENT[e.toLowerCase()] : m;
});
const tidy = (s) => unent(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
function meta(html, key) {
  const a = new RegExp('<meta[^>]+(?:property|name)=["\']' + key + '["\'][^>]*content=["\']([^"\']*)["\']', "i").exec(html);
  const b = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + key + '["\']', "i").exec(html);
  return unent((a && a[1]) || (b && b[1]) || "").trim();
}
export function extractArticle(html) {
  html = html.slice(0, 1500000).replace(/<(script|style|noscript|svg|nav|header|footer|aside|figure)[\s\S]*?<\/\1>/gi, " ");
  const title = meta(html, "og:title") || tidy((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || "");
  const description = meta(html, "og:description") || meta(html, "description");
  const published = meta(html, "article:published_time");
  const m = html.search(/<main[\s>]/i);
  const body = m >= 0 ? html.slice(m) : html;
  const seen = new Set(), paras = [];
  for (const x of body.matchAll(/<(p|h2|h3|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = tidy(x[2]);
    if (t.length < (x[1].toLowerCase() === "p" ? 30 : 12) || seen.has(t)) continue;
    seen.add(t); paras.push(t);
  }
  let text = paras.join("\n"), cut = false;
  if (text.length > 4200) { text = text.slice(0, 4200); cut = true; }
  return { title, description, published, text, cut };
}
async function readArticle(raw) {
  let url;
  try { url = new URL(String(raw).trim()); } catch (e) { return { error: "bad link" }; }
  for (let i = 0; i < 4; i++) {
    if (url.protocol !== "https:" || !hostOk(url.hostname)) return { error: "site not allowed" };
    const r = await fetch(url.toString(), { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; NewsroomDashboard/1.0)", "Accept-Language": "gu,en;q=0.8", "Accept": "text/html" } });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { try { url = new URL(r.headers.get("location"), url); } catch (e) { return { error: "bad link" }; } continue; }
    if (!r.ok) return { error: "page " + r.status };
    const a = extractArticle(await r.text());
    if (!a.title && a.text.length < 80) return { error: "no text" };
    return a;
  }
  return { error: "too many redirects" };
}

const SHOWN = ["Ahmedabad", "Delhi"];
function cityOf(cf) {
  const c = String((cf && cf.city) || "").trim();
  if (/^(new )?delhi$/i.test(c)) return "Delhi";
  return SHOWN.includes(c) ? c : "Other";
}
// Counts people with the dashboard open (anonymous random id, nothing personal) and, per day, how many from each city.
export class Stats {
  constructor(state) { this.state = state; this.live = new Map(); }
  // Answer cache (only for steady, low-temperature jobs) and daily request counters for the AI helper.
  async ai(m) {
    const now = Date.now(), day = new Date(now + 19800000).toISOString().slice(0, 10);
    const out = (o) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });
    if (m.op === "get") {
      const v = await this.state.storage.get("c:" + m.key);
      return out(v && now - v.t < 86400000 ? { hit: v } : { hit: null });
    }
    if (m.op === "put") {
      await this.state.storage.put("c:" + m.key, { t: now, text: m.text, cut: !!m.cut, model: m.model });
      const all = await this.state.storage.list({ prefix: "c:" });
      for (const [k, v] of all) if (now - v.t > 86400000) await this.state.storage.delete(k);
      return out({ ok: true });
    }
    if (m.op === "count") {                                       // {kind, cap, take}: take=1 uses one, take=0 only reads
      const key = "n:" + day + ":" + m.kind;
      const used = (await this.state.storage.get(key)) || 0;
      if (m.take && used >= m.cap) return out({ ok: false, used, cap: m.cap });
      if (m.take) await this.state.storage.put(key, used + 1);
      const old = await this.state.storage.list({ prefix: "n:", end: "n:" + new Date(now + 19800000 - 3 * 86400000).toISOString().slice(0, 10) });
      for (const k of old.keys()) await this.state.storage.delete(k);
      return out({ ok: true, used: used + (m.take ? 1 : 0), cap: m.cap });
    }
    return out({ error: "bad op" });
  }
  async fetch(req) {
    if (new URL(req.url).pathname === "/ai") return this.ai(await req.json());
    const { id, city } = await req.json();
    const now = Date.now();
    for (const [k, t] of this.live) if (now - t > 150000) this.live.delete(k);
    this.live.set(id, now);
    const day = new Date(now + 19800000).toISOString().slice(0, 10);       // IST day
    const key = "d:" + day;
    const d = (await this.state.storage.get(key)) || { ids: {}, cities: {} };
    if (!d.ids[id]) { d.ids[id] = 1; d.cities[city] = (d.cities[city] || 0) + 1; await this.state.storage.put(key, d); }
    const old = await this.state.storage.list({ prefix: "d:", end: "d:" + new Date(now + 19800000 - 14 * 86400000).toISOString().slice(0, 10) });
    for (const k of old.keys()) await this.state.storage.delete(k);
    const total = Object.values(d.cities).reduce((a, b) => a + b, 0);
    return new Response(JSON.stringify({ online: this.live.size, today: total, cities: d.cities }), { headers: { "Content-Type": "application/json" } });
  }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
    const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !ALLOWED_ORIGINS.includes(origin)) return reply({ error: "not allowed" }, 403);
    let body;
    try { body = await req.json(); } catch (e) { return reply({ error: "bad request" }, 400); }
    if (body.read) {                                           // fetch and clean a published story from an allowed site
      try { const a = await readArticle(body.read); return a.error ? reply(a, a.error === "site not allowed" ? 400 : 502) : reply(a); }
      catch (e) { return reply({ error: "fetch failed" }, 502); }
    }
    if (body.ping) {                                           // anonymous presence ping from the dashboard
      const id = String(body.id || "").slice(0, 40);
      if (!env.STATS || id.length < 8) return reply({ error: "off" }, 404);
      try {
        const stub = env.STATS.get(env.STATS.idFromName("main"));
        const r = await stub.fetch("https://stats/", { method: "POST", body: JSON.stringify({ id, city: cityOf(req.cf) }) });
        return reply(await r.json());
      } catch (e) { return reply({ error: "off" }, 500); }
    }
    const prompt = String(body.prompt || "");
    if (prompt.length < 20) return reply({ error: "bad request: nothing to send" }, 400);
    if (prompt.length > 12000) return reply({ error: "bad request: the text is too long (" + prompt.length + " characters, limit 12000)" }, 400);
    if (!PROMPT_STARTS.some(s => prompt.startsWith(s))) return reply({ error: "bad request: unknown kind of request" }, 400);
    const plan = body.mode === "plan";
    const full = prompt + LANG + (plan ? FORMAT_PLAN : FORMAT);
    const temp = (typeof body.temp === "number" && body.temp >= 0 && body.temp <= 1) ? body.temp : 0.6;
    const sensitive = body.sensitive === true;                    // unpublished / sensitive: never send to Google's free tier
    const cap = parseInt(env.DAILY_CAP || "300", 10);
    try {
      const steady = temp <= 0.3;                                 // same question, same answer: safe to remember for 24 h (creative jobs are never cached)
      const key = steady ? await hex(full + "|" + plan + "|" + temp + "|" + sensitive) : "";
      if (key) { const c = await aiState(env, { op: "get", key }); if (c && c.hit) return reply({ result: c.hit.text, cut: c.hit.cut, model: c.hit.model, cached: true }); }
      let g = null, left = null;
      if (!sensitive && env.GEMINI_API_KEY) {
        const q = await aiState(env, { op: "count", kind: "gemini", cap, take: 1 });
        if (q && q.ok === false) { left = 0; g = { error: QUOTA_MSG, quota: true }; }
        else { if (q) left = Math.max(0, cap - q.used); g = await askGemini(env, full, plan, temp); }
      }
      if (!g || g.error) {                                        // Google refused, was slow or was skipped: use the Cloudflare backup
        const b = await askBackup(env, full, plan, temp);
        if (!b.error) { g = b; }
        else if (sensitive) return reply({ error: b.noBackup ? "અપ્રકાશિત સ્ટોરી માટે બેકઅપ AI જોડાયેલ નથી, તેથી Google ને મોકલ્યું નથી." : b.error, busy: !!b.busy, quota: !!b.quota }, b.busy ? 503 : 502);
        else if (!g) return reply({ error: "No AI is connected to this Worker yet" }, 500);
        else if (g.quota && b.quota) return reply({ error: QUOTA_MSG, busy: true, quota: true }, 503);
        else if (!g.busy && !b.busy) return reply({ error: g.error, busy: false }, 502);
        else return reply({ error: b.noBackup ? g.error : BUSY_MSG, busy: true }, 503);
      }
      if (key) await aiState(env, { op: "put", key, text: g.text, cut: g.cut, model: g.model });
      return reply({ result: g.text, cut: !!g.cut, model: g.model || "", left, cap, sensitive });
    } catch (e) {
      return reply({ error: String(e).slice(0, 160) }, 502);
    }
  }
};
