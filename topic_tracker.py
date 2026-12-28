"""Topic tracker: follows one developing world story for a few days.
Collects what BBC English and other world outlets publish about it (keyword match on RSS feeds),
adds what our own Gujarati and Indian English feeds carry, keeps a history so nothing is lost between runs,
and writes site/topic.json. Standard library only. Never stops the news build."""
import json, os, re, html, time
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

IST = timezone(timedelta(hours=5, minutes=30))
UA = "Mozilla/5.0 (compatible; GujaratNewsDashboard/3.0)"
CONFIG = "topics.json"
KEEP_AFTER_END_HOURS = 24     # the tab stays 1 day after the last day, then hides itself

def clean(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()

def norm_key(source, title):
    return re.sub(r"[^a-z0-9\u0a80-\u0aff]+", " ", (source + " " + title).lower()).strip()[:160]

def parse_time(s):
    if not s:
        return None
    s = s.strip()
    try:
        d = parsedate_to_datetime(s)
    except Exception:
        try:
            d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d

def parse_feed(xml_bytes):
    """Returns [(title, link, published datetime, summary, source_from_item)] for RSS 2.0, RDF and Atom."""
    root = ET.fromstring(xml_bytes)
    out = []
    for it in root.iter():
        tag = it.tag.split("}")[-1]
        if tag not in ("item", "entry"):
            continue
        g = {}
        for ch in it:
            k = ch.tag.split("}")[-1]
            if k == "link":
                g.setdefault("link", ch.attrib.get("href") or (ch.text or "").strip())
            elif k == "source":
                g["source"] = clean(ch.text)
            elif k in ("title", "description", "summary", "pubDate", "published", "updated", "date"):
                g.setdefault(k, ch.text or "")
        title = clean(g.get("title"))
        link = (g.get("link") or "").strip()
        when = parse_time(g.get("pubDate") or g.get("published") or g.get("updated") or g.get("date"))
        if title and link:
            out.append((title, link, when, clean(g.get("description") or g.get("summary"))[:300], g.get("source", "")))
    return out

def fetch(url, timeout=20):
    with urlopen(Request(url, headers={"User-Agent": UA}), timeout=timeout) as r:
        return r.read()

def matches(text, keywords):
    t = text.lower()
    return any(k.lower() in t for k in keywords)

def group_of(feed_group, source):
    s = (source or "").lower()
    if s.startswith("bbc"):
        return "bbc"
    return feed_group if feed_group != "auto" else "world"

def collect(topic, fetcher=fetch, now=None):
    """Returns (items, status). Each item: title, link, source, group, published(iso), summary."""
    now = now or datetime.now(IST)
    start = datetime.fromisoformat(topic["start"])
    kw = topic["keywords"]
    items, status = [], []
    for f in topic["feeds"]:
        try:
            rows = parse_feed(fetcher(f["url"]))
        except Exception as e:
            status.append({"feed": f["name"], "ok": False, "error": type(e).__name__})
            continue
        n = 0
        for title, link, when, summ, src in rows:
            if not when or when < start or when > now + timedelta(hours=2):
                continue
            if not matches(title + " " + summ, kw):
                continue
            source = f["name"]
            if f["group"] == "auto":
                m = re.search(r"\s[-–—]\s([^-–—]{2,40})$", title)      # Google News puts the outlet after the headline
                source = src or (m.group(1).strip() if m else "Google News")
                if m and source == m.group(1).strip():
                    title = title[:m.start()].strip()
            elif f["name"].startswith("BBC"):
                source = "BBC News"
            items.append({"title": title, "link": link, "source": source, "group": group_of(f["group"], source),
                          "published": when.astimezone(IST).isoformat(timespec="minutes"), "summary": summ})
            n += 1
        status.append({"feed": f["name"], "ok": True, "matched": n})
    return items, status

def from_our_news(topic, news):
    """Stories our own feeds (Gujarati and Indian English outlets) already carry about the topic."""
    out, start, kw = [], datetime.fromisoformat(topic["start"]), topic["keywords"]
    for c in news.get("clusters", []):
        for i in c.get("items", []):
            title = i.get("title") or ""
            if not matches(title, kw):
                continue
            try:
                when = datetime.fromisoformat(str(i.get("published")).replace("Z", "+00:00"))
            except Exception:
                continue
            if when.tzinfo is None:
                when = when.replace(tzinfo=timezone.utc)
            if when < start:
                continue
            gu = bool(re.search(r"[\u0a80-\u0aff]", title))
            out.append({"title": title, "link": i.get("link") or c.get("link") or "", "source": i.get("source") or "",
                        "group": "gujarati" if gu else "india", "published": when.astimezone(IST).isoformat(timespec="minutes"), "summary": ""})
    return out

def merge(history, new):
    seen = {norm_key(x["source"], x["title"]): x for x in history}
    for x in new:
        k = norm_key(x["source"], x["title"])
        if k not in seen:
            seen[k] = x
    return sorted(seen.values(), key=lambda x: x["published"], reverse=True)

def build_topic(now=None, fetcher=fetch, config=CONFIG, out_path="site/topic.json"):
    now = now or datetime.now(IST)
    cfg = json.load(open(config, encoding="utf-8"))
    try:
        news = json.load(open("site/news.json", encoding="utf-8"))
    except Exception:
        news = {}
    out = {"generated": now.isoformat(timespec="minutes"), "topics": []}
    os.makedirs("cache", exist_ok=True)
    for t in cfg.get("topics", []):
        start = datetime.fromisoformat(t["start"]); end = start + timedelta(days=t.get("days", 3))
        if now < start - timedelta(hours=1) or now > end + timedelta(hours=KEEP_AFTER_END_HOURS):
            continue
        path = "cache/topic_%s.json" % t["id"]
        try:
            hist = json.load(open(path, encoding="utf-8"))
        except Exception:
            hist = []
        active = now <= end
        status = []
        new = from_our_news(t, news)
        if active:                                    # after the end date we stop fetching and only show what was kept
            fresh, status = collect(t, fetcher, now)
            new += fresh
        items = merge(hist, new)
        json.dump(items, open(path, "w", encoding="utf-8"), ensure_ascii=False)
        out["topics"].append({"id": t["id"], "title": t["title"], "title_gu": t.get("title_gu", ""), "start": t["start"], "end": end.isoformat(timespec="minutes"),
                              "active": active, "items": items, "feeds": status})
    json.dump(out, open(out_path, "w", encoding="utf-8"), ensure_ascii=False)
    print("topic tracker:", [(x["id"], len(x["items"])) for x in out["topics"]])

if __name__ == "__main__":
    build_topic()
