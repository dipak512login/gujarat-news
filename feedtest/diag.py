import json, sys, os
sys.path.insert(0, ".")
import fetch_news as F
from urllib.request import Request, urlopen
cfg = json.load(open("feeds.json", encoding="utf-8"))["feeds"]
names = ["News18 Gujarati","I Am Gujarat","Vibes Of India","Maktoob Media","The Wire","RBI","SEBI","Google News: PIB Gujarat","Google News: CMO Gujarat","Google News: Gujarat Information","DeshGujarat"]
F.TRUSTED.update(F.load_trusted()); F.GOVT.update(F.load_govt())
for f in cfg:
    if f["name"] not in names: continue
    feed, items, err = F.fetch(f)
    print(f"\n## {f['name']} | {F.feed_url(f)[:90]} | items={len(items)} err={err}")
    if f["name"] in ("Maktoob Media","News18 Gujarati"):
        for ua in (F.UA, "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"):
            try:
                r = urlopen(Request(F.feed_url(f), headers={"User-Agent": ua}), timeout=20); b = r.read()
                print("  UA test ok", r.status, len(b), b[:120])
            except Exception as e: print("  UA test fail", str(e)[:100], "| UA:", ua[:30])
    for it in items[:4]:
        print("  -", it["title"][:70], "|", it.get("source"), "| govt?", F.is_govt_announcement(it["title"], it.get("summary","")))
