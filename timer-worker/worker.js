// gujarat-news-timer: wakes every 15 minutes and starts the "update-news" GitHub workflow
// only if the last run started 45 or more minutes ago (and none is running now).
// Secret needed (set in the Cloudflare dashboard, never in code): GH_TOKEN = fine-grained token, Actions: read and write, this repo only.
const REPO = "dipak512login/gujarat-news";
const WORKFLOW = "update-news.yml";
const MIN_GAP_MIN = 45;

async function gh(env, path, init = {}) {
  return fetch("https://api.github.com" + path, {
    ...init,
    headers: {
      "Authorization": "Bearer " + env.GH_TOKEN,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "gujarat-news-timer",
      ...(init.headers || {}),
    },
  });
}

async function tick(env) {
  if (!env.GH_TOKEN) { console.log("skipped: GH_TOKEN secret is not set"); return "no token"; }
  const r = await gh(env, `/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=1&branch=main`);
  if (!r.ok) { console.log("could not read runs: HTTP " + r.status); return "read failed " + r.status; }
  const last = (await r.json()).workflow_runs?.[0];
  if (last) {
    if (last.status !== "completed") { console.log("skipped: a run is already " + last.status); return "busy"; }
    const age = (Date.now() - Date.parse(last.created_at)) / 60000;
    if (age < MIN_GAP_MIN) { console.log("skipped: last run started " + Math.round(age) + " min ago"); return "recent"; }
  }
  const d = await gh(env, `/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: "POST", body: JSON.stringify({ ref: "main" }),
  });
  console.log("dispatch: HTTP " + d.status);
  return d.status === 204 ? "started" : "dispatch failed " + d.status;
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(tick(env)); },
  async fetch() { return new Response("Not found", { status: 404 }); },
};
