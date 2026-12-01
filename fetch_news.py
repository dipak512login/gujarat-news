"""Fetches every feed in feeds.json, groups headlines about the same story,
adds summaries, prepares the Morning / Evening News Capsules, and builds the
website folder 'site/'. Uses only Python's standard library."""
import json, re, html, shutil, sys, os, time, threading, hashlib
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.parse import quote, unquote, urlparse, parse_qs
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

IST = timezone(timedelta(hours=5, minutes=30))
MAX_AGE_HOURS = {"gujarat": 36, "national": 30, "business": 48, "angles": 24 * 30}   # older stories are dropped
MAX_ITEMS = {"gujarat": 700, "national": 300, "business": 200, "angles": 220}
MAX_CLUSTERS = {"gujarat": 300, "national": 200, "business": 120}
UA = "Mozilla/5.0 (compatible; GujaratNewsDashboard/3.0)"
GN_LANG = {"en": "hl=en-IN&gl=IN&ceid=IN:en", "gu": "hl=gu&gl=IN&ceid=IN:gu"}
GAPS = {"google": 0.8, "bing": 1.0, "yahoo": 1.0}
ANGLES_CACHE = "cache/angles.json"      # angle stories are checked every 3 hours and saved here
ANGLES_REFRESH_HOURS = 3
ANGLE_LOGIC_VERSION = 4
ANGLE_CAP = {"Scroll": 2, "The Wire": 2}  # no outlet may fill the Angles tab
ANGLE_CAP_DEFAULT = 6
PRIORITIES_FILE = "priorities.json"       # the big stories you want pushed to the top, whatever the outlet count
PRIORITY_WEIGHTS = {}

CITIES = {
    "Ahmedabad":   ["ahmedabad", "અમદાવાદ"],
    "Surat":       ["surat", "સુરત"],
    "Vadodara":    ["vadodara", "baroda", "વડોદરા"],
    "Rajkot":      ["rajkot", "રાજકોટ"],
    "Gandhinagar": ["gandhinagar", "ગાંધીનગર"],
}

# ---- topic detection (keywords) ----
CRIME_EN = re.compile(r"\b(arrest\w*|murder\w*|kill\w*|dead|death|police|fir|accused|robbery|theft|loot\w*|fraud\w*|scam|rape\w*|assault\w*|kidnap\w*|abduct\w*|drugs?|narcotics?|seiz\w*|smuggl\w*|cheat\w*|cyber ?crime|crime|probe|custody|jail|court|bail|stabb\w*|gang|extort\w*|bootleg\w*|liquor|hooch|suicide)\b", re.I)
CRIME_GU = ["ધરપકડ", "હત્યા", "પોલીસ", "દુષ્કર્મ", "છેતરપિંડી", "ચોરી", "લૂંટ", "ગુનો", "આરોપી", "એફઆઈઆર", "અપહરણ", "દારૂ", "ડ્રગ્સ", "કોર્ટ", "જેલ"]
POL_EN = re.compile(r"\b(bjp|congress|aap|aam aadmi|election\w*|polls?|minister\w*|chief minister|cm|mla|mlas|mp|assembly|opposition|party|campaign|cabinet|rally|vote\w*|voter\w*|panchayat|municipal|corporation|sarpanch|governor|bhupendra patel|modi|rahul gandhi|kejriwal|speaker|ordinance|manifesto)\b", re.I)
POL_GU = ["ભાજપ", "કોંગ્રેસ", "ચૂંટણી", "મુખ્યમંત્રી", "વિધાનસભા", "મંત્રી", "ધારાસભ્ય", "સાંસદ", "વિપક્ષ", "રેલી", "મતદાન", "પંચાયત", "મહાનગરપાલિકા", "ભૂપેન્દ્ર પટેલ"]
PF_RE = re.compile(r"\b(invest\w*|mutual funds?|sip|stocks?|shares?|sensex|nifty|ipo|tax\w*|itr|savings?|fixed deposits?|fd|ppf|nps|epf|pension|retire\w*|loans?|emi|credit card|credit score|cibil|insurance|gold|silver|wealth\w*|rich\w*|billionaires?|millionaires?|net worth|salary|personal finance|financial plann\w*|real estate|property|interest rates?|rbi|banks?|money|rupee|inflation|budget|dividend|bonds?|etf|crypto\w*|bitcoin)\b", re.I)
NOT_ANGLE = re.compile(r"\b(titans|ipl|cricket|score|live updates?|horoscope|weather|rain alert)\b", re.I)
JUNK_TITLE = re.compile(r"^(search results|tag:|author:|archives?|page \d+|category:)|\|\s*page \d+|\bpage \d+$", re.I)
PLACE_RE = re.compile(r"\b(gujarat\w*|kutch|kachchh|saurashtra|ahmedabad|surat|vadodara|baroda|rajkot|gandhinagar|bhavnagar|jamnagar|junagadh|gir (?:lions?|forest|national park)|somnath|dwarka|porbandar|morbi|bharuch|navsari|valsad|narmada|sabarmati|mehsana|banaskantha|sabarkantha|aravalli|kheda|panchmahal|dahod|godhra|bilkis|mundra|kandla|dholera|sanand|gift city|little rann|rann of kutch|maldhari|bhuj|amreli|surendranagar|botad|vibrant gujarat)\b", re.I)

