"""Fetches all feeds in feeds.json and builds the website folder 'site/'.
Uses only Python's standard library, so nothing needs to be installed."""
import json, re, html, shutil, sys, os
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

MAX_AGE_DAYS = 3
MAX_ITEMS = 600
UA = "Mozilla/5.0 (compatible; GujaratNewsDashboard/1.0)"

CITIES = {
    "Ahmedabad":   ["ahmedabad", "અમદાવાદ", "अहमदाबाद"],
    "Surat":       ["surat", "સુરત", "सूरत"],
    "Vadodara":    ["vadodara", "baroda", "વડોદરા", "वडोदरा"],
    "Rajkot":      ["rajkot", "રાજકોટ", "राजकोट"],
    "Gandhinagar": ["gandhinagar", "ગાંધીનગર", "गांधीनगर"],
}

def local(tag):
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""

def child(el, *names):
    for c in el:
        if local(c.tag) in names:
            return c
    return None

def text_of(el, *names):
    c = child(el, *names)
    return (c.text or "").strip() if c is not None and c.text else ""

def clean(s, limit=None):
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    return s[:limit].rstrip() + "…" if limit and len(s) > limit else s

def parse_date(s):
    if not s:
        return None
    try:
        d = parsedate_to_datetime(s)
    except Exception:
        try:
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)

def parse_feed(data):
    root = ET.fromstring(data)
    out = []
    for el in root.iter():
        if local(el.tag) not in ("item", "entry"):
            continue
        title = clean(text_of(el, "title"))
        link = text_of(el, "link")
        if not link:
            for c in el:
                if local(c.tag) == "link" and c.get("href"):
                    if c.get("rel", "alternate") == "alternate":
                        link = c.get("href")
                        break
        date = parse_date(text_of(el, "pubDate", "published", "updated", "date"))
        source = clean(text_of(el, "source"))
        summary = clean(text_of(el, "description", "summary", "encoded"), 220)
        if title and link:
            out.append({"title": title, "link": link, "date": date, "source": source, "summary": summary})
    return out

def fetch(feed):
    try:
        req = Request(feed["url"], headers={"User-Agent": UA})
        with urlopen(req, timeout=25) as r:
            items = parse_feed(r.read())
        return feed, items, None
    except Exception as e:
        return feed, [], f"{type(e).__name__}: {e}"[:200]

def norm(t):
    return re.sub(r"[^\w\u0A80-\u0AFF]+", "", t.lower())[:70]

def main():
    cfg = json.load(open("feeds.json", encoding="utf-8"))
    feeds = [f for f in cfg["feeds"] if f.get("enabled", True)]
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=MAX_AGE_DAYS)

    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(fetch, feeds))

    seen, items, status = {}, [], []
    for feed, got, err in results:
        status.append({"name": feed["name"], "ok": err is None and len(got) > 0, "count": len(got), "error": err})
        for it in got:
            d = it["date"] or now
            if d < cutoff:
                continue
            title, source = it["title"], it["source"]
            # Google News puts the publisher at the end of the title: "Headline - Publisher"
            if "news.google.com" in feed["url"]:
                if " - " in title:
                    head, tail = title.rsplit(" - ", 1)
                    title = head
                    source = source or tail
                it["summary"] = ""
            source = source or feed["name"]
            key = norm(title)
            if not key or key in seen:
                continue
            low = title.lower()
            cities = [c for c, words in CITIES.items() if any(w in low or w in title for w in words)]
            rec = {
                "title": title, "link": it["link"], "source": source,
                "published": d.isoformat(), "lang": "gu" if re.search(r"[\u0A80-\u0AFF]", title) else ("hi" if re.search(r"[\u0900-\u097F]", title) else "en"),
                "cities": cities, "summary": it["summary"],
            }
            seen[key] = rec
            items.append(rec)

    if not items:
        print("No news could be fetched from any source. Keeping the previous site.", file=sys.stderr)
        sys.exit(1)

    items.sort(key=lambda x: x["published"], reverse=True)
    items = items[:MAX_ITEMS]
    payload = {"updated": now.isoformat(), "items": items, "feeds": status}

    os.makedirs("site", exist_ok=True)
    with open("site/news.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)
    shutil.copy("index.html", "site/index.html")
    ok = sum(1 for s in status if s["ok"])
    print(f"Saved {len(items)} stories from {ok}/{len(status)} sources.")
    for s in status:
        if not s["ok"]:
            print("  not working:", s["name"], s["error"] or "no items")

if __name__ == "__main__":
    main()
