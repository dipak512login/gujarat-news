"""Google Discover helpers: ranks current stories by Discover fit, and audits the newsroom's own latest articles.
Runs from run.py after the news update. Settings for the audit live in discover_site.json."""
import sys, json, re, os, math, shutil, struct
from datetime import timedelta, datetime, timezone
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

F = sys.modules.get("fetch_news") or sys.modules["__main__"]
iso, tokens = F.iso, F.tokens
AUDIT_CACHE = F.RUNCACHE + "/discover_audit.json"
UA = "Mozilla/5.0 (compatible; GujaratNewsDesk/1.0)"

HUMAN = re.compile(r"first time|inspir|journey|village|farmer|student|girl\b|daughter|mother|father|teacher|rescue|saved|topper|success story|dream|"
                   r"\bhero|wedding|\bgrandm|"
                   r"પ્રેરણા|ગામ|ખેડૂત|વિદ્યાર્થી|દીકરી|માતા|પિતા|શિક્ષક|સફળતા|પ્રથમ વખત|બચાવ|સન્માન|એવોર્ડ|લગ્ન", re.I)
EXPLAIN = re.compile(r"\bwhy\b|\bhow\b|what is|explained|reason|everything you need|what it means|કારણ|કેમ|શું છે|કેવી રીતે|સમજો|જાણો", re.I)
LIFE = re.compile(r"travel|tourist|rann|temple|festival|food|recipe|health|diet|winter|cold wave|weather|lion|wildlife|bird|jobs?\b|vacanc|recruit|result|exam|scheme|subsid|"
                  r"kite|navratri|diwali|uttarayan|beach|waterfall|monsoon|"
                  r"પ્રવાસ|મંદિર|તહેવાર|આરોગ્ય|ઠંડી|સિંહ|ભરતી|પરિણામ|પરીક્ષા|યોજના|સહાય|ઉત્તરાયણ|નવરાત્રી|દિવાળી|રણ", re.I)
GRIM = re.compile(r"murder|rape|killed|\bdead\b|\bbody\b|suicide|stabb|accident|\barrest|\bfir\b|molest|"
                  r"હત્યા|દુષ્કર્મ|મોત|આપઘાત|ધરપકડ|અકસ્માત|લાશ|છરી", re.I)
POLI = re.compile(r"\bbjp\b|congress|\baap\b|attack|slams|hits out|war of words|ભાજપ|કોંગ્રેસ|પ્રહાર|આક્ષેપ", re.I)
CLICKBAIT = re.compile(r"won'?t believe|shocking|shocked|jaw[- ]?dropping|unbelievable|must[- ]watch|this is why|what happened next|miracle|"
                       r"ચોંકાવનારુ|ચોંકાવનારું|ચોંકી|ચમત્કાર|હચમચાવી", re.I)

# world politics and sport are never "human story" or "everyday interest" picks, whatever words they contain
OFFTOPIC = re.compile(r"\b(trump|putin|biden|zelensky|netanyahu|white house|kremlin|ukraine|gaza|hamas|nato|brexit|"
                      r"cricket|test match|odi|t20|ipl|innings|wicket|world cup|premier league|fifa|nba|nfl)\b|ટ્રમ્પ|પુતિન|ક્રિકેટ", re.I)

def load_trend_tokens():
    try:
        import youtube_news as Y
        return [(t["query"], t["tk"], t["geo"]) for t in Y.load_trends() if t["tk"]]
    except Exception:
        return []

def score_cluster(c, trends, now):
    titles = " ".join(i["title"] for i in c["items"][:4]) + " " + c["title"]
    outlets = len(c["items"])
    s, why = min(outlets, 6) * 1.0, []
    if outlets >= 3:
        why.append(f"{outlets} outlets cover it")
    tk = set().union(*[tokens(i["title"]) for i in c["items"]]) if c["items"] else set()
    tr = [t for t in trends if t[1] <= tk]
    if tr:
        s += 4; why.append("Trending on Google in " + " and ".join(sorted({t[2] for t in tr})))
    kind = "news"
    offtopic = bool(OFFTOPIC.search(titles))
    try:
        offtopic = offtopic or bool(F.is_sports(c["title"]))
    except Exception:
        pass
    if HUMAN.search(titles) and not offtopic:
        s += 3; why.append("Human story angle"); kind = "human"
    if EXPLAIN.search(titles):
        s += 2; why.append("Answers a why/how question"); kind = "explain" if kind == "news" else kind
    if LIFE.search(titles) and not offtopic:
        s += 2; why.append("Everyday-interest topic (travel, festival, health, jobs...)"); kind = "life" if kind == "news" else kind
    if c.get("cities"):
        s += 1; why.append("Local place: " + ", ".join(c["cities"][:2]))
    if c.get("priority"):
        s += 1
    if GRIM.search(titles):
        s -= 3; why.append("Grim crime/accident story, usually weaker in Discover")
    if POLI.search(titles):
        s -= 1
    try:
        age = (now - iso(c["latest"])).total_seconds() / 3600
    except Exception:
        age = 12
    if age <= 6:
        s += 1
    elif age > 20:
        s -= 2
    return max(0, min(100, round(s / 15 * 100))), why, kind