PLACE_GU = ["ગુજરાત", "કચ્છ", "સૌરાષ્ટ્ર", "અમદાવાદ", "સુરત", "વડોદરા", "રાજકોટ", "ગાંધીનગર", "ભાવનગર", "જામનગર", "જૂનાગઢ", "ભુજ", "નર્મદા", "ગીર"]

# BBC-style ways of framing a story: explain it, show the people, show the consequences, show the numbers, show the debate
ANGLE_TYPES = [
    ("Explainer", re.compile(r"\b(explained|explainer|explains|what is|what are|what we know|what it means|what next|why|how|decoded|understanding|behind)\b", re.I), ["સમજો", "શું છે", "કેમ", "શા માટે", "કઈ રીતે"]),
    ("Human story", re.compile(r"\b(ground report|lives?|living|families|family|villagers?|women|woman|girls?|farmers?|workers?|migrants?|residents|survivors?|stories|voices?|diary|diaries|journey|livelihoods?|fishermen|artisans?|weavers?|herders?|pastoral\w*|tribal|adivasi|mothers?|daughters?|widows?)\b", re.I), ["મહિલા", "ખેડૂત", "પરિવાર", "ગ્રામજનો", "જીવન", "મજૂર", "દીકરી"]),
    ("Impact", re.compile(r"\b(impact|effects?|fallout|cost|consequences?|hits?|toll|losses|loss|affect\w*|threat\w*|risks?|crisis|decline|shortage|struggl\w*|lifeline)\b", re.I), ["અસર", "નુકસાન", "સંકટ"]),
    ("Data & analysis", re.compile(r"\b(data|analysis|numbers?|study|survey|figures|records?|ranks?|ranking|per cent|percent|index|audit|report finds?|research)\b", re.I), ["આંકડા", "અભ્યાસ", "સર્વે"]),
    ("Debate", re.compile(r"\b(opinion|editorial|debate|divided?|row|controvers\w*|critics?|questions?|perspectives?|interview|views?)\b", re.I), ["વિવાદ", "અભિપ્રાય"]),
]
REGIONS = [
    ("Kutch", r"kutch|kachchh|bhuj|mundra|kandla|rann|gandhidham|anjar"),
    ("Saurashtra", r"saurashtra|rajkot|jamnagar|junagadh|bhavnagar|porbandar|dwarka|somnath|morbi|amreli|surendranagar|botad|gir |maldhari"),
    ("South Gujarat", r"surat|valsad|navsari|bharuch|dang|tapi|vapi|daman"),
    ("Central Gujarat", r"vadodara|baroda|anand|kheda|panchmahal|dahod|godhra|chhota udepur|mahisagar"),
    ("North Gujarat", r"banaskantha|sabarkantha|mehsana|patan|aravalli|palanpur"),
    ("Ahmedabad & Gandhinagar", r"ahmedabad|gandhinagar|sanand|dholera|gift city|sabarmati"),
]
THEMES = [
    ("Environment & Energy", r"climate|water|drought|flood|pollut|forest|wildlife|lion|solar|renewable|energy|coast|salt|pastoral|maldhari|desert|rann|environment|wetland|bird|sanctuary|green|wind power|fishermen"),
    ("Farming & Rural", r"farm|crop|cotton|groundnut|irrigation|millet|dairy|cattle|village|rural|agri|pastoral|shepherd|milk|cooperative|amul"),
    ("Women", r"women|woman|girls?|mahila|self-help|\bshg\b|female|mothers?|maternal|widows?|daughters?|brides?|gender|anganwadi|asha worker|sakhi|ladies|મહિલા|દીકરી"),
    ("Economy & Work", r"\bjobs?\b|industr|diamond|textile|msme|startup|gift city|labou?r|worker|business|factory|export|migrant|wage|unemploy|salt pan|artisan|craft"),
    ("Society & Culture", r"caste|dalit|tribal|adivasi|communit|festival|culture|heritage|temple|muslim|language|identity|craft|artisan|minority|bilkis"),
    ("Health & Education", r"health|hospital|school|student|education|teacher|doctor|nutrition|malnutrition|college|university|dropout"),
    ("Cities & Infra", r"\bcity\b|cities|urban|housing|traffic|metro|slum|road|bridge|infrastructure|redevelop|riverfront"),
]

