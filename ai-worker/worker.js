// Free AI helper for the newsroom dashboard. Runs on Cloudflare Workers (free plan).
// It keeps the API key secret, only answers our website, and only accepts our two kinds of editing prompts.
const ALLOWED_ORIGINS = ["https://dipak512login.github.io"];
const PROMPT_STARTS = ["You are a senior sub-editor at a Gujarati", "You are a social media editor at a Gujarati"];
const FORMAT = "\n\nOUTPUT FORMAT (overrides any format above): reply with ONLY a JSON array, no markdown, no extra words. Each item is an object {\"text\": \"the rewritten version\", \"why\": \"one short line on what you changed\"}.";

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
    const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !ALLOWED_ORIGINS.includes(origin)) return reply({ error: "not allowed" }, 403);
    let body;
    try { body = await req.json(); } catch (e) { return reply({ error: "bad request" }, 400); }
    const prompt = String(body.prompt || "");
    if (prompt.length < 20 || prompt.length > 4000 || !PROMPT_STARTS.some(s => prompt.startsWith(s))) return reply({ error: "bad request" }, 400);
    const full = prompt + FORMAT;
    try {
      let text = "";
      if (env.GEMINI_API_KEY) {                                   // Option A: Google Gemini (free key from AI Studio)
        const model = env.GEMINI_MODEL || "gemini-flash-lite-latest";
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ parts: [{ text: full }] }], generationConfig: { temperature: 0.6, responseMimeType: "application/json" } })
        });
        const j = await r.json();
        if (!r.ok) return reply({ error: "Gemini: " + ((j.error && j.error.message) || r.status) }, 502);
        text = (((j.candidates || [])[0] || {}).content || {}).parts ? j.candidates[0].content.parts.map(p => p.text || "").join("") : "";
      } else if (env.AI) {                                         // Option B: Cloudflare Workers AI (no key needed)
        const model = env.CF_MODEL || "@cf/google/gemma-3-12b-it";
        const r = await env.AI.run(model, { messages: [{ role: "user", content: full }], max_tokens: 1200 });
        text = (r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content))) || "";
      } else {
        return reply({ error: "No AI is connected to this Worker yet" }, 500);
      }
      return reply({ result: text });
    } catch (e) {
      return reply({ error: String(e).slice(0, 160) }, 502);
    }
  }
};
