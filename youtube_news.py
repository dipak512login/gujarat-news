"""YouTube tab: top videos and Shorts from Gujarati news channels, ranked by engagement,
plus explainer ideas built from what other channels, Google Trends and the news are doing.
Used by fetch_news.py (through run.py). Settings live in youtube_channels.json."""
import sys, json, re, os, hashlib, shutil, threading
from datetime import timedelta, timezone, datetime
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.parse import quote
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

F = sys.modules.get("fetch_news") or sys.modules["__main__"]      # the main program, so nothing is copied twice
parse_date, clean, is_sports, match_priority = F.parse_date, F.clean, F.is_sports, F.match_priority
tokens, same_story, iso = F.tokens, F.same_story, F.iso
IST, RUNCACHE, UA = F.IST, F.RUNCACHE, F.UA

YT_FILE = "youtube_channels.json"
YT_CACHE = RUNCACHE + "/youtube.json"
YT_AI_CACHE = RUNCACHE + "/youtube_ai.json"
YT_IDS = RUNCACHE + "/yt_ids.json"                 # channel ids found by name, remembered between runs
YT_REFRESH_MINUTES = 20
YT_WINDOW_HOURS = 72
INSIGHT_HOURS = 48
YT_PER_CHANNEL_CAP = 4                             # no single channel may fill a Top 10
SHORT_SECONDS = 180                                # YouTube Shorts can be up to 3 minutes
DEVANAGARI = re.compile("[\\u0900-\\u097F]")      # Hindi letters
GUJARATI_CH = re.compile("[\\u0A80-\\u0AFF]")     # Gujarati letters
EXPLAINER_RX = re.compile("explained|explainer|explains|what is|what are|why |how |decoded|understand|analysis|in 5 points|in 3 points|"
                          "\u0938\u092e\u091d|\u0915\u094d\u092f\u094b\u0902|\u0915\u0948\u0938\u0947|\u0915\u094d\u092f\u093e \u0939\u0948|\u0935\u093f\u0936\u094d\u0932\u0947\u0937\u0923|"
                          "\u0ab8\u0aae\u0a9c\u0acb|\u0ab6\u0ac1\u0a82 \u0a9b\u0ac7|\u0a95\u0ac7\u0aae|\u0a95\u0a88 \u0ab0\u0ac0\u0aa4\u0ac7|\u0ab6\u0abe \u0aae\u0abe\u0a9f\u0ac7", re.I)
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
VIDEO_SYSTEM = ("You are a digital video editor for a Gujarat news desk. You get story ideas with the evidence found for each: how many outlets report it, "
                "whether it trends on Google, whether Gujarati channels already have a video, and which explainer-style videos work on other channels. "
                "Rewrite each idea as a practical video idea in the style named for it: The Lallantop (simple Q&A, 'what is the full matter'), Indian Express Explained (what happened, why it matters, what changes), "
                "BBC (ground report, reality check, human story), a data explainer, or a feature on a viral theme. It must add something new and not copy an existing video. "
                "Use only the facts in the lines you are given. Return JSON only.")
_lock = threading.Lock()

def ask_claude_with(user):
    old = F.EXPLAINER_SYSTEM
    F.EXPLAINER_SYSTEM = VIDEO_SYSTEM
    try:
        return F.ask_claude(user)
    finally:
        F.EXPLAINER_SYSTEM = old

def video_topics(title):
    return [n for n, rx in VIDEO_TOPIC_RX if rx.search(title)]

def nfmt(n):
    return f"{n:,}" if isinstance(n, int) else "n/a"

def load_yt_channels():
    try:
        data = json.load(open(YT_FILE, encoding="utf-8"))
    except Exception:
        return []
    out = []
    for c in data.get("channels", []):
        if c.get("name") and (c.get("channel_id") or c.get("handle") or c.get("search")) and c.get("enabled", True):
            out.append({**c, "group": c.get("group", "gujarat")})
    return out

def load_ids():
    try:
        d = json.load(open(YT_IDS, encoding="utf-8"))
    except Exception:
        d = {}
    return {"ok": d.get("ok", {}), "fail": d.get("fail", {})}

def save_ids(ids):
    os.makedirs(RUNCACHE, exist_ok=True)
    json.dump(ids, open(YT_IDS, "w", encoding="utf-8"), ensure_ascii=False)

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

def first_item(data):
    return (data.get("items") or [None])[0]

def find_channel(ch, key, now, ids, st):
    """Finds the real channel: by id, then by @handle, then (once a day at most) by searching its name. Every match must pass the 'expect' name check."""
    part = "snippet,contentDetails,statistics"
    cid = ch.get("channel_id") or ids["ok"].get(ch["name"])
    if cid:
        info = first_item(yt_api("channels", {"part": part, "id": cid}, key))
        if info is None:
            st["error"] = "channel not found"
        elif not name_ok(ch, info["snippet"].get("title", "")):
            st["error"] = f"real channel name is '{info['snippet'].get('title', '')}', which does not match - rejected"
            info = None
        else:
            st["via"] = "id"
            return info
        if ch.get("channel_id"):
            return None                              # an id you typed is never replaced by a guess
    if ch.get("handle"):
        info = first_item(yt_api("channels", {"part": part, "forHandle": "@" + ch["handle"].lstrip("@")}, key))
        if info is not None and name_ok(ch, info["snippet"].get("title", "")):
            st["via"], st["error"] = "handle", ""
            return info
        if info is not None:
            st["error"] = f"@{ch['handle']} is '{info['snippet'].get('title', '')}', which does not match"
    if ch.get("search") or not ch.get("handle"):
        with _lock:
            failed = ids["fail"].get(ch["name"])
        if failed and now - iso(failed) < timedelta(hours=24):
            st["error"] = (st["error"] + "; " if st["error"] else "") + "not found by name earlier today - add channel_id to youtube_channels.json"
            return None
        found = yt_api("search", {"part": "snippet", "type": "channel", "q": ch.get("search") or ch["name"], "maxResults": 5}, key)
        cand = [it["snippet"]["channelId"] for it in found.get("items", []) if it.get("snippet", {}).get("channelId")]
        if cand:
            full = yt_api("channels", {"part": part, "id": ",".join(cand)}, key)
            by_id = {it["id"]: it for it in full.get("items", [])}
            for c in cand:
                it = by_id.get(c)
                if it is not None and name_ok(ch, it["snippet"].get("title", "")):
                    with _lock:
                        ids["ok"][ch["name"]] = c
                    st["via"], st["error"] = "search", ""
                    return it
        with _lock:
            ids["fail"][ch["name"]] = now.isoformat()
        st["error"] = "no channel with a matching name was found - add channel_id to youtube_channels.json"
    return None