# ---- outlet names ----
CANON = [("businessline", "The Hindu BusinessLine"), ("the hindu", "The Hindu"), ("times of india", "Times of India"), ("timesofindia", "Times of India"),
         ("new indian express", "New Indian Express"), ("indian express", "The Indian Express"), ("ndtv", "NDTV"), ("hindustan times", "Hindustan Times"),
         ("livemint", "Mint"), ("economic times", "The Economic Times"), ("business standard", "Business Standard"), ("moneycontrol", "Moneycontrol"),
         ("financial express", "The Financial Express"), ("divya bhaskar", "Divya Bhaskar"), ("gujarat samachar", "Gujarat Samachar"),
         ("tv9", "TV9 Gujarati"), ("news18", "News18"), ("india today", "India Today"), ("theprint", "ThePrint"), ("the print", "ThePrint"),
         ("the federal", "The Federal"), ("vtv", "VTV Gujarati"),
         ("mongabay", "Mongabay India"), ("down to earth", "Down To Earth"), ("indiaspend", "IndiaSpend"), ("better india", "The Better India"),
         ("frontline", "Frontline"), ("bbc", "BBC"), ("firstpost", "Firstpost"), ("news minute", "The News Minute"), ("newslaundry", "Newslaundry"),
         ("people's archive", "People's Archive of Rural India")]
DOMAINS = [("frontline.thehindu.com", "Frontline"), ("india.mongabay.com", "Mongabay India"), ("downtoearth.org.in", "Down To Earth"),
           ("indiaspend.com", "IndiaSpend"), ("thebetterindia.com", "The Better India"), ("bbc.com", "BBC"), ("bbc.co.uk", "BBC"),
           ("firstpost.com", "Firstpost"), ("thenewsminute.com", "The News Minute"), ("newslaundry.com", "Newslaundry"),
           ("ruralindiaonline.org", "People's Archive of Rural India"), ("newindianexpress.com", "New Indian Express"), ("indianexpress.com", "The Indian Express"), ("thehindubusinessline.com", "The Hindu BusinessLine"),
           ("thehindu.com", "The Hindu"), ("timesofindia.indiatimes.com", "Times of India"), ("economictimes.indiatimes.com", "The Economic Times"),
           ("ndtv.com", "NDTV"), ("hindustantimes.com", "Hindustan Times"), ("livemint.com", "Mint"), ("business-standard.com", "Business Standard"),
           ("moneycontrol.com", "Moneycontrol"), ("financialexpress.com", "The Financial Express"), ("divyabhaskar.co.in", "Divya Bhaskar"),
           ("gujaratsamachar.com", "Gujarat Samachar"), ("vtvgujarati.com", "VTV Gujarati"), ("tv9gujarati.com", "TV9 Gujarati"), ("news18.com", "News18"),
           ("indiatoday.in", "India Today"), ("theprint.in", "ThePrint"), ("thefederal.com", "The Federal"), ("deshgujarat.com", "DeshGujarat"),
           ("loktej.com", "Loktej"), ("scroll.in", "Scroll"), ("thewire.in", "The Wire")]

def canon(name):
    low = name.lower().strip()
    if low == "mint":
        return "Mint"
    if low in ("scroll", "scroll.in"):
        return "Scroll"
    if low in ("the wire", "thewire.in"):
        return "The Wire"
    for needle, nice in CANON:
        if needle in low:
            return nice
    return name.strip()

def source_from_link(link):
    host = urlparse(link).netloc.lower()
    for dom, name in DOMAINS:
        if host == dom or host.endswith("." + dom):
            return name
    return host[4:] if host.startswith("www.") else host

