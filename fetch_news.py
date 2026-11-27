"""Fetches every feed in feeds.json, groups headlines about the same story,
and builds the website folder 'site/'. Uses only Python's standard library."""
import json, re, html, shutil, sys, os, time, threading
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.parse import quote
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

MAX_AGE_DAYS = {"gujarat": 3, "national": 2, "business": 3, "angles": 14}
MAX_ITEMS = {"gujarat": 600, "national": 250, "business": 200, "angles": 150}
MAX_CLUSTERS = {"gujarat": 250, "national": 150, "business": 120}
UA = "Mozilla/5.0 (compatible; GujaratNewsDashboard/2.0)"
GN_LANG = {"en": "hl=en-IN&gl=IN&ceid=IN:en", "gu": "hl=gu&gl=IN&ceid=IN:gu", "hi": "hl=hi&gl=IN&ceid=IN:hi"}

CITIES = {
    "Ahmedabad":   ["ahmedabad", "અમદાવાદ", "अहमदाबाद"],
    "Surat":       ["surat", "સુરત", "सूरत"],
    "Vadodara":    ["vadodara", "baroda", "વડોદરા", "वडोदरा"],
    "Rajkot":      ["rajkot", "રાજકોટ", "राजकोट"],
    "Gandhinagar": ["gandhinagar", "ગાંધીનગર", "गांधीनगर"],
}

# ---- topic detection (keywords) ----
CRIME_EN = re.compile(r"\b(arrest\w*|murder\w*|kill\w*|dead|death|police|fir|accused|robbery|theft|loot\w*|fraud\w*|scam|rape\w*|assault\w*|kidnap\w*|abduct\w*|drugs?|narcotics?|seiz\w*|smuggl\w*|cheat\w*|cyber ?crime|crime|probe|custody|jail|court|bail|stabb\w*|gang|extort\w*|bootleg\w*|liquor|hooch|suicide)\b", re.I)
CRIME_IN = ["ધરપકડ", "હત્યા", "પોલીસ", "દુષ્કર્મ", "છેતરપિંડી", "ચોરી", "લૂંટ", "ગુનો", "આરોપી", "એફઆઈઆર", "અપહરણ", "દારૂ", "ડ્રગ્સ", "કોર્ટ", "જેલ",
            "गिरफ्तार", "हत्या", "पुलिस", "दुष्कर्म", "धोखाधड़ी", "चोरी", "लूट", "आरोपी", "अपहरण", "शराब", "ड्रग्स", "कोर्ट", "एफआईआर", "जेल", "बलात्कार"]
POL_EN = re.compile(r"\b(bjp|congress|aap|aam aadmi|election\w*|polls?|minister\w*|chief minister|cm|mla|mlas|mp|assembly|opposition|party|campaign|cabinet|rally|vote\w*|voter\w*|panchayat|municipal|corporation|sarpanch|governor|bhupendra patel|modi|rahul gandhi|kejriwal|speaker|ordinance|manifesto)\b", re.I)
POL_IN = ["ભાજપ", "કોંગ્રેસ", "ચૂંટણી", "મુખ્યમંત્રી", "વિધાનસભા", "મંત્રી", "ધારાસભ્ય", "સાંસદ", "વિપક્ષ", "રેલી", "મતદાન", "પંચાયત", "મહાનગરપાલિકા", "ભૂપેન્દ્ર પટેલ",
          "भाजपा", "कांग्रेस", "चुनाव", "मुख्यमंत्री", "विधानसभा", "मंत्री", "विधायक", "सांसद", "विपक्ष", "रैली", "मतदान", "पंचायत", "नगर निगम", "भूपेंद्र पटेल"]