def channel_stats(hist, info, now):
    """Plain numbers about how one channel works, from its last ~50 uploads. 'usual' = the median views of videos older than 3 days."""
    vids = []
    for r in hist:
        d = parse_date(r["published"])
        if not d or r.get("live") not in (None, "none") or d > now:
            continue
        r = dict(r); r["_d"] = d; r["_short"] = (r.get("seconds") or 0) <= SHORT_SECONDS
        vids.append(r)
    if len(vids) < 3:
        return {"n": len(vids)}
    def med(a):
        a = sorted(a); n = len(a)
        return None if not n else (a[n // 2] if n % 2 else round((a[n // 2 - 1] + a[n // 2]) / 2))
    old = [v for v in vids if now - v["_d"] >= timedelta(hours=72)]
    pool = old if len(old) >= 5 else vids
    span = max(1.0, (now - min(v["_d"] for v in vids)).total_seconds() / 86400)
    longs = [v for v in pool if not v["_short"]]; shorts = [v for v in pool if v["_short"]]
    usual_all = med([v["views"] for v in pool])
    hit = sum(1 for v in pool if usual_all and v["views"] >= 2 * usual_all)
    hours = {}
    for v in vids:
        h = v["_d"].astimezone(IST).hour
        hours[h] = hours.get(h, 0) + 1
    topics = {}
    for v in vids:
        for t in video_topics(v["title"]):
            topics[t] = topics.get(t, 0) + 1
    best = max(pool, key=lambda v: v["views"])
    longsec = [v["seconds"] for v in vids if not v["_short"] and v.get("seconds")]
    subs = None
    try:
        subs = int(info.get("statistics", {}).get("subscriberCount"))
    except Exception:
        pass
    return {"n": len(vids), "days": round(span, 1), "per_day": round(len(vids) / span, 1),
            "short_share": round(100 * sum(1 for v in vids if v["_short"]) / len(vids)),
            "usual_long": med([v["views"] for v in longs]) if len(longs) >= 3 else None, "n_long": len(longs),
            "usual_short": med([v["views"] for v in shorts]) if len(shorts) >= 3 else None, "n_short": len(shorts),
            "hit_rate": round(100 * hit / len(pool)) if pool else None, "sampled": len(pool),
            "hours": [h for h, _ in sorted(hours.items(), key=lambda x: -x[1])[:3]],
            "topics": [t for t, _ in sorted(topics.items(), key=lambda x: -x[1])[:3]],
            "avg_long_min": round(sum(longsec) / len(longsec) / 60, 1) if longsec else None,
            "best": {"title": best["title"][:90], "views": best["views"], "url": "https://www.youtube.com/watch?v=" + best["id"]},
            "subs": subs}

def yt_one_api(ch, key, now, ids):
    st = {"name": ch["name"], "group": ch["group"], "ok": False, "error": "", "count": 0, "real": "", "via": ""}
    raw = []
    try:
        info = find_channel(ch, key, now, ids, st)
        if info is None:
            return raw, st
        st["real"] = info["snippet"].get("title", "")
        up = info["contentDetails"]["relatedPlaylists"]["uploads"]
        pl = yt_api("playlistItems", {"part": "contentDetails", "playlistId": up, "maxResults": 50}, key)
        allv = []
        for it in pl.get("items", []):
            d = parse_date(it["contentDetails"].get("videoPublishedAt", ""))
            if d:
                allv.append(it["contentDetails"]["videoId"])
        hist = []
        if allv:
            vd = yt_api("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(allv[:50])}, key)
            for v in vd.get("items", []):
                s, sn = v.get("statistics", {}), v["snippet"]
                num = lambda k: int(s[k]) if k in s else None
                rec = {"id": v["id"], "title": clean(sn.get("title", "")), "channel": ch["name"], "group": ch["group"], "published": sn.get("publishedAt", ""),
                       "views": num("viewCount") or 0, "likes": num("likeCount"), "comments": num("commentCount"),
                       "seconds": iso_seconds(v.get("contentDetails", {}).get("duration")), "live": sn.get("liveBroadcastContent", "none")}
                d = parse_date(rec["published"])
                hist.append(rec)
                if d and now - d <= timedelta(hours=YT_WINDOW_HOURS):
                    raw.append(rec)
                    st["count"] += 1
        try:
            st["stats"] = channel_stats(hist, info, now)
            ref = st["stats"]
            for r in raw:                              # how far each recent video is above this channel's usual
                d = parse_date(r["published"])
                if not d or now - d < timedelta(hours=24) or r.get("live") != "none":
                    continue
                shortv = (r.get("seconds") or 0) <= SHORT_SECONDS
                base = ref.get("usual_short") if shortv else ref.get("usual_long")
                if base and base >= 500:
                    r["vs_usual"] = round(r["views"] / base, 1)
        except Exception as e:
            print("YouTube: channel stats failed for", ch["name"], str(e)[:80])
        st["ok"] = True
        st["error"] = ""
    except Exception as e:
        st["error"] = str(e)[:160]
    return raw, st

def yt_from_api(channels, key, now):
    ids = load_ids()
    with ThreadPoolExecutor(max_workers=6) as ex:
        results = list(ex.map(lambda ch: yt_one_api(ch, key, now, ids), channels))
    save_ids(ids)
    return [v for r, _ in results for v in r], [s for _, s in results]

def resolve_handle_page(handle):
    try:
        with urlopen(Request("https://www.youtube.com/@" + handle.lstrip("@"), headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en"}), timeout=20) as r:
            page = r.read(600000).decode("utf-8", "ignore")
        m = re.search(r'"channelId":"(UC[\w-]{20,24})"', page) or re.search(r'channel_id=(UC[\w-]{20,24})', page)
        return m.group(1) if m else None
    except Exception:
        return None

def yt_one_rss(ch, now, ids):
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
    st = {"name": ch["name"], "group": ch["group"], "ok": False, "error": "", "count": 0, "real": "", "via": "feed"}
    raw = []
    cid = ch.get("channel_id") or ids["ok"].get(ch["name"]) or (resolve_handle_page(ch["handle"]) if ch.get("handle") else None)
    if not cid:
        st["error"] = "could not find the channel id - add channel_id to youtube_channels.json"
        return raw, st
    try:
        with urlopen(Request(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}", headers={"User-Agent": UA}), timeout=20) as r:
            root = ET.fromstring(r.read())
        real = root.findtext("a:title", "", ns)
        st["real"] = real
        if not name_ok(ch, real):
            st["error"] = f"real channel name is '{real}', which does not match - rejected"
            return raw, st
        for e in root.findall("a:entry", ns):
            d = parse_date(e.findtext("a:published", "", ns))
            if not d or now - d > timedelta(hours=YT_WINDOW_HOURS):
                continue
            stats = e.find("m:group/m:community/m:statistics", ns)
            raw.append({"id": e.findtext("yt:videoId", "", ns), "title": clean(e.findtext("a:title", "", ns)), "channel": ch["name"], "group": ch["group"],
                        "published": d.isoformat(), "views": int(stats.get("views", 0)) if stats is not None else 0,
                        "likes": None, "comments": None, "seconds": None, "live": "none"})
            st["count"] += 1
        st["ok"] = True
    except Exception as e:
        st["error"] = f"{type(e).__name__}: {e}"[:160]
    return raw, st

def yt_from_rss(channels, now):
    ids = load_ids()
    with ThreadPoolExecutor(max_workers=6) as ex:
        results = list(ex.map(lambda ch: yt_one_rss(ch, now, ids), channels))
    return [v for r, _ in results for v in r], [s for _, s in results]

def make_videos(raw, prios, now, metric):
    out = []
    for r in raw:
        d = parse_date(r["published"])
        title = r["title"]
        group = r.get("group", "gujarat")
        if not d or not title or not r.get("id"):
            continue
        if now - d > timedelta(hours=YT_WINDOW_HOURS) or d > now + timedelta(minutes=10):
            continue
        if r.get("live") in ("live", "upcoming") or (r.get("seconds") or 0) > 3 * 3600:
            continue
        if re.search(r"\blive\b|\u0ab2\u0abe\u0a88\u0ab5|\u0ab2\u0abe\u0a87\u0ab5", title, re.I) and (r.get("seconds") is None or r["seconds"] > 2400):
            continue                                  # live shows and long replays are not stories
        if is_sports(title):
            continue
        if group == "gujarat" and DEVANAGARI.search(title) and not GUJARATI_CH.search(title):
            continue                                  # no Hindi videos in the Gujarati channel lists
        short = bool((r.get("seconds") is not None and r["seconds"] <= SHORT_SECONDS) or re.search(r"#shorts?\b", title, re.I))
        age_h = max(0.5, (now - d).total_seconds() / 3600)
        engaged = (r["likes"] or 0) + 5 * (r["comments"] or 0) if r.get("likes") is not None else None
        score = engaged if metric == "engaged" else r["views"]
        out.append({"id": r["id"], "title": title, "channel": r["channel"], "group": group, "published": d.isoformat(),
                    "url": "https://www.youtube.com/watch?v=" + r["id"], "thumb": "https://i.ytimg.com/vi/" + r["id"] + "/mqdefault.jpg",
                    "views": r["views"], "likes": r.get("likes"), "comments": r.get("comments"), "seconds": r.get("seconds"), "engaged": engaged, "score": score or 0,
                    "per_hour": round(r["views"] / age_h), "vs_usual": r.get("vs_usual"), "short": short, "topics": video_topics(title),
                    "priority": match_priority(title, "gujarat", prios) if group == "gujarat" else []})
    out.sort(key=lambda v: (v["score"], v["views"]), reverse=True)
    return out

def pick_top(videos, n=10, cap=YT_PER_CHANNEL_CAP):
    top, per = [], {}
    for v in videos:
        if per.get(v["channel"], 0) >= cap:
            continue
        per[v["channel"]] = per.get(v["channel"], 0) + 1
        top.append(v)
        if len(top) == n:
            break
    return top

def load_trends():
    try:
        data = json.load(open(F.TRENDS_CACHE_FILE, encoding="utf-8"))["data"]
    except Exception:
        return []
    out = []
    for g in data:
        if g.get("geo") not in ("IN-GJ", "IN"):
            continue
        for t in g.get("items", []):
            if t.get("sports"):
                continue
            out.append({"geo": g["name"], "query": t["query"], "traffic": t.get("traffic", ""), "news": t.get("news", []), "tk": tokens(t["query"])})
    return out

# ---------- idea styles: how BBC, Indian Express and The Lallantop would tell the story ----------
STYLES = {
    "lallantop": {"style": "The Lallantop style", "tag": "Simple Q&A, full story",
                  "title": "{h}: \u0a86\u0a96\u0acb \u0aae\u0abe\u0aae\u0ab2\u0acb \u0ab6\u0ac1\u0a82 \u0a9b\u0ac7?",
                  "hook": "\u0ab6\u0ac1\u0a82 \u0a9b\u0ac7 \u0a86\u0a96\u0acb \u0aae\u0abe\u0aae\u0ab2\u0acb? 3 \u0aae\u0abf\u0aa8\u0abf\u0a9f\u0aae\u0abe\u0a82 \u0ab8\u0aae\u0a9c\u0acb. (Talk like a friend, not an anchor.)",
                  "beats": ["Open with the one question everybody is asking", "Timeline: what happened, in order, with dates and names on screen",
                            "Who said what, and what happens next"], "format": "long"},
    "express": {"style": "Indian Express: Explained", "tag": "What it means, who is affected",
                "title": "Explained: {h}",
                "hook": "What happened, why it matters, and what changes for ordinary people.",
                "beats": ["What exactly happened, in two lines", "Why it matters: who gains, who loses",
                          "What the law, rule or numbers say, and what to watch next"], "format": "long"},
    "bbc": {"style": "BBC style: ground report", "tag": "People, place and proof",
            "title": "Ground report: {h}",
            "hook": "Go to the place, let the people involved speak, then check the claims.",
            "beats": ["Open on the place and one person's story", "Reality check: what is verified and what is only claimed",
                      "What officials say and what people still need"], "format": "long"},
    "data": {"style": "Data explainer", "tag": "One number, then the context",
             "title": "By the numbers: {h}",
             "hook": "Start with one big number, then compare it with last year or another state.",
             "beats": ["The big number as the hook", "Compare: last year, other states, other cities", "What it means for a family"], "format": "short"},
    "feature": {"style": "Feature: ride the trend", "tag": "Not news, but people love it",
                "title": "{h}",
                "hook": "This theme is already going viral in Gujarat. Give it a people-first Gujarat angle.",
                "beats": ["Show the viral moment in the first 3 seconds", "Meet the person or place behind it", "End with a question for viewers to comment on"], "format": "short"},
}
TOPIC_STYLE = {"Crime and police": "lallantop", "Accidents and disasters": "bbc", "Politics": "express", "Delimitation and constituencies": "express",
               "Weather and rain": "bbc", "Courts and legal": "express", "Farmers and agriculture": "bbc", "Education and jobs": "lallantop",
               "Health": "bbc", "Civic issues": "bbc", "Business and money": "data", "Religion and festivals": "bbc", "Wildlife and environment": "bbc"}

def style_idea(headline, topics, section="", seed=0):
    key = next((TOPIC_STYLE[t] for t in topics if t in TOPIC_STYLE), None)
    if key is None:
        key = "express" if section == "national" else ("lallantop", "bbc")[seed % 2]
    st = STYLES[key]
    h = headline.strip()[:100]
    return {"style": st["style"], "style_key": key, "style_tag": st["tag"], "title": st["title"].format(h=h), "hook": st["hook"], "beats": list(st["beats"]), "format": st["format"]}

YT_CATS = {"1": "Film", "2": "Cars", "10": "Music", "15": "Pets", "19": "Travel", "20": "Gaming", "22": "People and vlogs", "23": "Comedy", "24": "Entertainment",
           "25": "News", "26": "How-to", "27": "Education", "28": "Science and tech", "29": "Social causes"}
VIRAL_FILE = RUNCACHE + "/yt_viral.json"
STORY_FILE = "story_channels.json"
VIRAL_STATS_MINUTES, VIRAL_VERSION = 120, 4
STORY_FORMATS = [  # (label, pattern): first match wins
    ("Podcast", r"podcast|પોડકાસ્ટ"),
    ("Interview", r"interview|ઇન્ટરવ્યૂ|ઇન્ટરવ્યુ|મુલાકાત|વાર્તાલાપ|સંવાદ"),
    ("Documentary", r"documentary|ડોક્યુમેન્ટરી|ડોક્યુમેન્ટ્રી|ડોક્યુમેંટરી"),
    ("Human story", r"કહાણી|કહાની|સંઘર્ષ|સફળતા|પ્રેરણા|inspiring|success story|story of|real story|journey|સફર|જીવનકથા"),
    ("Vlog", r"vlog|વ્લોગ|વ્લૉગ"),
    ("Fashion", r"fashion|ફેશન|styling|સ્ટાઇલ"),
    ("Lifestyle", r"lifestyle|લાઇફસ્ટાઇલ|ખાણીપીણી|street food|recipe|રેસીપી|travel|ટ્રાવેલ|home tour"),
    ("Show", r"\bshow\b|શો\b|episode|એપિસોડ|web series|વેબ સીરીઝ|talk"),
]
NOT_STORY = re.compile(r"garba|ગરબા|bhajan|ભજન|\bsong\b|ગીત|dj\b|status|reels?\b|shorts?\b|trailer|full movie|ફિલ્મ|natak|નાટક|comedy|કોમેડી|jokes?|ipl|cricket|live", re.I)

def story_format(text):
    for label, pat in STORY_FORMATS:
        if re.search(pat, text, re.I):
            return label
    return ""

def load_story_cfg():
    try:
        c = json.load(open(STORY_FILE, encoding="utf-8"))
    except Exception:
        return None
    c["channels"] = [x for x in c.get("channels", []) if x.get("name") and (x.get("channel_id") or x.get("handle") or x.get("search")) and x.get("enabled", True)]
    return c

SHOW_CACHE = "story_shows.json"

def show_ids(channel_id, cfg, key, now, hours):
    """Feature-show videos of a news channel. One search per channel, repeated at most every 12 hours (a search costs 100 quota units)."""
    path = os.path.join(RUNCACHE, SHOW_CACHE)
    try:
        cache = json.load(open(path, encoding="utf-8"))
    except Exception:
        cache = {}
    ent = cache.get(channel_id)
    if ent and now - iso(ent["at"]) < timedelta(hours=12) and ent.get("q") == cfg.get("show_queries"):
        return ent["ids"]
    after = (now - timedelta(hours=hours)).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    r = yt_api("search", {"part": "id", "type": "video", "channelId": channel_id, "q": cfg.get("show_queries", ""), "order": "viewCount",
                          "publishedAfter": after, "maxResults": 25}, key)
    ids = [i["id"]["videoId"] for i in r.get("items", []) if i.get("id", {}).get("videoId")]
    cache[channel_id] = {"at": now.isoformat(), "q": cfg.get("show_queries"), "ids": ids}
    os.makedirs(RUNCACHE, exist_ok=True)
    with _lock:
        json.dump(cache, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    return ids

def story_one(ch, cfg, key, now, ids):
    """One curated channel: checks its size, then keeps its recent videos that are real stories/shows and clearly popular."""
    st = {"name": ch["name"], "kind": ch.get("kind", ""), "ok": False, "error": "", "subs": None, "count": 0, "real": ""}
    out = []
    try:
        info = find_channel({**ch, "group": "gujarat"}, key, now, ids, st)
        if info is None:
            return out, st
        st["real"] = info["snippet"].get("title", "")
        stats = first_item(yt_api("channels", {"part": "statistics", "id": info["id"]}, key)) or {}
        cs = stats.get("statistics", {})
        st["subs"] = None if cs.get("hiddenSubscriberCount") else int(cs.get("subscriberCount", 0))
        small = False
        if st["subs"] is not None and st["subs"] < cfg.get("min_subs", 50000):
            if st["subs"] < cfg.get("small_subs", 10000):
                st["error"] = f"skipped: only {st['subs']:,} subscribers (minimum {cfg.get('small_subs', 10000):,})"
                return out, st
            small = True                                  # small channel: only clear hits count (3x its usual views)
        hours = cfg.get("hours", 168)
        if ch.get("shows"):                               # news channel: it uploads hundreds a day, so search only its feature shows (cached 12 h)
            vids = show_ids(info["id"], cfg, key, now, hours)
        else:
            up = info["contentDetails"]["relatedPlaylists"]["uploads"]
            pl = yt_api("playlistItems", {"part": "contentDetails", "playlistId": up, "maxResults": 50}, key)
            vids = [it["contentDetails"]["videoId"] for it in pl.get("items", [])]
        rows = yt_api("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(vids)}, key).get("items", []) if vids else []
        old = sorted(int(v.get("statistics", {}).get("viewCount", 0)) for v in rows
                     if (parse_date(v["snippet"].get("publishedAt", "")) or now) < now - timedelta(hours=72))
        base = old[len(old) // 2] if len(old) >= 3 else None            # this channel's usual views for a video
        for v in rows:
            sn, s = v["snippet"], v.get("statistics", {})
            d = parse_date(sn.get("publishedAt", ""))
            title = clean(sn.get("title", ""))
            if not d or not title or now - d > timedelta(hours=hours) or sn.get("liveBroadcastContent", "none") != "none":
                continue
            if (DEVANAGARI.search(title) and not GUJARATI_CH.search(title)) or (NOT_STORY.search(title) and not ch.get("keep_all")) or is_sports(title):
                continue
            secs = iso_seconds(v.get("contentDetails", {}).get("duration"))
            if secs is None or secs < 240 or secs > 4 * 3600:
                continue
            fmt = story_format(title + " " + " ".join(sn.get("tags", [])[:10]))
            if ch.get("require_format") and not fmt:
                continue
            views = int(s.get("viewCount", 0))
            ratio = round(views / base, 1) if base else None
            if ch.get("shows"):
                if views < cfg.get("show_min_views", 8000):
                    continue
            elif small:
                if not (ratio and ratio >= 3 and views >= 3000):
                    continue
            elif views < cfg.get("min_views", 5000) and not (ratio and ratio >= 2.5 and views >= 3000):
                continue
            age_h = max(0.5, (now - d).total_seconds() / 3600)
            label = fmt if fmt in ("Documentary", "Interview", "Fashion") else (ch.get("kind") or fmt)
            if label == "Benchmark":
                label = "Feature"
            out.append({"id": v["id"], "title": title, "channel": st["real"] or ch["name"], "published": d.isoformat(), "views": views,
                        "likes": int(s["likeCount"]) if "likeCount" in s else None, "comments": int(s["commentCount"]) if "commentCount" in s else None,
                        "seconds": secs, "short": False, "per_hour": round(views / age_h), "format": label, "category": label,
                        "vs_avg": ratio, "subs": st["subs"], "url": "https://www.youtube.com/watch?v=" + v["id"],
                        "thumb": "https://i.ytimg.com/vi/" + v["id"] + "/mqdefault.jpg"})
        st["ok"] = True
        st["count"] = len(out)
    except Exception as e:
        st["error"] = str(e)[:140]
    return out, st

def viral_block(key, news_names, now):
    """Stories & shows: recent Gujarati human stories, podcasts, interviews, documentaries, lifestyle and vlogs from a curated channel list (story_channels.json)."""
    if not key:
        return {"items": [], "channels": [], "note": "This tab needs the YouTube API key (YOUTUBE_API_KEY)."}
    cfg = load_story_cfg()
    if not cfg or not cfg["channels"]:
        return {"items": [], "channels": [], "note": "No channels listed in story_channels.json."}
    try:
        cache = json.load(open(VIRAL_FILE, encoding="utf-8"))
        if cache.get("v") != VIRAL_VERSION or cache.get("sig") != hashlib.md5(json.dumps(cfg, sort_keys=True, ensure_ascii=False).encode()).hexdigest():
            cache = {}
    except Exception:
        cache = {}
    sig = hashlib.md5(json.dumps(cfg, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    try:
        if cache.get("items") is not None and now - iso(cache["stats_at"]) < timedelta(minutes=VIRAL_STATS_MINUTES):
            return {"items": cache["items"], "channels": cache.get("channels", []), "note": cache.get("note", "")}
        ids = load_ids()
        with ThreadPoolExecutor(max_workers=5) as ex:
            res = list(ex.map(lambda ch: story_one(ch, cfg, key, now, ids), cfg["channels"]))
        save_ids(ids)
        chans = [st for _, st in res]
        allv = sorted([v for r, _ in res for v in r], key=lambda x: (x["per_hour"], x["views"]), reverse=True)
        items, per, kinds = [], {}, {}
        for x in allv:   # at most 3 per channel and 8 per kind, so one kind (say celebrities) cannot fill the tab
            if per.get(x["channel"], 0) >= 3 or kinds.get(x["format"], 0) >= 8:
                continue
            per[x["channel"]] = per.get(x["channel"], 0) + 1
            kinds[x["format"]] = kinds.get(x["format"], 0) + 1
            items.append(x)
            if len(items) == 48:
                break
        bad = [c["name"] for c in chans if not c["ok"] and "skipped" not in c["error"]]
        note = ("" if items else f"No popular Gujarati story or show videos in the last {cfg.get('hours', 168) // 24} days from the {len(chans)} channels checked.")
        if bad:
            note = (note + " " if note else "") + f"{len(bad)} channel(s) could not be found - see the list below and add their channel_id in story_channels.json."
        os.makedirs(RUNCACHE, exist_ok=True)
        json.dump({"v": VIRAL_VERSION, "sig": sig, "stats_at": now.isoformat(), "items": items, "channels": chans, "note": note},
                  open(VIRAL_FILE, "w", encoding="utf-8"), ensure_ascii=False)
        print("YouTube stories:", len(items), "videos from", sum(1 for c in chans if c["ok"]), "of", len(chans), "channels; not found:", bad)
        return {"items": items, "channels": chans, "note": note}
    except Exception as e:
        print("YouTube stories: failed -", str(e)[:150])
        return {"items": cache.get("items") or [], "channels": cache.get("channels", []), "note": "Could not refresh this time." if cache.get("items") else "Could not be loaded (" + str(e)[:80] + ")."}

def build_ideas(clusters, videos, now, prios=(), viral=()):
    """Explainer ideas: big news, Google Trends and explainer videos that work on other channels, scored together."""
    trends = load_trends()
    vtk = [(v, tokens(v["title"])) for v in videos]
    used_t, used_v, cands = set(), set(), []
    for c in clusters:
        if c["section"] not in ("gujarat", "national"):
            continue
        try:
            if now - iso(c["latest"]) > timedelta(hours=18):
                continue
        except Exception:
            continue
        outlets = len(c["items"])
        if not (c["priority"] or outlets >= 3):
            continue
        ctk = [tokens(i["title"]) for i in c["items"]]
        utk = set().union(*ctk) if ctk else set()
        match = [v for v, tk in vtk if any(len(a & tk) >= 2 or same_story(a, tk) for a in ctk)
                 or (c["priority"] and set(c["priority"]) & set(match_priority(v["title"], "gujarat", prios)))]
        gu = [v for v in match if v["group"] == "gujarat"]
        other = sorted([v for v in match if v["group"] != "gujarat"], key=lambda v: v["score"], reverse=True)
        ex = [v for v in other if EXPLAINER_RX.search(v["title"])]
        ref = (ex or other or [None])[0]
        tr = [t for t in trends if t["tk"] and t["tk"] <= utk]
        labels, why = [], []
        why.append(f"{outlets} {'outlet is' if outlets == 1 else 'outlets are'} reporting this.")
        if c["priority"]:
            labels.append("Priority")
        if tr:
            geos = sorted({t["geo"] for t in tr})
            labels.append("Trending in " + " and ".join(geos))
            why.append("It is trending on Google in " + " and ".join(geos) + ".")
            used_t.update(id(t) for t in tr)
        if gu:
            chs = sorted({v["channel"] for v in gu})
            why.append(f"{len(chs)} Gujarati {'channel has' if len(chs) == 1 else 'channels have'} a video already ({', '.join(chs[:3])}), so go deeper or find a new angle.")
        else:
            labels.append("No Gujarati video yet")
            why.append("No Gujarati news channel has a matching video yet.")
        if ref:
            labels.append("Seen on " + ref["channel"])
            why.append(f"A video on {ref['channel']} has {nfmt(ref['views'])} views.")
            used_v.add(ref["id"])
        score = min(outlets, 8) + (3 if tr else 0) + (3 if not gu else -1) + (2 if ref else 0) + (3 if c["priority"] else 0)
        si = style_idea(c["title"], video_topics(c["title"]), c["section"], len(cands))
        cands.append({"kind": "news", **si, "cluster": c["title"], "labels": labels, "why": " ".join(why),
                      "link": c["items"][0]["link"], "section": c["section"], "priority": c["priority"], "score": score,
                      "ref": ({k: ref[k] for k in ("title", "url", "channel", "views", "thumb")} if ref else None)})
    n_trend = 0
    for t in sorted(trends, key=lambda t: 0 if t["geo"] == "Gujarat" else 1):
        if id(t) in used_t or not t["news"] or n_trend >= 3:
            continue
        n_trend += 1
        h = t["news"][0]
        si = style_idea(h["title"], video_topics(h["title"]), "", n_trend)
        cands.append({"kind": "trend", **si, "cluster": "", "labels": ["Trending in " + t["geo"]],
                      "why": f"'{t['query']}' is trending on Google in {t['geo']}" + (f" ({t['traffic']} searches)." if t["traffic"] else "."),
                      "link": h["url"], "section": "", "priority": [], "score": 4 if t["geo"] == "Gujarat" else 3, "ref": None})
    n_f = 0
    for v in viral:
        if n_f >= 2 or v.get("category") == "News":
            continue
        n_f += 1
        st = STYLES["feature"]
        cands.append({"kind": "feature", "style": st["style"], "style_key": "feature", "style_tag": st["tag"], "title": "Trend to ride: " + v["title"][:90], "hook": st["hook"],
                      "beats": list(st["beats"]), "format": st["format"], "cluster": "", "labels": ["Viral in Gujarat"] + ([v["category"]] if v.get("category") else []),
                      "why": f"{nfmt(v['views'])} views, about {nfmt(v['per_hour'])} an hour, on {v['channel']}. Make your own Gujarat angle on this theme.",
                      "link": v["url"], "section": "", "priority": [], "score": 2.5,
                      "ref": {k: v[k] for k in ("title", "url", "channel", "views", "thumb")}})
    cands.sort(key=lambda x: x["score"], reverse=True)
    return cands[:9]

def ai_polish(ideas, now):
    if not os.environ.get("ANTHROPIC_API_KEY", "").strip() or not ideas:
        return ideas
    lines = "\n".join(f"{i}. [{x.get('style', '')}] {x['title']} | evidence: {x['why']}" for i, x in enumerate(ideas))
    sig = hashlib.md5(lines.encode()).hexdigest()
    got = None
    try:
        c = json.load(open(YT_AI_CACHE, encoding="utf-8"))
        if c.get("sig") == sig and now - iso(c["fetched"]) < timedelta(minutes=90):
            got = c["data"]
    except Exception:
        pass
    if got is None:
        got = ask_claude_with("Story ideas with evidence:\n" + lines + '\n\nReturn JSON: {"ideas":[{"n":0,"title":"working video title in English","hook":"the first line spoken in the video, in Gujarati","beats":["beat 1","beat 2","beat 3"],"why":"one or two sentences on the angle and why now","format":"short or long"}]} with one entry for each number above.')
        if got:
            os.makedirs(RUNCACHE, exist_ok=True)
            json.dump({"sig": sig, "fetched": now.isoformat(), "data": got}, open(YT_AI_CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    if not isinstance(got, dict):
        return ideas
    for it in got.get("ideas", []):
        try:
            x = ideas[int(it["n"])]
        except Exception:
            continue
        if it.get("title"):
            x["title"] = str(it["title"])[:140]
        if it.get("why"):
            x["why"] = str(it["why"])[:300]
        if it.get("hook"):
            x["hook"] = str(it["hook"])[:200]
        if isinstance(it.get("beats"), list) and it["beats"]:
            x["beats"] = [str(b)[:140] for b in it["beats"][:4]]
        x["format"] = str(it.get("format", x.get("format", "")))[:12]
        x["ai"] = True
    return ideas

def build_video_insights(videos, ideas, prios, now, metric, viral=()):
    gu = [v for v in videos if v["group"] == "gujarat"]
    recent = [v for v in gu if now - parse_date(v["published"]) <= timedelta(hours=INSIGHT_HOURS)] or gu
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
    prio = []
    for p in prios:
        if not p.get("rx"):
            continue
        vs = [v for v in recent if p["name"] in v["priority"]]
        row = {"topic": p["name"], "videos": len(vs), "channels": sorted({v["channel"] for v in vs}), "views": sum(v["views"] for v in vs)}
        if vs:
            b = max(vs, key=lambda v: v["score"]); row["best"] = {"title": b["title"], "url": b["url"], "channel": b["channel"]}
        prio.append(row)
    sh = [v["score"] for v in recent if v["short"]]; lg = [v["score"] for v in recent if not v["short"]]
    hours = {}
    for v in recent[:30]:
        h = parse_date(v["published"]).astimezone(IST).hour
        hours[h] = hours.get(h, 0) + 1
    fmt = {"short_share_top10": sum(1 for v in recent[:10] if v["short"]), "avg_short": round(sum(sh) / len(sh)) if sh else None,
           "avg_long": round(sum(lg) / len(lg)) if lg else None, "n_short": len(sh), "n_long": len(lg),
           "best_hours": [h for h, _ in sorted(hours.items(), key=lambda x: -x[1])[:3]]}
    learn = [{k: v[k] for k in ("title", "url", "channel", "views", "thumb", "score")} for v in
             [x for x in videos if x["group"] != "gujarat" and not x["short"] and now - parse_date(x["published"]) <= timedelta(hours=INSIGHT_HOURS)][:5]]
    return {"topics": topics, "hot": hot[:5], "priority": prio, "ideas": ideas, "format": fmt, "learn": learn, "viral": list(viral),
            "window_hours": INSIGHT_HOURS, "metric": metric}

def youtube_block(clusters, prios, now):
    try:
        os.makedirs("site", exist_ok=True)
        shutil.copy("youtube.js", "site/youtube.js")          # the page needs this file next to index.html
    except Exception as e:
        print("YouTube: could not copy youtube.js -", type(e).__name__)
    channels = load_yt_channels()
    if not channels:
        return {"ok": False, "note": "No channels listed in youtube_channels.json", "videos": [], "shorts": [], "channels": []}
    key = os.environ.get("YOUTUBE_API_KEY", "").strip()
    sig = hashlib.md5((json.dumps(channels, sort_keys=True, ensure_ascii=False) + ("api" if key else "rss") + "v4").encode()).hexdigest()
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
    gu = [v for v in videos if v["group"] == "gujarat"]
    top_videos = pick_top([v for v in gu if not v["short"]], 90, 15)       # the page filters these by time and shows the best 10
    top_shorts = pick_top([v for v in gu if v["short"]], 90, 15)
    news_names = [s.get("real", "") for s in status] + [s["name"] for s in status]
    vb = viral_block(key if mode == "api" else "", news_names, now)
    ideas = ai_polish(build_ideas(clusters, videos, now, prios, vb["items"]), now)
    insights = build_video_insights(videos, ideas, prios, now, metric, vb["items"])
    insights["viral_note"] = vb["note"]
    try:
        insights["questions"] = audience_questions(videos, vb["items"], key if mode == "api" else "", now)
    except Exception as e:
        print("YouTube comments: failed -", type(e).__name__, str(e)[:100])
    try:
        snap = make_snapshot(videos, status, now)
        insights["trend"] = build_trend(update_history(snap, now), snap, now)
    except Exception as e:
        print("YouTube history: failed -", type(e).__name__, str(e)[:100])
    insights["viral_channels"] = vb.get("channels", [])
    news_ideas = [{"title": x["cluster"], "text": x["title"], "style": x.get("style", ""), "hook": x.get("hook", ""), "why": x["why"],
                   "labels": x["labels"], "format": x.get("format", "")} for x in ideas if x["kind"] == "news" and x["cluster"]]
    print(f"YouTube: {mode} mode - " + ", ".join(f"{s['name']} {s['count']}" + ("" if s["ok"] else f" (FAILED: {s['error']})") + (f" [found by search: {s['real']}]" if s.get("via") == "search" else "") for s in status))
    print(f"YouTube: {len(top_videos)} videos, {len(top_shorts)} Shorts, {len(ideas)} video ideas, {len(vb["items"])} viral" + (" (AI)" if any(x.get("ai") for x in ideas) else ""))
    return {"ok": bool(videos), "mode": mode, "metric": metric, "note": note, "updated": now.isoformat(), "window_hours": YT_WINDOW_HOURS,
            "considered": len(gu), "channels": status, "videos": top_videos, "shorts": top_shorts, "insights": insights, "news_ideas": news_ideas[:8]}

# ---------------- viewer questions from comments, and week-on-week history ----------------
HIST_FILE = "cache/yt_history.json"                  # committed to the repository, so it is kept between runs
COMMENTS_FILE = RUNCACHE + "/yt_comments.json"
Q_WORDS = re.compile(r"(^|\s)(શું|કેમ|ક્યારે|કેવી રીતે|કેવી|કોણ|ક્યાં|કેટલા|કેટલી|કેટલું|કઈ|કયા|કયો|કોને|શા માટે)(\s|$)|\b(when|how|why|what|where|which|who|will|can)\b", re.I)
Q_SKIP = re.compile(r"https?://|www\.|@|subscribe|સબસ્ક્રાઇબ|કેમ છો|follow|whatsapp", re.I)

def fetch_questions(vid, key):
    """Read the top comments of one video and keep only the ones that ask something. No names are kept."""
    try:
        data = yt_api("commentThreads", {"part": "snippet", "videoId": vid, "maxResults": 50, "order": "relevance", "textFormat": "plainText"}, key)
    except RuntimeError as e:
        if "commentsDisabled" in str(e) or "403" in str(e) or "404" in str(e):
            return 0, []
        raise
    total, out = 0, []
    for it in data.get("items", []):
        sn = it.get("snippet", {}).get("topLevelComment", {}).get("snippet", {})
        txt = re.sub(r"\s+", " ", sn.get("textDisplay", "") or "").strip()
        total += 1
        if not (12 <= len(txt) <= 220) or Q_SKIP.search(txt) or not (("?" in txt) or Q_WORDS.search(txt)):
            continue
        out.append({"q": txt, "likes": int(sn.get("likeCount") or 0)})
    out.sort(key=lambda x: -x["likes"])
    return total, out[:6]

def audience_questions(videos, viral, key, now):
    """What viewers ask under the day's best videos. Costs about 1 YouTube unit per video, refreshed every 6 hours."""
    if not key:
        return None
    try:
        cache = json.load(open(COMMENTS_FILE, encoding="utf-8"))
    except Exception:
        cache = {}
    gu = [v for v in videos if v["group"] == "gujarat" and not v["short"]][:10]
    cands, seen = [], set()
    for v in gu + list(viral)[:6]:
        if v["id"] not in seen:
            seen.add(v["id"]); cands.append(v)
    fresh, rows = 0, []
    for v in cands:
        c = cache.get(v["id"])
        if not c or now - iso(c["at"]) > timedelta(hours=6):
            if fresh >= 14:
                if not c:
                    continue
            else:
                try:
                    total, qs = fetch_questions(v["id"], key)
                    c = {"at": now.isoformat(), "total": total, "qs": qs}
                    cache[v["id"]] = c
                    fresh += 1
                except Exception as e:
                    print("YouTube comments: skipped one video -", str(e)[:80])
                    if not c:
                        continue
        if c and c["qs"]:
            rows.append({"id": v["id"], "title": v["title"][:110], "channel": v["channel"], "url": v["url"], "views": v.get("views"), "read": c["total"], "qs": c["qs"][:4]})
    cache = {k: x for k, x in cache.items() if k in seen}
    try:
        os.makedirs(RUNCACHE, exist_ok=True)
        json.dump(cache, open(COMMENTS_FILE, "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass
    flat = sorted([{"q": q["q"], "likes": q["likes"], "title": r["title"], "channel": r["channel"], "url": r["url"]} for r in rows for q in r["qs"]], key=lambda x: -x["likes"])
    print("YouTube comments:", len(cands), "videos,", fresh, "fetched,", len(flat), "questions kept")
    return {"updated": now.isoformat(), "videos": rows, "top": flat[:25]}

def make_snapshot(videos, status, now):
    gu = [v for v in videos if v["group"] == "gujarat" and now - parse_date(v["published"]) <= timedelta(hours=INSIGHT_HOURS)]
    topics = {}
    for v in gu:
        for t in v["topics"]:
            o = topics.setdefault(t, {"v": 0, "views": 0}); o["v"] += 1; o["views"] += v["views"] or 0
    chans = {}
    for s in status:
        st = s.get("stats") or {}
        if s.get("ok") and s.get("name") and st.get("per_day") is not None:
            chans[s["name"]] = {k: st.get(k) for k in ("per_day", "short_share", "usual_long", "usual_short", "hit_rate", "subs")}
    return {"at": now.isoformat(), "n": len(gu), "topics": topics, "channels": chans}

def update_history(snap, now):
    try:
        hist = json.load(open(HIST_FILE, encoding="utf-8"))
    except Exception:
        hist = {}
    today = now.astimezone(IST).date().isoformat()
    cur = hist.get(today)
    if snap["n"] >= 5 and (not cur or now - iso(cur["at"]) >= timedelta(hours=6)):   # one entry a day, refreshed every 6 hours at most, so the repository is not touched every run
        hist[today] = snap
    for d in sorted(hist)[:-120]:
        hist.pop(d, None)
    try:
        os.makedirs(os.path.dirname(HIST_FILE), exist_ok=True)
        json.dump(hist, open(HIST_FILE, "w", encoding="utf-8"), ensure_ascii=False, sort_keys=True)
    except Exception as e:
        print("YouTube history: could not save -", str(e)[:80])
    return hist

def build_trend(hist, snap, now):
    """Compare today with about a week ago. Needs a few days of saved history first."""
    today = now.astimezone(IST).date()
    days = sorted(hist)
    if len(days) < 4:
        return {"ready": False, "days": len(days)}
    older = [d for d in days if (today - datetime.fromisoformat(d).date()).days >= 5]
    if not older:
        return {"ready": False, "days": len(days)}
    ref_day = min(older, key=lambda d: abs((today - datetime.fromisoformat(d).date()).days - 7))      # the saved day closest to a week ago
    ref = hist[ref_day]
    gap = (today - datetime.fromisoformat(ref_day).date()).days
    up, down = [], []
    for t in set(snap["topics"]) | set(ref["topics"]):
        a, b = snap["topics"].get(t, {}).get("v", 0), ref["topics"].get(t, {}).get("v", 0)
        # compare the share of all videos, because the number of videos found changes from day to day
        sa, sb = 100 * a / max(1, snap["n"]), 100 * b / max(1, ref["n"])
        if sa - sb >= 4:
            up.append({"topic": t, "now": round(sa), "then": round(sb)})
        elif sb - sa >= 4:
            down.append({"topic": t, "now": round(sa), "then": round(sb)})
    up.sort(key=lambda x: x["then"] - x["now"]); down.sort(key=lambda x: x["now"] - x["then"])
    ch = []
    for name, a in snap["channels"].items():
        b = ref["channels"].get(name)
        if not b:
            continue
        notes = []
        if a.get("per_day") is not None and b.get("per_day") is not None and abs(a["per_day"] - b["per_day"]) >= 0.7:
            notes.append(f"uploads per day {b['per_day']} -> {a['per_day']}")
        if a.get("short_share") is not None and b.get("short_share") is not None and abs(a["short_share"] - b["short_share"]) >= 15:
            notes.append(f"Shorts share {b['short_share']}% -> {a['short_share']}%")
        if a.get("hit_rate") is not None and b.get("hit_rate") is not None and abs(a["hit_rate"] - b["hit_rate"]) >= 10:
            notes.append(f"hit rate {b['hit_rate']}% -> {a['hit_rate']}%")
        if a.get("subs") and b.get("subs") and abs(a["subs"] - b["subs"]) >= max(2000, 0.01 * b["subs"]):
            notes.append(f"subscribers {nfmt(b['subs'])} -> {nfmt(a['subs'])}")
        if notes:
            ch.append({"name": name, "notes": notes})
    return {"ready": True, "days": len(days), "since": ref_day, "gap": gap, "up": up[:5], "down": down[:4], "channels": ch[:8]}

def safe_block(clusters, prios, now):
    try:
        return youtube_block(clusters, prios, now)
    except Exception as e:                       # YouTube must never stop the news from updating
        print("YouTube: failed -", type(e).__name__, str(e)[:150])
        return {"ok": False, "note": "The YouTube part could not be built this time.", "videos": [], "shorts": [], "channels": []}