def unwrap_link(link):
    """Bing and Yahoo wrap article links in their own redirect; use the real article address."""
    try:
        if "bing.com/news/apiclick" in link:
            u = parse_qs(urlparse(link).query).get("url")
            if u:
                return u[0]
        if "r.search.yahoo.com" in link:
            m = re.search(r"/RU=([^/]+)/R[KV]=", link)
            if m:
                return unquote(m.group(1))
    except Exception:
        pass
    return link

# ---- reading feeds ----
def local(tag):
    return tag.rsplit("}", 1)[-1].lower() if isinstance(tag, str) else ""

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
    if limit and len(s) > limit:
        cut = s[:limit].rsplit(" ", 1)[0]
        return cut.rstrip(" ,;:-") + "…"
    return s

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
        if title and link:
            out.append({"title": title, "link": html.unescape(link), "date": parse_date(pick(block, "pubDate")),
                        "source": "", "summary": clean(pick(block, "description"), 260), "related": []})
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
        related = [{"link": html.unescape(h), "title": clean(t), "source": clean(s)} for h, t, s in GN_RELATED.findall(raw)]
        if title and link:
            out.append({"title": title, "link": link, "date": parse_date(text_of(el, "pubDate", "published", "updated", "date")),
                        "source": clean(text_of(el, "source")), "summary": clean(raw, 260), "related": related})
    return out

def feed_url(feed):
    if feed.get("url"):
        return feed["url"]
    q = quote(feed["search"], safe="")
    eng = feed.get("engine", "google")
    if eng == "bing":
        return "https://www.bing.com/news/search?q=" + q + "&format=rss&setmkt=en-IN"
    if eng == "yahoo":
        return "https://news.search.yahoo.com/rss?p=" + q + "&ei=UTF-8"
    return "https://news.google.com/rss/search?q=" + q + "&" + GN_LANG.get(feed.get("lang", "en"), GN_LANG["en"])

def engine_of(feed):
    u = feed_url(feed)
    if "news.google.com" in u:
        return "google"
    if "bing.com" in u:
        return "bing"
    if "yahoo.com" in u:
        return "yahoo"
    return "direct"

_locks = {k: threading.Lock() for k in GAPS}
_last = {k: 0.0 for k in GAPS}

def throttle(engine):
    """Search engines get one request at a time, spaced out, so they do not say 'too many requests'."""
    with _locks[engine]:
        wait = GAPS[engine] - (time.time() - _last[engine])
        if wait > 0:
            time.sleep(wait)
        _last[engine] = time.time()

def fetch(feed):
    url, eng = feed_url(feed), engine_of(feed)
    err = None
    for attempt in range(3):
        try:
            if eng in GAPS:
                throttle(eng)
            req = Request(url, headers={"User-Agent": UA})
            with urlopen(req, timeout=25) as r:
                return feed, parse_feed(r.read()), None
        except HTTPError as e:
            err = f"HTTPError: HTTP Error {e.code}"
            if e.code == 429:
                time.sleep(15 * (attempt + 1))
                continue
            if e.code in (403, 404, 410):
                break
            time.sleep(3)
        except Exception as e:
            err = f"{type(e).__name__}: {e}"[:200]
            time.sleep(3)
    return feed, [], err

# ---- priority topics (editable in priorities.json) ----
def load_priorities(now):
    try:
        data = json.load(open(PRIORITIES_FILE, encoding="utf-8"))
    except Exception:
        return []
    today = now.astimezone(IST).strftime("%Y-%m-%d")
    out = []
    for t in data.get("topics", []):
        kws = [k.strip() for k in t.get("keywords", []) if str(k).strip()]
        if not t.get("name") or not kws:
            continue
        if t.get("until") and str(t["until"]) < today:      # expired topic
            continue
        rx = [re.compile(r"\b" + re.escape(k) + r"\b", re.I) if re.search(r"[A-Za-z]", k) else re.compile(re.escape(k)) for k in kws]
        out.append({"name": t["name"], "keywords": kws, "weight": int(t.get("weight", 3)),
                    "sections": t.get("sections", ["gujarat", "national", "angles"]), "rx": rx})
    return out

def match_priority(text, sec, topics):
    return [t["name"] for t in topics if sec in t["sections"] and any(rx.search(text) for rx in t["rx"])]