PF_RE = re.compile(r"\b(invest\w*|mutual funds?|sip|stocks?|shares?|sensex|nifty|ipo|tax\w*|itr|savings?|fixed deposits?|fd|ppf|nps|epf|pension|retire\w*|loans?|emi|credit card|credit score|cibil|insurance|gold|silver|wealth\w*|rich\w*|billionaires?|millionaires?|net worth|salary|personal finance|financial plann\w*|real estate|property|interest rates?|rbi|banks?|money|rupee|inflation|budget|dividend|bonds?|etf|crypto\w*|bitcoin)\b", re.I)
ANGLE_RE = re.compile(r"\b(why|how|explained|explainer|explains|ground report|analysis|inside|behind|decoded|what it means|what next|lifeline|struggl\w*|crisis|migrat\w*|livelihoods?|vanish\w*|dying|fading|revive\w*|story of|stranded|forgotten|untold|special report|investigation|interview|opinion|editorial)\b", re.I)
NOT_ANGLE = re.compile(r"\b(titans|ipl|cricket|score|live updates?|horoscope)\b", re.I)
THEMES = [
    ("Environment & Energy", r"climate|water|drought|flood|pollut|forest|wildlife|lion|solar|renewable|energy|coast|salt|pastoral|maldhari|desert|rann|environment|wetland|bird|sanctuary|green"),
    ("Farming & Rural", r"farm|crop|cotton|groundnut|irrigation|millet|dairy|cattle|village|rural|agri|pastoral|shepherd"),
    ("Women", r"women|woman|girl|mahila|self-help|female|mother"),
    ("Economy & Work", r"\bjobs?\b|industr|diamond|textile|msme|startup|gift city|labou?r|worker|business|factory|export|migrant|wage|unemploy"),
    ("Society & Culture", r"caste|dalit|tribal|adivasi|communit|festival|culture|heritage|temple|muslim|language|identity|craft|artisan"),
    ("Health & Education", r"health|hospital|school|student|education|teacher|doctor|nutrition|college|university"),
    ("Cities & Infra", r"\bcity\b|cities|urban|housing|traffic|metro|slum|road|bridge|infrastructure|redevelop"),
]

CANON = [("businessline", "The Hindu BusinessLine"), ("the hindu", "The Hindu"), ("times of india", "Times of India"), ("timesofindia", "Times of India"),
         ("indian express", "The Indian Express"), ("ndtv", "NDTV"), ("hindustan times", "Hindustan Times"), ("livemint", "Mint"),
         ("economic times", "The Economic Times"), ("business standard", "Business Standard"), ("moneycontrol", "Moneycontrol"),
         ("financial express", "The Financial Express"), ("divya bhaskar", "Divya Bhaskar"), ("gujarat samachar", "Gujarat Samachar"),
         ("tv9", "TV9 Gujarati"), ("news18", "News18"), ("india today", "India Today"), ("theprint", "ThePrint"), ("the print", "ThePrint"),
         ("navbharat", "Navbharat Times"), ("jagran", "Dainik Jagran"), ("live hindustan", "Live Hindustan"), ("livehindustan", "Live Hindustan"),
         ("patrika", "Patrika"), ("new indian express", "New Indian Express"), ("the federal", "The Federal"), ("vtv", "VTV Gujarati")]

def canon(name):
    low = name.lower().strip()
    if low == "mint":
        return "Mint"
    for needle, nice in CANON:
        if needle in low:
            return nice
    return name.strip()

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

# Google News top-story items often list the other outlets covering the same story
GN_RELATED = re.compile(r'<a href="([^"]+)"[^>]*>(.*?)</a>(?:&nbsp;|\s|\xa0)*<font[^>]*>(.*?)</font>', re.S)

def parse_loose(data):
    """Fallback for feeds with slightly broken XML: pull items out with simple pattern matching."""
    text = data.decode("utf-8", errors="ignore")
    text = re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", text, flags=re.S)
    def pick(block, tag):
        m = re.search(r"<%s[^>]*>(.*?)</%s>" % (tag, tag), block, re.S | re.I)
        return m.group(1).strip() if m else ""
    out = []
    for block in re.findall(r"<item\b.*?</item>", text, re.S | re.I):
        title, link = clean(pick(block, "title")), pick(block, "link")
        raw = pick(block, "description")
        if title and link:
            out.append({"title": title, "link": html.unescape(link), "date": parse_date(pick(block, "pubDate")),
                        "source": "", "summary": clean(raw, 220), "related": []})
    return out

