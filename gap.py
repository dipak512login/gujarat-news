"""Competitor gap: for each big story, who has covered it (outlets and Gujarati YouTube channels) and have WE?
'We' = the articles in our own site feed (feed_url in discover_site.json). Runs from run.py after the news update."""
import sys, json, os, shutil, re
from datetime import timedelta
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

F = sys.modules.get("fetch_news") or sys.modules["__main__"]
iso, tokens, same_story, parse_date = F.iso, F.tokens, F.same_story, F.parse_date
UA = "Mozilla/5.0 (compatible; GujaratNewsDesk/1.0)"

def our_articles():
    try:
        cfg = json.load(open("discover_site.json", encoding="utf-8"))
    except Exception:
        return None, "No site feed set in discover_site.json."
    feed = (cfg.get("feed_url") or "").strip()
    if not feed:
        return None, "No site feed set in discover_site.json."
    try:
        with urlopen(Request(feed, headers={"User-Agent": UA}), timeout=20) as r:
            root = ET.fromstring(r.read(3_000_000))
    except Exception as e:
        return None, f"Could not read our site feed ({type(e).__name__})."
    out = []
    for it in root.iter():
        if it.tag.split("}")[-1] not in ("item", "entry"):
            continue
        title = link = date = ""
        for ch in it:
            t = ch.tag.split("}")[-1]
            if t == "title":
                title = (ch.text or "").strip()
            elif t == "link":
                link = (ch.get("href") or ch.text or "").strip()
            elif t in ("pubDate", "published", "updated") and not date:
                date = (ch.text or "").strip()
        d = parse_date(date) if date else None
        if title and d:
            out.append({"title": title, "link": link, "published": d, "tk": tokens(title)})
    return out, "" if out else "Our site feed had no articles."

def match(a_tokens, b_tokens):
    return same_story(a_tokens, b_tokens) or len(a_tokens & b_tokens) >= 2

def build_gap():
    now = __import__("datetime").datetime.now(F.IST)
    news = json.load(open("site/news.json", encoding="utf-8"))
    ours, note = our_articles()
    yt = news.get("youtube") or {}
    vids = [v for v in (yt.get("videos") or []) + (yt.get("shorts") or []) if v.get("group", "gujarat") == "gujarat"]
    vtk = [(v, tokens(v["title"])) for v in vids]
    rows = []
    for c in news.get("clusters", []):
        if c["section"] not in ("gujarat", "national"):
            continue
        try:
            latest = iso(c["latest"])
        except Exception:
            continue
        if now - latest > timedelta(hours=24):
            continue
        outlets = len(c["items"])
        if outlets < 2 and not c.get("priority"):
            continue
        ctk = [tokens(i["title"]) for i in c["items"]]
        mine = [a for a in (ours or []) if any(match(a["tk"], t) for t in ctk)]
        mv = [v for v, tk in vtk if any(match(tk, t) for t in ctk)]
        firsts = sorted(c["items"], key=lambda i: i["published"])
        first = firsts[0]
        status, lag = "gap", None
        if mine:
            ours_first = min(a["published"] for a in mine)
            lag = round((ours_first - iso(first["published"])).total_seconds() / 60)
            status = "lead" if lag <= 0 else "covered"
        elif ours is None:
            status = "unknown"
        score = outlets + (3 if status == "gap" else 0) + (2 if not mv else 0) + (3 if c.get("priority") else 0)
        if now - latest <= timedelta(hours=3):
            score += 2
        chans = {}
        for v in mv:
            b = chans.setdefault(v["channel"], v)
            if v["views"] > b["views"]:
                chans[v["channel"]] = v
        rows.append({"title": c["title"], "link": c["items"][0]["link"], "section": c["section"], "lang": c["lang"], "latest": c["latest"],
                     "priority": c.get("priority", []), "n": outlets, "status": status, "lag_min": lag, "score": score,
                     "first": {"source": first["source"], "published": first["published"]},
                     "outlets": [{"source": i["source"], "published": i["published"], "link": i["link"]} for i in sorted(c["items"], key=lambda i: i["published"])[:10]],
                     "ours": [{"title": a["title"], "link": a["link"], "published": a["published"].isoformat()} for a in mine[:2]],
                     "videos": [{"channel": ch, "title": v["title"], "url": v["url"], "views": v["views"], "published": v["published"]} for ch, v in list(chans.items())[:6]],
                     "no_video": not mv, "english_only": c["lang"] == "en" and c["section"] == "gujarat"})
    rows.sort(key=lambda r: r["score"], reverse=True)
    rows = rows[:40]
    lags = [r["lag_min"] for r in rows if r["lag_min"] is not None and r["lag_min"] > 0]
    out = {"updated": now.isoformat(), "ours_ok": ours is not None and bool(ours), "ours_n": len(ours or []), "note": note, "rows": rows,
           "summary": {"gap": sum(r["status"] == "gap" for r in rows), "no_video": sum(r["no_video"] for r in rows), "lead": sum(r["status"] == "lead" for r in rows),
                       "covered": sum(r["status"] == "covered" for r in rows), "avg_lag_min": round(sum(lags) / len(lags)) if lags else None}}
    json.dump(out, open("site/gap.json", "w", encoding="utf-8"), ensure_ascii=False)
    try:
        shutil.copy("gap.js", "site/gap.js")
    except Exception as e:
        print("Gap: could not copy gap.js -", type(e).__name__)
    s = out["summary"]
    print(f"Gap: {len(rows)} stories; missing on our site {s['gap']}, no video {s['no_video']}, we lead {s['lead']}; our feed articles {out['ours_n']}")