def priority_feeds(topics):
    """For each priority topic, add searches so the topic is covered properly in every section."""
    feeds = []
    for t in topics:
        en = [k for k in t["keywords"] if re.search(r"[A-Za-z]", k)]
        gu = [k for k in t["keywords"] if not re.search(r"[A-Za-z]", k)]
        q = lambda ws: "(" + " OR ".join('"%s"' % w if " " in w else w for w in ws) + ")"
        tag, secs = t["name"], t["sections"]
        angle_words = '(explained OR analysis OR impact OR "what it means" OR how OR why OR opinion)'
        if en and "national" in secs:
            feeds.append({"name": f"Priority: {tag} (national)", "section": "national", "lang": "en", "search": f"{q(en)} when:1d"})
        if en and "gujarat" in secs:
            feeds.append({"name": f"Priority: {tag} (Gujarat)", "section": "gujarat", "lang": "en", "search": f"Gujarat {q(en)} when:1d"})
        if gu and "gujarat" in secs:
            feeds.append({"name": f"Priority: {tag} (Gujarati)", "section": "gujarat", "lang": "gu", "search": f"{q(gu)} when:1d"})
        if en and "angles" in secs:
            feeds.append({"name": f"Priority angles: {tag}", "section": "angles", "lang": "en", "search": f"{q(en)} {angle_words} when:7d", "angle_filter": True, "any_place": True})
            feeds.append({"name": f"Priority angles: {tag} and Gujarat", "section": "angles", "lang": "en", "search": f"Gujarat {q(en)} {angle_words} when:14d", "angle_filter": True})
        if gu and "angles" in secs:
            feeds.append({"name": f"Priority angles: {tag} (Gujarati)", "section": "angles", "lang": "gu", "search": f"{q(gu)} when:14d", "any_place": True})
    return feeds

# ---- helpers ----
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
    if CRIME_EN.search(title) or any(w in title for w in CRIME_GU):
        topics.append("crime")
    if POL_EN.search(title) or any(w in title for w in POL_GU):
        topics.append("politics")
    return topics

def find_themes(title):
    low = title.lower()
    return [name for name, rx in THEMES if re.search(rx, low)][:3]

def good_summary(summary, title):
    s = (summary or "").strip()
    if len(s) < 40:
        return ""
    if norm(s)[:50] == norm(title)[:50]:
        return ""
    return s

def find_types(title):
    found = [name for name, rx, gu in ANGLE_TYPES if rx.search(title) or any(w in title for w in gu)]
    return found[:3]

def find_region(text):
    low = text.lower()
    for name, rx in REGIONS:
        if re.search(r"\b(?:" + rx + r")", low):
            return name
    return "Statewide"

def title_ok(title):
    return len(title.split()) >= 5 and not JUNK_TITLE.search(title)

def angle_check(title, summary, lang, feed):
    """Returns the angle types for a real, Gujarat-related feature story, or None for author pages, search pages and off-topic items."""
    if not title_ok(title) or NOT_ANGLE.search(title):
        return None
    if not feed.get("any_place"):           # priority-topic searches are not limited to Gujarat places
        if lang == "en" and not PLACE_RE.search(title + " " + summary):
            return None
        if lang == "gu" and not any(w in title + summary for w in PLACE_GU):
            return None
    types = find_types(title)
    if feed.get("angle_filter"):
        if not types:
            return None
        if CRIME_EN.search(title) and "Explainer" not in types:
            return None
    elif not types:
        types = ["Feature"]
    return types

def cap_angles(items):
    counts, out = {}, []
    for r in items:                         # newest first
        n = counts.get(r["source"], 0)
        if n < ANGLE_CAP.get(r["source"], ANGLE_CAP_DEFAULT):
            out.append(r)
            counts[r["source"]] = n + 1
    return out

STOP = set("""the and for with from that this has have had are was were will its into over after before
about amid says said say news live update updates latest today new man woman police gujarat ahmedabad surat
vadodara rajkot gandhinagar ગુજરાત અમદાવાદ સુરત વડોદરા રાજકોટ ગાંધીનગર""".split())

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
        sums = [r["summary"] for r in g if r.get("summary")]
        out.append({
            "section": section, "title": rows[0]["title"], "lang": rows[0]["lang"], "latest": rows[0]["published"],
            "summary": max(sums, key=len) if sums else "",
            "priority": sorted({p for r in g for p in r.get("priority", [])}),
            "boost": max([PRIORITY_WEIGHTS.get(p, 1) for r in g for p in r.get("priority", [])], default=0),
            "cities": sorted({c for r in g for c in r["cities"]}),
            "topics": sorted({t for r in g for t in r["topics"]}),
            "items": [{"title": r["title"], "link": r["link"], "source": r["source"], "published": r["published"]} for r in rows],
        })
    out.sort(key=lambda c: (len(c["items"]), c["latest"]), reverse=True)
    return out[:limit]

