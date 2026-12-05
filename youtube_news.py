"""YouTube tab: top videos from Gujarati news channels, ranked by engagement, with ideas for the team.
Used by fetch_news.py. Settings live in youtube_channels.json."""
import sys, json, re, os, hashlib, shutil
from datetime import timedelta
from urllib.request import Request, urlopen
from urllib.parse import quote
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

F = sys.modules.get("fetch_news") or sys.modules["__main__"]      # the main program, so nothing is copied twice
parse_date, clean, is_sports, match_priority = F.parse_date, F.clean, F.is_sports, F.match_priority
tokens, same_story, iso = F.tokens, F.same_story, F.iso
IST, RUNCACHE, UA = F.IST, F.RUNCACHE, F.UA

def ask_claude_with(user):
    old = F.EXPLAINER_SYSTEM
    F.EXPLAINER_SYSTEM = VIDEO_SYSTEM
    try:
        return F.ask_claude(user)
    finally:
        F.EXPLAINER_SYSTEM = old

YT_FILE = "youtube_channels.json"
YT_CACHE = RUNCACHE + "/youtube.json"
YT_AI_CACHE = RUNCACHE + "/youtube_ai.json"
YT_REFRESH_MINUTES = 45
YT_WINDOW_HOURS = 72
INSIGHT_HOURS = 48
YT_PER_CHANNEL_CAP = 4                      # no single channel may fill the Top 10
DEVANAGARI = re.compile("[\\u0900-\\u097F]")      # Hindi letters
GUJARATI_CH = re.compile("[\\u0A80-\\u0AFF]")     # Gujarati letters
VIDEO_TOPICS = [
    ("Crime and police", r"murder|arrest|police|fir\b|crime|rape|robbery|fraud|scam|drugs|kidnap|stabb|accused|suicide|હત્યા|ધરપકડ|પોલીસ|દુષ્કર્મ|છેતરપિંડી|ચોરી|લૂંટ|આરોપી|અપહરણ|ડ્રગ્સ|આપઘાત"),
    ("Accidents and disasters", r"accident|fire\b|blast|collapse|flood|drown|died|dead|killed|tragedy|અકસ્માત|આગ|બ્લાસ્ટ|પૂર|મોત|દુર્ઘટના|ડૂબ"),
    ("Politics", r"bjp|congress|aap\b|election|minister|\bcm\b|mla|assembly|rally|campaign|vote|ભાજપ|કોંગ્રેસ|ચૂંટણી|મુખ્યમંત્રી|વિધાનસભા|મંત્રી|ધારાસભ્ય|આપ\b|રેલી"),
    ("Delimitation and constituencies", r"delimitation|constituenc|સીમાંકન"),
    ("Weather and rain", r"rain|monsoon|cyclone|weather|heat ?wave|cold wave|forecast|વરસાદ|માવઠું|વાવાઝોડું|હવામાન|આગાહી|ઠંડી|ગરમી"),
    ("Courts and legal", r"court|high court|supreme court|verdict|bail|petition|hc\b|કોર્ટ|હાઈકોર્ટ|સુપ્રીમ|જામીન|ચુકાદો"),
    ("Farmers and agriculture", r"farmer|crop|msp|groundnut|cotton|kharif|rabi|ખેડૂત|પાક|મગફળી|કપાસ|ટેકાના ભાવ"),
    ("Education and jobs", r"exam|result|student|school|college|recruitment|job|teacher|gseb|neet|પરીક્ષા|પરિણામ|વિદ્યાર્થી|શાળા|ભરતી|શિક્ષક"),
    ("Health", r"hospital|health|doctor|disease|dengue|covid|virus|હોસ્પિટલ|આરોગ્ય|ડોક્ટર|રોગચાળો"),
    ("Civic issues", r"road|water supply|pothole|garbage|traffic|municipal|corporation|amc\b|smc\b|રસ્તા|પાણી|ખાડા|ટ્રાફિક|કોર્પોરેશન|મહાનગરપાલિકા"),
    ("Business and money", r"sensex|nifty|gold|silver|price|tax|gst|bank|loan|ipo|business|સોનું|ચાંદી|ભાવ|બેંક|વેપાર|ટેક્સ"),
    ("Religion and festivals", r"temple|festival|diwali|navratri|uttarayan|ambaji|somnath|dwarka|મંદિર|તહેવાર|દિવાળી|નવરાત્રી|ઉત્તરાયણ|અંબાજી"),
    ("Wildlife and environment", r"lion|leopard|gir\b|wildlife|forest|pollution|bird|સિંહ|દીપડો|ગીર|વન વિભાગ|પ્રદૂષણ"),
]
VIDEO_TOPIC_RX = [(n, re.compile(p, re.I)) for n, p in VIDEO_TOPICS]
VIDEO_SYSTEM = ("You are a digital video editor for a Gujarat news desk. You get the current best-performing Gujarati news videos on YouTube and the news with no video yet. "
                "Suggest practical video ideas that add something new (an explainer, a ground report, a data angle, a what-next piece), not copies of what exists. "
                "Use only the facts in the lines you are given. Return JSON only.")

