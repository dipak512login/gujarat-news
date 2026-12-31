# gujarat-news-timer
Cloudflare Worker that starts the GitHub "update-news" workflow when GitHub's own schedule is late.
- Wakes every 15 minutes (cron in Cloudflare), starts a run only if the last one began 45+ minutes ago and nothing is running.
- Needs one secret, `GH_TOKEN` (fine-grained GitHub token: this repo only, Actions read and write). Set it in Cloudflare: Workers & Pages > gujarat-news-timer > Settings > Variables and Secrets. Tokens expire after 1 year: make a new one and replace the secret.
- To stop it: Cloudflare > Workers & Pages > gujarat-news-timer > Settings > Triggers > delete the cron trigger (or delete the Worker).
- Code here is a record; the deployed copy lives in Cloudflare.