# ---- summaries from the article page's own description ----
META_RES = [re.compile(p, re.I | re.S) for p in (
    r'<meta[^>]+(?:property|name)=["\'](?:og:description|twitter:description|description)["\'][^>]*content=["\']([^"\']+)["\']',
    r'<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\'](?:og:description|twitter:description|description)["\']')]

def page_description(url):
    try:
        req = Request(url, headers={"User-Agent": UA, "Accept-Language": "en-IN,en;q=0.8,gu;q=0.6"})
        with urlopen(req, timeout=8) as r:
            page = r.read(300000).decode("utf-8", errors="ignore")
        for rx in META_RES:
            m = rx.search(page)
            if m:
                return clean(m.group(1), 260)
    except Exception:
        pass
    return ""

def add_summaries(clusters, now):
    recent = (now - timedelta(hours=36)).isoformat()
    pool, seen = [], set()
    def take(cs, k):
        cs = sorted(cs, key=lambda c: (len(c["items"]), c["latest"]), reverse=True)[:k]
        for c in cs:
            if id(c) not in seen:
                seen.add(id(c))
                pool.append(c)
    need = lambda c: not c["summary"] and c["latest"] >= recent
    for sec, k in (("gujarat", 60), ("national", 35), ("business", 20)):
        take([c for c in clusters if c["section"] == sec and need(c)], k)
    for topic in ("crime", "politics"):
        take([c for c in clusters if c["section"] == "gujarat" and topic in c["topics"] and need(c)], 15)
    deadline = time.time() + 150
    def work(c):
        for it in c["items"][:3]:
            if time.time() > deadline:
                return
            if "news.google.com" in it["link"]:
                continue                        # Google redirect pages have no description
            s = good_summary(page_description(it["link"]), c["title"])
            if s:
                c["summary"] = s
                return
    with ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(work, pool))
    return sum(1 for c in pool if c["summary"])

def add_item_summaries(items):
    todo = [r for r in items if not r["summary"] and "news.google.com" not in r["link"]][:60]
    deadline = time.time() + 90
    def work(r):
        if time.time() > deadline:
            return
        s = good_summary(page_description(r["link"]), r["title"])
        if s:
            r["summary"] = s
    with ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(work, todo))

def load_angles_cache():
    try:
        return json.load(open(ANGLES_CACHE, encoding="utf-8"))
    except Exception:
        return None

def save_angles_cache(sig, now, items, status):
    os.makedirs("cache", exist_ok=True)
    with open(ANGLES_CACHE, "w", encoding="utf-8") as f:
        json.dump({"sig": sig, "fetched": now.isoformat(), "items": items, "status": status}, f, ensure_ascii=False)

# ---- News Capsules ----
CAPSULE_PLAN = [("priority", "Priority topics", 6, ""), ("gujarat", "Gujarat", 12, ""), ("national", "National", 6, ""), ("crime", "Crime (Gujarat)", 4, "crime"),
                ("politics", "Politics (Gujarat)", 4, "politics"), ("business", "Business & Wealth", 3, "")]

def iso(s):
    return datetime.fromisoformat(s)