def video_topics(title):
    return [n for n, rx in VIDEO_TOPIC_RX if rx.search(title)]

def load_yt_channels():
    try:
        data = json.load(open(YT_FILE, encoding="utf-8"))
    except Exception:
        return []
    return [c for c in data.get("channels", []) if c.get("name") and (c.get("channel_id") or c.get("handle"))]

def iso_seconds(s):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s or "")
    if not m:
        return None
    d, h, mi, sec = (int(x or 0) for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + sec

def yt_api(path, params, key):
    q = "&".join(f"{k}={quote(str(v), safe=',@')}" for k, v in params.items())
    try:
        with urlopen(Request(f"https://www.googleapis.com/youtube/v3/{path}?{q}&key={key}", headers={"User-Agent": UA}), timeout=25) as r:
            return json.loads(r.read())
    except HTTPError as e:
        try:
            reason = json.loads(e.read())["error"]["errors"][0]["reason"]
        except Exception:
            reason = ""
        raise RuntimeError(f"YouTube API {e.code} {reason}".strip())

def name_ok(ch, real):
    return not ch.get("expect") or ch["expect"].lower() in (real or "").lower()

def yt_from_api(channels, key, now):
    raw, status = [], []
    for ch in channels:
        st = {"name": ch["name"], "ok": False, "error": "", "count": 0}
        status.append(st)
        try:
            params = {"part": "snippet,contentDetails"}
            if ch.get("channel_id"):
                params["id"] = ch["channel_id"]
            else:
                params["forHandle"] = "@" + ch["handle"].lstrip("@")
            data = yt_api("channels", params, key)
            if not data.get("items"):
                st["error"] = "channel not found"
                continue
            info = data["items"][0]
            real = info["snippet"].get("title", "")
            if not name_ok(ch, real):
                st["error"] = f"real channel name is '{real}', which does not match - rejected"
                continue
            up = info["contentDetails"]["relatedPlaylists"]["uploads"]
            pl = yt_api("playlistItems", {"part": "contentDetails", "playlistId": up, "maxResults": 50}, key)
            ids = []
            for it in pl.get("items", []):
                d = parse_date(it["contentDetails"].get("videoPublishedAt", ""))
                if d and now - d <= timedelta(hours=YT_WINDOW_HOURS):
                    ids.append(it["contentDetails"]["videoId"])
            if ids:
                vd = yt_api("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(ids[:50])}, key)
                for v in vd.get("items", []):
                    s, sn = v.get("statistics", {}), v["snippet"]
                    num = lambda k: int(s[k]) if k in s else None
                    raw.append({"id": v["id"], "title": clean(sn.get("title", "")), "channel": ch["name"], "published": sn.get("publishedAt", ""),
                                "views": num("viewCount") or 0, "likes": num("likeCount"), "comments": num("commentCount"),
                                "seconds": iso_seconds(v.get("contentDetails", {}).get("duration")), "live": sn.get("liveBroadcastContent", "none")})
                    st["count"] += 1
            st["ok"] = True
        except Exception as e:
            st["error"] = str(e)[:160]
            if "403" in st["error"] or "400" in st["error"]:     # key or quota problem: no point asking again for every channel
                for rest in channels[len(status):]:
                    status.append({"name": rest["name"], "ok": False, "error": st["error"], "count": 0})
                break
    return raw, status

def resolve_handle_page(handle):
    try:
        with urlopen(Request("https://www.youtube.com/@" + handle.lstrip("@"), headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en"}), timeout=20) as r:
            page = r.read(600000).decode("utf-8", "ignore")
        m = re.search(r'"channelId":"(UC[\w-]{20,24})"', page) or re.search(r'channel_id=(UC[\w-]{20,24})', page)
        return m.group(1) if m else None
    except Exception:
        return None

def yt_from_rss(channels, now):
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
    raw, status = [], []
    for ch in channels:
        st = {"name": ch["name"], "ok": False, "error": "", "count": 0}
        status.append(st)
        cid = ch.get("channel_id") or (resolve_handle_page(ch["handle"]) if ch.get("handle") else None)
        if not cid:
            st["error"] = "could not find the channel id - add channel_id to youtube_channels.json"
            continue
        try:
            with urlopen(Request(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}", headers={"User-Agent": UA}), timeout=20) as r:
                root = ET.fromstring(r.read())
            real = root.findtext("a:title", "", ns)
            if not name_ok(ch, real):
                st["error"] = f"real channel name is '{real}', which does not match - rejected"
                continue
            for e in root.findall("a:entry", ns):
                d = parse_date(e.findtext("a:published", "", ns))
                if not d or now - d > timedelta(hours=YT_WINDOW_HOURS):
                    continue
                stats = e.find("m:group/m:community/m:statistics", ns)
                raw.append({"id": e.findtext("yt:videoId", "", ns), "title": clean(e.findtext("a:title", "", ns)), "channel": ch["name"],
                            "published": d.isoformat(), "views": int(stats.get("views", 0)) if stats is not None else 0,
                            "likes": None, "comments": None, "seconds": None, "live": "none"})
                st["count"] += 1
            st["ok"] = True
        except Exception as e:
            st["error"] = f"{type(e).__name__}: {e}"[:160]
    return raw, status

def make_videos(raw, prios, now, metric):
    out = []
    for r in raw:
        d = parse_date(r["published"])
        title = r["title"]
        if not d or not title or not r.get("id"):
            continue
        if now - d > timedelta(hours=YT_WINDOW_HOURS) or d > now + timedelta(minutes=10):
            continue
        if r.get("live") in ("live", "upcoming") or (r.get("seconds") or 0) > 3 * 3600:
            continue
        if re.search(r"\blive\b|લાઈવ|લાઇવ", title, re.I) and (r.get("seconds") is None or r["seconds"] > 2400):
            continue                                  # live shows and long replays are not stories
        if is_sports(title) or (DEVANAGARI.search(title) and not GUJARATI_CH.search(title)):
            continue
        short = bool((r.get("seconds") is not None and r["seconds"] <= 120) or re.search(r"#shorts?\b", title, re.I))
        age_h = max(0.5, (now - d).total_seconds() / 3600)
        engaged = (r["likes"] or 0) + 5 * (r["comments"] or 0) if r.get("likes") is not None else None
        score = engaged if metric == "engaged" else r["views"]
        out.append({"id": r["id"], "title": title, "channel": r["channel"], "published": d.isoformat(), "url": "https://www.youtube.com/watch?v=" + r["id"],
                    "views": r["views"], "likes": r.get("likes"), "comments": r.get("comments"), "engaged": engaged, "score": score or 0,
                    "per_hour": round(r["views"] / age_h), "short": short, "topics": video_topics(title),
                    "priority": match_priority(title, "gujarat", prios)})
    out.sort(key=lambda v: (v["score"], v["views"]), reverse=True)
    return out

def pick_top(videos, n=10):
    top, per = [], {}
    for v in videos:
        if per.get(v["channel"], 0) >= YT_PER_CHANNEL_CAP:
            continue
        per[v["channel"]] = per.get(v["channel"], 0) + 1
        top.append(v)
        if len(top) == n:
            break
    return top

def ai_video_ideas(videos, gaps, now):
    if not os.environ.get("ANTHROPIC_API_KEY", "").strip() or not videos:
        return []
    lines = "\n".join(f"- {v['channel']}: {v['title']} ({v['views']} views, score {v['score']})" for v in videos[:12])
    glines = "\n".join(f"- {g['title']} ({g['outlets']} outlets)" for g in gaps[:6]) or "- none"
    sig = hashlib.md5((lines + glines).encode()).hexdigest()
    try:
        c = json.load(open(YT_AI_CACHE, encoding="utf-8"))
        if c.get("sig") == sig and now - iso(c["fetched"]) < timedelta(minutes=90):
            return c["ideas"]
    except Exception:
        pass
    got = ask_claude_with("Best-performing Gujarati news videos right now:\n" + lines + "\n\nNews that has no video yet:\n" + glines +
                     '\n\nReturn JSON: {"ideas":[{"title":"working video title in English","why":"one sentence","format":"short or long"}]} with 5 ideas.')
    ideas = [{"title": str(i.get("title", ""))[:140], "why": str(i.get("why", ""))[:240], "format": i.get("format", "")}
             for i in (got or {}).get("ideas", []) if i.get("title")][:6]
    if ideas:
        os.makedirs(RUNCACHE, exist_ok=True)
        json.dump({"sig": sig, "fetched": now.isoformat(), "ideas": ideas}, open(YT_AI_CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    return ideas

def build_video_insights(videos, clusters, prios, now, metric):
    recent = [v for v in videos if now - parse_date(v["published"]) <= timedelta(hours=INSIGHT_HOURS)] or videos
    tp = {}
    for v in recent:
        for t in v["topics"]:
            b = tp.setdefault(t, {"topic": t, "videos": 0, "score": 0, "views": 0, "best": v})
            b["videos"] += 1; b["score"] += v["score"]; b["views"] += v["views"]
            if v["score"] > b["best"]["score"]:
                b["best"] = v
    topics = sorted(tp.values(), key=lambda b: b["score"], reverse=True)[:6]
    topics = [{"topic": b["topic"], "videos": b["videos"], "score": b["score"], "views": b["views"],
               "example": {"title": b["best"]["title"], "url": b["best"]["url"], "channel": b["best"]["channel"]}} for b in topics]
    # the same story told by several channels
    groups = []
    for v in recent:
        tk = tokens(v["title"]); v["_tk"] = tk
        for g in groups:
            if any(same_story(tk, m["_tk"]) for m in g):
                g.append(v); break
        else:
            groups.append([v])
    hot = []
    for g in groups:
        chs = sorted({m["channel"] for m in g})
        if len(chs) >= 2:
            best = max(g, key=lambda m: m["score"])
            hot.append({"title": best["title"], "url": best["url"], "channels": chs, "videos": len(g), "views": sum(m["views"] for m in g), "score": sum(m["score"] for m in g)})
    hot.sort(key=lambda h: (len(h["channels"]), h["score"]), reverse=True)
    for v in recent:
        v.pop("_tk", None)
    # priority topics
    prio = []
    for p in prios:
        vs = [v for v in recent if p["name"] in v["priority"]]
        row = {"topic": p["name"], "videos": len(vs), "channels": sorted({v["channel"] for v in vs}), "views": sum(v["views"] for v in vs)}
        if vs:
            b = max(vs, key=lambda v: v["score"]); row["best"] = {"title": b["title"], "url": b["url"], "channel": b["channel"]}
        prio.append(row)
    # news with no video yet
    gaps = []
    vtk = [tokens(v["title"]) for v in videos]
    for c in clusters:
        if c["section"] not in ("gujarat", "national"):
            continue
        try:
            if now - iso(c["latest"]) > timedelta(hours=12):
                continue
        except Exception:
            continue
        outlets = len(c["items"])
        if not (c["priority"] or outlets >= 3 or (c["section"] == "gujarat" and outlets >= 2)):
            continue
        ctk = [tokens(i["title"]) for i in c["items"]]
        if any(len(a & b) >= 2 or same_story(a, b) for a in ctk for b in vtk):
            continue
        gaps.append({"title": c["title"], "outlets": outlets, "priority": c["priority"], "section": c["section"], "latest": c["latest"],
                     "link": c["items"][0]["link"], "boost": c.get("boost", 0)})
    gaps.sort(key=lambda g: (g["boost"], g["outlets"]), reverse=True)
    gaps = gaps[:8]
    # format and timing
    top30 = recent[:30]
    sh = [v["score"] for v in recent if v["short"]]; lg = [v["score"] for v in recent if not v["short"]]
    hours = {}
    for v in top30:
        h = parse_date(v["published"]).astimezone(IST).hour
        hours[h] = hours.get(h, 0) + 1
    fmt = {"short_share_top10": sum(1 for v in recent[:10] if v["short"]), "avg_short": round(sum(sh) / len(sh)) if sh else None,
           "avg_long": round(sum(lg) / len(lg)) if lg else None, "n_short": len(sh), "n_long": len(lg),
           "best_hours": [h for h, _ in sorted(hours.items(), key=lambda x: -x[1])[:3]]}
    # plain ideas
    ideas = []
    for g in gaps[:3]:
        ideas.append({"title": g["title"], "why": f"{g['outlets']} {'outlet reports' if g['outlets'] == 1 else 'outlets report'} this and no channel has a matching video yet. Be first with a quick explainer or ground report."})
    for h in hot[:2]:
        ideas.append({"title": "A new angle on: " + h["title"], "why": f"{len(h['channels'])} channels already made videos on this. Offer what they did not: what happens next, who is affected, or the data."})
    if topics:
        t = topics[0]
        ideas.append({"title": f"More on '{t['topic']}'", "why": f"This topic has the highest total score in the last {INSIGHT_HOURS} hours ({t['videos']} videos)."})
    return {"topics": topics, "hot": hot[:5], "priority": prio, "gaps": gaps, "format": fmt, "ideas_auto": ideas[:6],
            "ideas_ai": ai_video_ideas(recent, gaps, now), "window_hours": INSIGHT_HOURS, "metric": metric}

def youtube_block(clusters, prios, now):
    try:
        os.makedirs("site", exist_ok=True)
        shutil.copy("youtube.js", "site/youtube.js")          # the page needs this file next to index.html
    except Exception as e:
        print("YouTube: could not copy youtube.js -", type(e).__name__)
    channels = load_yt_channels()
    if not channels:
        return {"ok": False, "note": "No channels listed in youtube_channels.json", "videos": [], "channels": []}
    key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    sig = hashlib.md5((json.dumps(channels, sort_keys=True, ensure_ascii=False) + ("api" if key else "rss")).encode()).hexdigest()
    cache = None
    try:
        cache = json.load(open(YT_CACHE, encoding="utf-8"))
    except Exception:
        pass
    if cache and cache.get("sig") == sig and now - iso(cache["fetched"]) < timedelta(minutes=YT_REFRESH_MINUTES):
        raw, status, mode, note = cache["raw"], cache["status"], cache["mode"], cache.get("note", "")
        print("YouTube: reusing videos saved", int((now - iso(cache["fetched"])).total_seconds() // 60), "minutes ago")
    else:
        raw, status, mode, note = [], [], "rss", ""
        if key:
            raw, status = yt_from_api(channels, key, now)
            mode = "api"
            if not any(s["ok"] for s in status):
                note = "The YouTube API key was not accepted or its daily limit is used up (" + (status[0]["error"] if status else "") + "). Showing the public feed instead."
                mode = "rss"
        if mode == "rss":
            raw, status = yt_from_rss(channels, now)
        if not any(s["ok"] for s in status) and cache and cache.get("raw"):
            raw, status, mode = cache["raw"], cache["status"], cache["mode"]
            note = "YouTube could not be reached this time. Showing the last videos that were saved."
        else:
            os.makedirs(RUNCACHE, exist_ok=True)
            json.dump({"sig": sig, "fetched": now.isoformat(), "raw": raw, "status": status, "mode": mode, "note": note},
                      open(YT_CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    metric = "engaged" if mode == "api" else "views"
    videos = make_videos(raw, prios, now, metric)
    top = pick_top(videos)
    insights = build_video_insights(videos, clusters, prios, now, metric)
    print(f"YouTube: {mode} mode - " + ", ".join(f"{s['name']} {s['count']}" + ("" if s["ok"] else f" (FAILED: {s['error']})") for s in status))
    return {"ok": bool(videos), "mode": mode, "metric": metric, "note": note, "updated": now.isoformat(), "window_hours": YT_WINDOW_HOURS,
            "considered": len(videos), "channels": status, "videos": top, "insights": insights}
    
def safe_block(clusters, prios, now):
    try:
        return youtube_block(clusters, prios, now)
    except Exception as e:                       # YouTube must never stop the news from updating
        print("YouTube: failed -", type(e).__name__, str(e)[:150])
        return {"ok": False, "note": "The YouTube part could not be built this time.", "videos": [], "channels": []}