TIPS = {"human": ("Lead with the person, not the event. Use a clear photo with the face visible.", "Meet the person behind the story: name, place, one striking detail"),
        "explain": ("Answer the question in the first line. Add a simple graphic or map.", "Explained: the question people are asking, answered in 3 points"),
        "life": ("Use a bright, wide photo of the place or thing. Add the useful detail (date, price, how to reach).", "Useful guide: what people need to know, with dates and places"),
        "news": ("Use a strong original photo from the scene. Avoid logos, screenshots and stock pictures.", "What it means for you: turn the news into a clear consequence")}

def build_picks(news, now):
    trends = load_trend_tokens()
    out = []
    for c in news.get("clusters", []):
        if c["section"] not in ("gujarat", "national"):
            continue
        try:
            if now - iso(c["latest"]) > timedelta(hours=30):
                continue
        except Exception:
            continue
        sc, why, kind = score_cluster(c, trends, now)
        tip, angle = TIPS[kind]
        out.append({"title": c["title"], "link": c["items"][0]["link"], "source": c["items"][0]["source"], "section": c["section"], "lang": c["lang"],
                    "outlets": len(c["items"]), "published": c["latest"], "score": sc, "kind": kind, "why": why, "image_tip": tip, "angle": angle,
                    "priority": c.get("priority", [])})
    out.sort(key=lambda x: (x["score"], x["outlets"]), reverse=True)
    return out[:15]

# ---------------- audit of the newsroom's own articles ----------------
def fetch(url, limit=600000):
    with urlopen(Request(url, headers={"User-Agent": UA, "Accept-Language": "en"}), timeout=20) as r:
        return r.read(limit), dict(r.headers)

PUB = {}                      # article link -> publish time (ISO), from the feed, so the Discover tab can tell new from old

def _feed_date(txt):
    from email.utils import parsedate_to_datetime
    txt = (txt or "").strip()
    for fn in (lambda t: parsedate_to_datetime(t), lambda t: datetime.fromisoformat(t.replace("Z", "+00:00"))):
        try:
            d = fn(txt)
            return (d if d.tzinfo else d.replace(tzinfo=timezone.utc)).isoformat()
        except Exception:
            pass
    return ""

def feed_articles(feed_url, n):
    data, _ = fetch(feed_url, 2_000_000)
    root = ET.fromstring(data)
    out = []
    for it in root.iter():
        tag = it.tag.split("}")[-1]
        if tag in ("item", "entry"):
            title = link = pub = ""
            for ch in it:
                t = ch.tag.split("}")[-1]
                if t in ("pubDate", "published", "updated", "date") and not pub:
                    pub = _feed_date(ch.text)
                if t == "title":
                    title = F.unescape_all((ch.text or "")).strip()
                elif t == "link":
                    rel = (ch.get("rel") or "alternate").lower()
                    cand = (ch.get("href") or ch.text or "").strip()
                    if cand and rel == "alternate" and (not link or not ch.get("href")):
                        link = cand          # a plain <link> or rel=alternate is the article; rel=self/enclosure/related are not
            if link:
                out.append((title, link))
                if pub:
                    PUB[link] = pub
    return out[:n]