def build_capsule(kind, clusters, now):
    now_ist = now.astimezone(IST)
    if kind == "morning":
        start = (now_ist - timedelta(days=1)).replace(hour=18, minute=0, second=0, microsecond=0)
    else:
        start = now_ist.replace(hour=6, minute=0, second=0, microsecond=0)
        if start > now_ist:
            start -= timedelta(days=1)
    frm, to = start.astimezone(timezone.utc), now
    day_ago = to - timedelta(hours=24)
    used, sections = set(), []
    for key, label, n, topic in CAPSULE_PLAN:
        src = key if key in ("national", "business") else "gujarat"
        if key == "priority":
            ok = lambda c: c["section"] in ("gujarat", "national") and c.get("priority") and id(c) not in used
        else:
            ok = lambda c: c["section"] == src and id(c) not in used and (not topic or topic in c["topics"])
        rank = (lambda c, its: (c.get("boost", 0), len(its), c["latest"])) if key == "priority" else (lambda c, its: (0, len(its), c["latest"]))
        main = []
        for c in clusters:
            if ok(c):
                its = [i for i in c["items"] if frm <= iso(i["published"]) <= to]
                if its:
                    main.append((rank(c, its), c, its))
        main.sort(key=lambda x: x[0], reverse=True)
        chosen = [(c, its, False) for _, c, its in main[:n]]
        if len(chosen) < n:                     # not enough in the window: add the next best from the last 24 hours
            have = {id(c) for c, _, _ in chosen}
            fill = []
            for c in clusters:
                if ok(c) and id(c) not in have:
                    its = [i for i in c["items"] if iso(i["published"]) >= day_ago]
                    if its:
                        fill.append((rank(c, its), c, its))
            fill.sort(key=lambda x: x[0], reverse=True)
            chosen += [(c, its, True) for _, c, its in fill[:n - len(chosen)]]
        stories = []
        for c, its, is_fill in chosen:
            used.add(id(c))
            stories.append({"title": its[0]["title"], "link": its[0]["link"], "summary": c["summary"], "count": len(its),
                            "sources": [{"name": i["source"], "link": i["link"]} for i in its], "latest": its[0]["published"],
                            "cities": c["cities"], "lang": c["lang"], "fill": is_fill, "priority": c.get("priority", [])})
        if key == "priority" and stories:
            label = "Priority: " + ", ".join(sorted({p for st in stories for p in st["priority"]}))
        sections.append({"key": key, "label": label, "stories": stories})
    return {"kind": kind, "title": "Morning News Capsule" if kind == "morning" else "Evening News Capsule",
            "built": now.isoformat(), "from": frm.isoformat(), "to": to.isoformat(), "date_ist": now_ist.strftime("%Y-%m-%d"), "sections": sections}

def update_capsules(clusters, now):
    force = os.environ.get("CAPSULE_FORCE", "none").strip().lower()
    now_ist = now.astimezone(IST)
    today, hour = now_ist.strftime("%Y-%m-%d"), now_ist.hour
    os.makedirs("capsules", exist_ok=True)
    for kind, lo, hi in (("morning", 7, 12), ("evening", 13, 24)):      # prepared from 7:00 AM and from 1:00 PM India time
        path = f"capsules/{kind}.json"
        try:
            done = json.load(open(path, encoding="utf-8")).get("date_ist")
        except Exception:
            done = None
        if (lo <= hour < hi and done != today) or force in (kind, "both"):
            cap = build_capsule(kind, clusters, now)
            with open(path, "w", encoding="utf-8") as f:
                json.dump(cap, f, ensure_ascii=False)
            print(f"Prepared the {cap['title']}: " + ", ".join(f"{s['label']} {len(s['stories'])}" for s in cap["sections"]))

