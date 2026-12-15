// Free AI helper for the newsroom dashboard. Runs on Cloudflare Workers (free plan).
// It keeps the API key secret, only answers our website, and only accepts our own kinds of editing prompts.
// If Google's model is busy ("high demand") it waits a moment, retries, then tries the next free model.
const ALLOWED_ORIGINS = ["https://dipak512login.github.io"];
const PROMPT_STARTS = ["You are a senior sub-editor at a Gujarati", "You are a social media editor at a Gujarati", "You are a senior news editor at a Gujarati"];
const FORMAT = "\n\nOUTPUT FORMAT (overrides any format above): reply with ONLY a JSON array, no markdown, no extra words. Each item is an object {\"text\": \"the rewritten version\", \"why\": \"one short line on what you changed\"}.";
const FORMAT_PLAN = "\n\nOUTPUT FORMAT (overrides any format above): reply with ONLY a JSON array, no markdown, no extra words. Each item is one section of the plan: {\"title\": \"section name\", \"text\": \"the content; put each point on its own line starting with '- '\"}.";
const LANG = "\n\nLANGUAGE RULE (overrides any language instruction above): our team works in Gujarati. Write every explanation, reason, section title, label, finding, advice and note in simple, natural Gujarati (ગુજરાતી) as used in a Gujarati newsroom. Only the publishable copy you create (headlines, titles, post text, hooks, captions, scripts, subheads) stays in the language of the original text: Gujarati stays Gujarati, and if the original is English then that copy is English but your explanation is still Gujarati. Keep numbers, channel names and common terms such as YouTube, Shorts, AQI, CTR in English letters. Keep the JSON keys (text, why, title) in English. Never write explanations in English.";
const FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest", "gemini-2.5-flash-lite", "gemini-2.5-flash"];
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function askGemini(env, full, plan) {
  const models = [...new Set([env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))].slice(0, 4);
  let busy = false, lastErr = "";
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: full }] }], generationConfig: { temperature: 0.6, maxOutputTokens: plan ? 8192 : 6000, responseMimeType: "application/json" } })
      });
      let j = {};
      try { j = await r.json(); } catch (e) { /* not JSON */ }
      if (r.ok) {
        const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
        const text = parts.map(p => p.text || "").join("");
        const cut = ((j.candidates || [])[0] || {}).finishReason === "MAX_TOKENS";
        if (text) return { text, cut };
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


const SHOWN = ["Rajkot", "Surat", "Ahmedabad", "Delhi"];
function cityOf(cf) {
  const c = String((cf && cf.city) || "").trim();
  if (/^(new )?delhi$/i.test(c)) return "Delhi";
  return SHOWN.includes(c) ? c : "Other";
}
// Counts people with the dashboard open (anonymous random id, nothing personal) and, per day, how many from each city.
export class Stats {
  constructor(state) { this.state = state; this.live = new Map(); }
  async fetch(req) {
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
    try {
      let text = "", cut = false;
      if (env.GEMINI_API_KEY) {                                   // Option A: Google Gemini (free key from AI Studio)
        const g = await askGemini(env, full, plan);
        if (g.error) return reply({ error: g.error, busy: !!g.busy }, g.busy ? 503 : 502);
        text = g.text; cut = !!g.cut;
      } else if (env.AI) {                                         // Option B: Cloudflare Workers AI (no key needed)
        const model = env.CF_MODEL || "@cf/google/gemma-3-12b-it";
        const r = await env.AI.run(model, { messages: [{ role: "user", content: full }], max_tokens: plan ? 2500 : 1200 });
        text = (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content))) || "";
      } else {
        return reply({ error: "No AI is connected to this Worker yet" }, 500);
      }
      return reply({ result: text, cut });
    } catch (e) {
      return reply({ error: String(e).slice(0, 160) }, 502);
    }
  }
};