def meta(html, *keys):
    for k in keys:
        for rx in (r'<meta[^>]+(?:property|name)=["\']%s["\'][^>]*content=["\']([^"\']*)["\']' % re.escape(k),
                   r'<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']%s["\']' % re.escape(k)):
            m = re.search(rx, html, re.I)
            if m:
                return F.unescape_all(m.group(1)).strip()
    return ""

def image_size(url):
    try:
        data, _ = fetch(url, 300000)
    except Exception:
        return None
    try:
        if data[:8] == b"\x89PNG\r\n\x1a\n":
            return struct.unpack(">II", data[16:24])
        if data[:2] == b"\xff\xd8":
            i = 2
            while i < len(data) - 9:
                if data[i] != 0xFF:
                    i += 1; continue
                mk = data[i + 1]
                if mk in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    h, w = struct.unpack(">HH", data[i + 5:i + 9]); return (w, h)
                i += 2 + struct.unpack(">H", data[i + 2:i + 4])[0]
        if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            if data[12:16] == b"VP8X":
                return (1 + int.from_bytes(data[24:27], "little"), 1 + int.from_bytes(data[27:30], "little"))
            if data[12:16] == b"VP8 ":
                w, h = struct.unpack("<HH", data[26:30]); return (w & 0x3FFF, h & 0x3FFF)
    except Exception:
        return None
    return None

def jsonld_images(node):
    out = []
    if isinstance(node, dict):
        for k, v in node.items():
            if k == "image":
                for x in (v if isinstance(v, list) else [v]):
                    if isinstance(x, str):
                        out.append(x)
                    elif isinstance(x, dict) and isinstance(x.get("url"), str):
                        out.append(x["url"])
            else:
                out += jsonld_images(v)
    elif isinstance(node, list):
        for x in node:
            out += jsonld_images(x)
    return out

def visible_len(s):
    """Length as a reader sees it: Gujarati vowel signs and marks are not counted as extra letters."""
    import unicodedata
    return sum(1 for ch in s if not unicodedata.category(ch).startswith("M"))

def audit_page(title, url):
    checks = []
    def add(label, ok, detail="", weight=1, fix=""):
        checks.append({"label": label, "ok": bool(ok), "detail": detail, "weight": weight, "fix": fix})
    try:
        data, hdr = fetch(url)
    except Exception as e:
        return {"title": title, "url": url, "score": 0, "checks": [], "error": f"Could not open the page ({type(e).__name__})"}
    html = data.decode("utf-8", "ignore")
    robots = (meta(html, "robots") + " " + hdr.get("X-Robots-Tag", "")).lower()
    ogimg = meta(html, "og:image", "twitter:image")
    add("Page is on https", url.startswith("https://"), weight=1, fix="Serve the site over https.")
    add("Not blocked from Google (no noindex)", "noindex" not in robots, weight=3, fix="Remove the noindex tag.")
    add("Large image allowed: max-image-preview:large", "max-image-preview:large" in robots, weight=3,
        fix="Add <meta name=\"robots\" content=\"max-image-preview:large\"> to every article page. This is the single most important Discover setting.")
    add("Social image (og:image) present", bool(ogimg), weight=3, fix="Add an og:image with the story photo.")
    cands = [ogimg] if ogimg else []
    for blk in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.I | re.S):
        try:
            cands += [u for u in jsonld_images(json.loads(blk)) if u not in cands]
        except Exception:
            pass
    if cands:
        best, seen = None, []
        for u in cands[:4]:
            full = u if u.startswith("http") else url.rstrip("/") + "/" + u.lstrip("/")
            sz = image_size(full)
            if sz:
                seen.append(sz[0])
                best = sz if best is None or sz[0] > best[0] else best
        w = meta(html, "og:image:width")
        if w.isdigit():
            seen.append(int(w))
        if seen:
            add("Image at least 1200 px wide", max(seen) >= 1200, f"largest image found: {max(seen)} px wide", 3,
                "Google needs at least 1200 px wide for the big Discover picture. Publish a 1200 px (or wider) version of the photo and name it in og:image and in the structured data.")
        else:
            add("Image at least 1200 px wide", False, "could not read the image size", 1, "Make sure the og:image address opens and is a JPG, PNG or WebP.")
    og_title = meta(html, "og:title")
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
    page_title = re.sub(r"\s+", " ", F.unescape_all(og_title or (m.group(1) if m else ""))).strip()
    page_title = re.split(r"\s+[-|\u2013\u2014]\s+(?=[^-|\u2013\u2014]*(?:BBC|News|\u0aa8\u0ac7\u0ab5\u0acd\u0a9d|\u0ab8\u0aae\u0abe\u0a9a\u0abe\u0ab0)[^-|\u2013\u2014]*$)", page_title)[0]
    hl = visible_len(page_title)
    add("Headline length is 25 to 100 characters", 25 <= hl <= 100, f"{hl} characters: {page_title[:60]}", 1, "Very short or very long headlines are cut off or look weak in Discover. Put the main point in the first 60 characters.")
    add("Headline has no clickbait wording", not CLICKBAIT.search(page_title), "", 2, "Google reduces reach for misleading or sensational headlines. Say what the story is.")
    add("Canonical address set", bool(re.search(r'<link[^>]+rel=["\']canonical["\']', html, re.I)), weight=1, fix="Add a canonical link tag.")
    ld = " ".join(re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.I | re.S))
    add("Publish date present", bool(meta(html, "article:published_time") or re.search(r'datePublished', ld)), weight=2, fix="Add article:published_time or datePublished (NewsArticle). Fresh dates matter.")
    add("NewsArticle structured data", bool(re.search(r'"@type"\s*:\s*\[?\s*"[A-Za-z]*Article"', ld)), weight=2, fix="Add NewsArticle JSON-LD with headline, image, datePublished and author.")
    add("Author named", bool(meta(html, "author", "article:author") or re.search(r'"author"', ld)), weight=1, fix="Show a real author name. It builds trust.")
    add("Mobile viewport set", bool(meta(html, "viewport")), weight=1, fix="Add the viewport meta tag.")
    tot = sum(c["weight"] for c in checks)
    got = sum(c["weight"] for c in checks if c["ok"])
    # the headline length check reads the page we opened; make sure that page is the article the feed listed
    a, b = tokens(title or ""), tokens(page_title)
    same = (not a) or (not b) or len(a & b) >= 0.4 * min(len(a), len(b))
    return {"title": title or page_title, "page_title": page_title, "title_matches": bool(same), "url": url,
            "score": round(100 * got / tot) if tot else 0, "passed": sum(1 for c in checks if c["ok"]), "total": len(checks), "checks": checks}

