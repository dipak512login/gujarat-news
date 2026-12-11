# One-time setup: free AI rewrites inside the dashboard

You only do this once. It takes about 10 minutes. Everything here is free.

## What you are setting up
A tiny "helper" on Cloudflare (free). Our website sends it the headline or post, it asks an AI, and sends the rewrites back. The AI key stays secret inside the helper, never on our public website.

## Step 1 - Cloudflare account
1. Go to https://dash.cloudflare.com/sign-up and make a free account (no card needed).
2. In the left menu open **Workers & Pages** and click **Create** > **Create Worker**.
3. Name it `news-ai` and click **Deploy**.
4. Click **Edit code**, delete everything, paste the whole content of `ai-worker/worker.js` from this repository, and click **Deploy**.
5. Copy the Worker address shown (looks like `https://news-ai.YOURNAME.workers.dev`).

## Step 2 - choose the AI (pick ONE)

**Option A - Google Gemini (recommended for Gujarati)**
1. Open https://aistudio.google.com/apikey, sign in with a Google account and click **Create API key**.
2. In Cloudflare open your Worker > **Settings** > **Variables and Secrets** > **Add**:
   - Type **Secret**, name `GEMINI_API_KEY`, value = the key. Save and deploy.
3. If you see a "model not found" message later, add a Variable named `GEMINI_MODEL` with a current free model name from Google AI Studio.
Note: Google says that on the free tier, prompts can be used to improve its products. Do not send unpublished or sensitive material.

**Option B - Cloudflare's own AI (no key at all)**
1. In your Worker > **Settings** > **Bindings** > **Add** > **Workers AI**, name it `AI`. Deploy.
2. This uses Cloudflare's free daily allowance. Gujarati quality may be weaker than Option A. You can change the model with a Variable `CF_MODEL`.

## Step 3 - connect the website
Tell Claude the Worker address, or edit `ai_config.json` in this repository so it reads:
`{"worker_url": "https://news-ai.YOURNAME.workers.dev"}`
Then run the workflow (Actions > Update Gujarat news > Run workflow) and press Ctrl+Shift+R.

## Good to know
- The helper only answers requests from https://dipak512login.github.io and only for headline and post rewriting.
- Free limits apply. If you reach them, the button shows an error and the Copilot button still works.
- Always check AI text for facts before publishing.