def parse_feed(data):
    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        return parse_loose(data)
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
        raw = text_of(el, "description", "summary", "encoded")
        related = []
        for href, t, src in GN_RELATED.findall(raw):
            related.append({"link": html.unescape(href), "title": clean(t), "source": clean(src)})
        if title and link:
            out.append({"title": title, "link": link, "date": parse_date(text_of(el, "pubDate", "published", "updated", "date")),
                        "source": clean(text_of(el, "source")), "summary": clean(raw, 220), "related": related})
    return out

def feed_url(feed):
    if feed.get("url"):
        return feed["url"]
    return "https://news.google.com/rss/search?q=" + quote(feed["search"], safe="") + "&" + GN_LANG.get(feed.get("lang", "en"), GN_LANG["en"])

_gn_lock = threading.Lock()
_gn_last = [0.0]

def throttle():
    """Google News gets one request at a time, at least 0.8 seconds apart, so it does not say 'too many requests'."""
    with _gn_lock:
        wait = 0.8 - (time.time() - _gn_last[0])
        if wait > 0:
            time.sleep(wait)
        _gn_last[0] = time.time()

def fetch(feed):
    url = feed_url(feed)
    google = "news.google.com" in url
    err = None
    for attempt in range(3):
        try:
            if google:
                throttle()
            req = Request(url, headers={"User-Agent": UA})
            with urlopen(req, timeout=25) as r:
                return feed, parse_feed(r.read()), None
        except HTTPError as e:
            err = f"HTTPError: HTTP Error {e.code}"
            if e.code == 429:
                time.sleep(15 * (attempt + 1))      # too many requests: wait longer, then try again
                continue
            if e.code in (403, 404, 410):
                break                               # retrying will not help
            time.sleep(3)
        except Exception as e:
            err = f"{type(e).__name__}: {e}"[:200]
            time.sleep(3)
    return feed, [], err

def norm(t):
    return re.sub(r"[^\w\u0A80-\u0AFF\u0900-\u097F]+", "", t.lower())[:70]

def detect_lang(t):
    if re.search(r"[\u0A80-\u0AFF]", t):
        return "gu"
    if re.search(r"[\u0900-\u097F]", t):
        return "hi"
    return "en"

def find_topics(title):
    topics = []
    if CRIME_EN.search(title) or any(w in title for w in CRIME_IN):
        topics.append("crime")
    if POL_EN.search(title) or any(w in title for w in POL_IN):
        topics.append("politics")
    return topics

def find_themes(title):
    low = title.lower()
    return [name for name, rx in THEMES if re.search(rx, low)][:3]

STOP = set("""the and for with from that this has have had are was were will its into over after before
about amid says said say news live update updates latest today new man woman police gujarat ahmedabad surat
vadodara rajkot gandhinagar ગુજરાત અમદાવાદ સુરત વડોદરા રાજકોટ ગાંધીનગર गुजरात अहमदाबाद सूरत वडोदरा राजकोट गांधीनगर""".split())

def tokens(t):
    words = re.split(r"[\s\-–—:;,.!?\"'‘’“”()\[\]|/]+", t.lower())
    return {w for w in words if len(w) >= 3 and w not in STOP}

def same_story(a, b):
    inter = len(a & b)
    if inter < 2:
        return False
    return inter / len(a | b) >= 0.34 or (inter >= 3 and inter / min(len(a), len(b)) >= 0.6)

def make_clusters(recs, section, limit):
    groups = []
    for r in recs:                      # newest first
        tk = tokens(r["title"])
        r["_tk"] = tk
        home = None
        for g in groups:
            if any(same_story(tk, m["_tk"]) for m in g):
                home = g
                break
        if home is None:
            groups.append([r])
        else:
            home.append(r)
    out = []
    for g in groups:
        by_source = {}
        for r in g:                     # keep the newest story per outlet
            by_source.setdefault(r["source"], r)
        rows = sorted(by_source.values(), key=lambda x: x["published"], reverse=True)
        out.append({
            "section": section, "title": rows[0]["title"], "lang": rows[0]["lang"], "latest": rows[0]["published"],
            "cities": sorted({c for r in g for c in r["cities"]}),
            "topics": sorted({t for r in g for t in r["topics"]}),
            "items": [{"title": r["title"], "link": r["link"], "source": r["source"], "published": r["published"]} for r in rows],
        })
    out.sort(key=lambda c: (len(c["items"]), c["latest"]), reverse=True)
    return out[:limit]