def build_audit(now):
    try:
        cfg = json.load(open("discover_site.json", encoding="utf-8"))
    except Exception:
        cfg = {}
    feed = (cfg.get("feed_url") or "").strip()
    if not feed:
        return {"configured": False, "note": "Not set up yet. Add your website's feed link to discover_site.json."}
    try:
        c = json.load(open(AUDIT_CACHE, encoding="utf-8"))
        if c.get("feed") == feed and now - iso(c["fetched"]) < timedelta(minutes=60):
            return c["audit"]
    except Exception:
        pass
    try:
        arts = feed_articles(feed, int(cfg.get("max_articles", 10)))
    except Exception as e:
        return {"configured": True, "feed_url": feed, "articles": [], "note": f"Could not read the feed ({type(e).__name__}). Check the link in discover_site.json."}
    res = [audit_page(t, u) for t, u in arts]
    for r in res:
        if PUB.get(r.get("url")):
            r["published"] = PUB[r["url"]]
    fails = {}
    for r in res:
        for ch in r["checks"]:
            if not ch["ok"]:
                f = fails.setdefault(ch["label"], {"label": ch["label"], "count": 0, "fix": ch["fix"], "weight": ch["weight"]})
                f["count"] += 1
    common = sorted(fails.values(), key=lambda f: (f["count"] * f["weight"]), reverse=True)
    scores = {r["score"] for r in res if not r.get("error")}
    audit = {"configured": True, "feed_url": feed, "checked": len(res), "articles": res, "common": common[:8], "updated": now.isoformat(),
             "same_scores": len(res) > 1 and len(scores) == 1,
             "avg": round(sum(r["score"] for r in res) / len(res)) if res else 0, "note": "" if res else "The feed had no articles."}
    os.makedirs(F.RUNCACHE, exist_ok=True)
    json.dump({"feed": feed, "fetched": now.isoformat(), "audit": audit}, open(AUDIT_CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    return audit

def build_discover():
    now = F.datetime.now(F.IST) if hasattr(F, "datetime") else __import__("datetime").datetime.now(F.IST)
    news = json.load(open("site/news.json", encoding="utf-8"))
    out = {"updated": now.isoformat(), "picks": build_picks(news, now), "audit": {}}
    try:
        out["audit"] = build_audit(now)
    except Exception as e:
        out["audit"] = {"configured": True, "articles": [], "note": "The audit could not run this time (" + type(e).__name__ + ")."}
    json.dump(out, open("site/discover.json", "w", encoding="utf-8"), ensure_ascii=False)
    try:
        shutil.copy("discover.js", "site/discover.js")
    except Exception as e:
        print("Discover: could not copy discover.js -", type(e).__name__)
    print(f"Discover: {len(out['picks'])} picks; audit " + ("not set up" if not out["audit"].get("configured") else f"{out['audit'].get('checked', 0)} articles"))