# ---- main ----
def main():
    cfg = json.load(open("feeds.json", encoding="utf-8"))
    feeds = [f for f in cfg["feeds"] if f.get("enabled", True)]
    now = datetime.now(timezone.utc)
    force = os.environ.get("CAPSULE_FORCE", "none").strip().lower()
    prios = load_priorities(now)
    PRIORITY_WEIGHTS.clear()
    PRIORITY_WEIGHTS.update({t["name"]: t["weight"] for t in prios})
    feeds = feeds + priority_feeds(prios)
    if prios:
        print("Priority topics:", ", ".join(f"{t['name']} (weight {t['weight']})" for t in prios))

    # Angle stories change slowly, so they are checked every 3 hours and saved; the other sections are checked every run.
    angle_feeds = [f for f in feeds if f.get("section") == "angles"]
    other_feeds = [f for f in feeds if f.get("section") != "angles"]
    sig = hashlib.md5((str(ANGLE_LOGIC_VERSION) + json.dumps(angle_feeds, sort_keys=True, ensure_ascii=False) + json.dumps([(t["name"], t["keywords"], t["weight"], t["sections"]) for t in prios], ensure_ascii=False)).encode()).hexdigest()
    cache = load_angles_cache()
    fresh = bool(cache) and cache.get("sig") == sig and (now - iso(cache["fetched"])) < timedelta(hours=ANGLES_REFRESH_HOURS)
    refresh = bool(angle_feeds) and (not fresh or force == "angles")

    with ThreadPoolExecutor(max_workers=12) as ex:
        results = list(ex.map(fetch, other_feeds + (angle_feeds if refresh else [])))

    sections = {s: {"items": [], "extra": [], "seen": {}} for s in MAX_AGE_HOURS}
    status = []
    for feed, got, err in results:
        sec = feed.get("section", "gujarat")
        eng = engine_of(feed)
        status.append({"name": feed["name"], "section": sec, "engine": eng, "ok": err is None and len(got) > 0, "count": len(got), "error": err})
        bucket = sections[sec]
        for it in got:
            d = it["date"] or now
            if d < now - timedelta(hours=MAX_AGE_HOURS[sec]):
                continue
            link = unwrap_link(it["link"])
            title, source = it["title"], it["source"]
            if eng == "google" and " - " in title:      # Google News: "Headline - Publisher"
                head, tail = title.rsplit(" - ", 1)
                title, source = head, (source or tail)
            if not source:
                source = source_from_link(link) if eng in ("bing", "yahoo") else feed["name"]
            source = canon(source)
            lang = detect_lang(title)
            if lang == "hi":
                continue                                # no Hindi
            if sec != "gujarat" and lang != "en" and not (sec == "angles" and lang == "gu"):
                continue
            summary = "" if eng == "google" else good_summary(it["summary"], title)
            topics = find_topics(title) if sec == "gujarat" else []
            themes, types, region = [], [], ""
            if sec == "business" and not PF_RE.search(title + " " + it["summary"]):
                continue
            if sec == "angles":
                types = angle_check(title, it["summary"], lang, feed)
                if types is None:
                    continue
                themes = find_themes(title + " " + it["summary"])
                region = find_region(title + " " + it["summary"])
            low = title.lower()
            prio = match_priority(title + " " + it["summary"], sec, prios) if sec in ("gujarat", "national", "angles") else []
            rec = {
                "title": title, "link": link, "source": source, "published": d.isoformat(), "lang": lang, "priority": prio,
                "cities": [c for c, ws in CITIES.items() if any(w in low or w in title for w in ws)] if sec == "gujarat" else [],
                "topics": topics, "themes": themes, "section": sec, "summary": summary,
            }
            if sec == "angles":
                rec["types"], rec["region"] = types, region
            key = norm(title)
            if not key:
                continue
            if key in bucket["seen"]:
                first = bucket["seen"][key]             # same headline, another outlet: counted, not listed twice
                if summary and not first["summary"]:
                    first["summary"] = summary
                bucket["extra"].append(rec)
            else:
                bucket["seen"][key] = rec
                bucket["items"].append(rec)
            for rel in it["related"]:                   # other outlets Google lists for the same story
                rsrc, rtitle = canon(rel["source"]), rel["title"]
                if rsrc and rtitle and rsrc != source and sec in ("gujarat", "national") and detect_lang(rtitle) != "hi":
                    bucket["extra"].append({**rec, "title": rtitle, "link": rel["link"], "source": rsrc, "summary": "",
                                            "topics": find_topics(rtitle) if sec == "gujarat" else []})

    if refresh:
        ang = sections["angles"]
        ang["items"].sort(key=lambda x: x["published"], reverse=True)
        ang["items"] = cap_angles(ang["items"])[:MAX_ITEMS["angles"]]
        add_item_summaries(ang["items"])
        save_angles_cache(sig, now, ang["items"], [s for s in status if s["section"] == "angles"])
        print(f"Angle stories refreshed: {len(ang['items'])} kept")
    elif cache and angle_feeds:
        sections["angles"]["items"] = cache["items"]
        status += [{**s, "cached": True} for s in cache["status"]]
        print(f"Angle stories reused from {cache['fetched'][:16]} (next check after {ANGLES_REFRESH_HOURS} hours)")

    if sum(len(b["items"]) for b in sections.values()) == 0:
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

    add_summaries(clusters, now)
    update_capsules(clusters, now)

    payload = {"updated": now.isoformat(), "items": items, "clusters": clusters, "feeds": status}
    os.makedirs("site", exist_ok=True)
    with open("site/news.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False)
    shutil.copy("index.html", "site/index.html")
    if os.path.isdir("capsules"):
        shutil.copytree("capsules", "site/capsules", dirs_exist_ok=True)
    ok = sum(1 for s in status if s["ok"])
    withsum = sum(1 for c in clusters if c["summary"])
    print(f"Saved {len(items)} stories and {len(clusters)} story groups ({withsum} with summaries) from {ok}/{len(status)} sources.")
    for s in status:
        if not s["ok"]:
            print("  not working:", s["name"], f"[{s['engine']}]", "|", s["error"] or "no items")

if __name__ == "__main__":
    main()