def main():
    cfg = json.load(open("feeds.json", encoding="utf-8"))
    feeds = [f for f in cfg["feeds"] if f.get("enabled", True)]
    now = datetime.now(timezone.utc)

    with ThreadPoolExecutor(max_workers=12) as ex:
        results = list(ex.map(fetch, feeds))

    sections = {s: {"items": [], "extra": [], "seen": set()} for s in MAX_AGE_DAYS}
    status = []
    for feed, got, err in results:
        sec = feed.get("section", "gujarat")
        status.append({"name": feed["name"], "section": sec, "ok": err is None and len(got) > 0, "count": len(got), "error": err})
        bucket = sections[sec]
        google = "news.google.com" in feed_url(feed)
        for it in got:
            d = it["date"] or now
            if d < now - timedelta(days=MAX_AGE_DAYS[sec]):
                continue
            title, source = it["title"], it["source"]
            if google and " - " in title:           # Google News: "Headline - Publisher"
                head, tail = title.rsplit(" - ", 1)
                title, source = head, (source or tail)
            source = canon(source or feed["name"])
            lang = detect_lang(title)
            if sec != "gujarat" and lang != "en":
                continue
            topics = find_topics(title) if sec == "gujarat" else []
            themes = []
            if sec == "business":
                if not PF_RE.search(title + " " + it["summary"]):
                    continue
            if sec == "angles":
                if NOT_ANGLE.search(title) or (feed.get("angle_filter") and not ANGLE_RE.search(title)):
                    continue
                themes = find_themes(title)
            low = title.lower()
            rec = {
                "title": title, "link": it["link"], "source": source, "published": d.isoformat(), "lang": lang,
                "cities": [c for c, ws in CITIES.items() if any(w in low or w in title for w in ws)] if sec == "gujarat" else [],
                "topics": topics, "themes": themes, "section": sec,
                "summary": "" if google else it["summary"],
            }
            key = norm(title)
            if not key:
                continue
            if key in bucket["seen"]:
                bucket["extra"].append(rec)         # same headline, another outlet: counted, not listed twice
            else:
                bucket["seen"].add(key)
                bucket["items"].append(rec)
            for rel in it["related"]:               # other outlets Google lists for the same story
                rsrc = canon(rel["source"])
                rtitle = rel["title"]
                if rsrc and rtitle and rsrc != source and sec in ("gujarat", "national"):
                    bucket["extra"].append({**rec, "title": rtitle, "link": rel["link"], "source": rsrc, "topics": find_topics(rtitle) if sec == "gujarat" else []})

    total = sum(len(b["items"]) for b in sections.values())
    if total == 0:
        print("No news could be fetched from any source. Keeping the previous site.", file=sys.stderr)
        sys.exit(1)

    items, clusters = [], []
    for sec, b in sections.items():
        b["items"].sort(key=lambda x: x["published"], reverse=True)
        b["items"] = b["items"][:MAX_ITEMS[sec]]
        if sec in MAX_CLUSTERS:
            pool = sorted(b["items"] + b["extra"], key=lambda x: x["published"], reverse=True)
            clusters += make_clusters(pool, sec, MAX_CLUSTERS[sec])
        items += b["items"]
    for r in items:
        r.pop("_tk", None)

    payload = {"updated": now.isoformat(), "items": items, "clusters": clusters, "feeds": status}
    os.makedirs("site", exist_ok=True)
    with open("site/news.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)
    shutil.copy("index.html", "site/index.html")
    ok = sum(1 for s in status if s["ok"])
    print(f"Saved {len(items)} stories and {len(clusters)} story groups from {ok}/{len(status)} sources.")
    for s in status:
        if not s["ok"]:
            print("  not working:", s["name"], "|", s["error"] or "no items")

if __name__ == "__main__":
    main()
