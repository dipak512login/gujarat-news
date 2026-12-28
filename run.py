"""Starts the news update with the extra features: daily automatic 'Today's big story',
'enabled: false' for priority topics, a stronger capsule, the new page name and logo, and wider Top News defaults.
The workflow runs this file (python run.py). fetch_news.py itself is not changed."""
import json, os, re
from datetime import timedelta
import fetch_news as F

AUTO_NAME = "Today's big story"
AUTO_FILE = F.RUNCACHE + "/auto_story.json"

def settings():
    try:
        return json.load(open(F.PRIORITIES_FILE, encoding="utf-8"))
    except Exception:
        return {}

_orig_load = F.load_priorities
def load_priorities(now):
    """Same as before, but a topic with "enabled": false is skipped."""
    off = {t.get("name") for t in settings().get("topics", []) if t.get("enabled") is False}
    return [t for t in _orig_load(now) if t["name"] not in off]
F.load_priorities = load_priorities

def pick_auto(clusters, prios, now):
    """One big story for the day: reported by many outlets, recent, not already a priority."""
    ist = now.astimezone(F.IST)
    day = ist.strftime("%Y-%m-%d") if ist.hour >= 6 else (ist - timedelta(days=1)).strftime("%Y-%m-%d")
    cands = [c for c in clusters if c["section"] in ("gujarat", "national") and not c.get("priority") and len(c["items"]) >= 3
             and now - F.iso(c["latest"]) <= timedelta(hours=18)]
    cands = [c for c in cands if not F.is_sports(c["title"])]
    try:
        saved = json.load(open(AUTO_FILE, encoding="utf-8"))
    except Exception:
        saved = {}
    if saved.get("day") == day and saved.get("tokens"):          # keep the same story all day
        tk = set(saved["tokens"])
        for c in sorted(clusters, key=lambda c: len(c["items"]), reverse=True):
            if c["section"] in ("gujarat", "national") and not c.get("priority") and F.same_story(tk, F.tokens(c["title"])):
                return c
    if not cands:
        return None
    best = max(cands, key=lambda c: (len(c["items"]), c["latest"]))
    os.makedirs(F.RUNCACHE, exist_ok=True)
    json.dump({"day": day, "tokens": sorted(F.tokens(best["title"])), "title": best["title"]}, open(AUTO_FILE, "w", encoding="utf-8"), ensure_ascii=False)
    return best


# ---------------- National = hard news only ----------------
SOFT_RX = re.compile(r"\b(wordle|quordle|connections|crossword|sudoku|horoscope|zodiac|astrology|tarot|lottery|lotto|powerball|mega millions|recipe|recipes|"
                     r"fashion|outfit|makeup|skincare|hairstyle|celebrity|red carpet|bigg boss|netflix|ott release|box office|trailer|"
                     r"reality show|dating|relationship advice|gift guide|best deals|black friday|cyber monday|amazon deal|discount code|coupon|"
                     r"how to watch|live stream|where to watch|review:|unboxing|gadget|iphone \d+|playstation|xbox|nintendo|fortnite|trivia|quiz|"
                     r"puzzle|today's answer|answer and hints|hints for|nyt)\b", re.I)
HARD_RX = re.compile(r"\b(government|govt|minister|ministry|prime minister|\bpm\b|modi|parliament|lok sabha|rajya sabha|assembly|cabinet|bill|law|act|"
                     r"supreme court|high court|court|verdict|bail|ed|cbi|nia|police|arrest|arrested|killed|dead|death|dies|died|injured|attack|terror|"
                     r"blast|explosion|accident|crash|collision|fire|flood|earthquake|cyclone|landslide|storm|protest|strike|riot|violence|clash|"
                     r"election|elections|poll|polls|vote|voting|bjp|congress|aap|tmc|dmk|shiv sena|ncp|party|chief minister|\bcm\b|governor|mla|mp|"
                     r"opposition|budget|economy|economic|gdp|inflation|rbi|repo rate|rate cut|tax|gst|tariff|trade|export|import|rupee|sensex|nifty|"
                     r"stock market|bank|loan|jobs|unemployment|msme|fiscal|deficit|subsidy|scheme|policy|ban|order|ruling|notice|probe|investigation|"
                     r"scam|fraud|corruption|army|military|defence|border|china|pakistan|bangladesh|nepal|ukraine|russia|gaza|israel|iran|ceasefire|war|"
                     r"un|nato|summit|treaty|sanction|trump|biden|xi|putin|rail|railway|airport|flight|airline|disaster|rescue|toll|migrants|visa)\b", re.I)


# ---------------- Business = policy, rules, economy and personal finance (no stock tips or prices) ----------------
BIZ_JUNK = re.compile(r"(stocks? (to buy|to watch|to sell|in focus|picks?|under|for)|buy or sell|target price|share price|stock price|price target|"
                      r"shares? (jump|surge|soar|rally|rise|gain|fall|slump|tank|crash|plunge|slide|drop|hit|zoom|climb|trade|end|settle)|"
                      r"stocks? (jump|surge|soar|rally|rise|gain|fall|slump|tank|crash|plunge|slide|drop|zoom|climb)|"
                      r"stock market today|sensex today|nifty today|sensex,? nifty|nifty,? sensex|closing bell|opening bell|market (wrap|live|outlook)|"
                      r"top (gainers|losers)|multibagger|penny stocks?|best (mutual funds?|stocks?|sip|etfs?)|top \d+ (mutual funds?|stocks?|funds?|etfs?)|"
                      r"\b\d+ (stocks?|mutual funds?|funds?|etfs?|shares?)\b|mutual funds? (picks?|nav)|\bnfo\b|which (mutual fund|stock|fund)|"
                      r"should you (buy|invest|sell)|analysts? (recommend|suggest|bullish|bearish)|brokerage|buy rating|technical (analysis|view)|"
                      r"\bgmp\b|ipo (allotment|subscription|listing|status|review)|(gold|silver|bitcoin|crypto) price|price today|rate today|"
                      r"stock market|sensex|nifty|dividend stock|dalal street|bull run|bear market|portfolio (picks?|ideas?)|"
                      r"how to (invest|become|make)|crorepati|millionaire|get rich|retire early)", re.I)
BIZ_POLICY = re.compile(r"\b(rbi|reserve bank|repo rate|monetary policy|budget|gst|gst council|finance ministry|finance minister|sebi|irdai|pfrda|epfo|epf|ppf|nps|"
                        r"pension|insurance|new rules?|rule change|rules? (from|change|changed|tighten)|from (january|february|march|april|may|june|july|august|"
                        r"september|october|november|december|\d{1,2}(st|nd|rd|th)?)|effective|notif\w*|circular|guidelines?|norms|regulat\w*|policy|"
                        r"government|govt|cabinet|ministry|scheme|subsidy|tariff|duty|gdp|inflation|economy|economic|fiscal|trade (deal|pact|data)|"
                        r"tax slab|income tax|itr|tax (rules?|refund|relief|saving)|loan (rules?|rates?)|home loan|emi|interest rates?|fixed deposits?|fd rates?|"
                        r"credit (card|score)|cibil|upi|salary|wages?|jobs?|unemployment|msme|export|import|labou?r code|gratuity|savings (scheme|account)|"
                        r"real estate|rera|stamp duty|property (rules?|tax)|banks?|rupee|forex|current account|deficit|growth)\b", re.I)

# Market-data and stock-tip pages (share prices, Buy/Hold/Sell calls, daily rate boards) and section/index pages are not stories.
STOCK_TIP_RX = re.compile(
    r"\b(target price|price target|stocks? to (buy|watch|sell|bet on)|buy or sell|buy,? sell or hold|hold rating|"
    r"(buy|sell|hold|accumulate|reduce|outperform|overweight) (rating|call|recommendation|tag)|rated (buy|hold|sell)|"
    r"brokerages?|share price|stock price|multibagger|penny stocks?|stocks? in focus|stocks? to track|stock market today|"
    r"(sensex|nifty|bank nifty) (today|live|opening|closing)|today'?s? (gold|silver|petrol|diesel|share|stock|market)|"
    r"(gold|silver|petrol|diesel)( and (silver|gold))? (rate|price)s? (today|now|live|in \w+)|gold-silver (rate|price)s?|"
    r"ipo gmp|gmp today|dividend (stock|record date)|shares? (jump|surge|rally|fall|slip|tank|crash|zoom|soar|gain|rise|drop|slide)s?)\b"
    r"|શેર(નો|ના)? ભાવ|ટાર્ગેટ પ્રા[ઇઈ]સ|હોલ્ડ રેટિંગ|બાય રેટિંગ|શેર ખરીદવો|"
    r"આજનો (સોના|ચાંદી|ડીઝલ|પેટ્રોલ)\S* ભાવ|આજના (સોના|ચાંદી|ડીઝલ|પેટ્રોલ)\S* ભાવ|(સોના|ચાંદી)\S* ભાવ આજે", re.I)
INDEX_WORDS = {"city", "cities", "news", "live", "today", "update", "updates", "latest", "headlines", "samachar", "photos", "videos"}
GU_INDEX = {"શહેર", "સમાચાર", "ન્યૂઝ", "લાઈવ", "લાઇવ", "અપડેટ"}
INDEX_LINK_RX = re.compile(r"/(tag|tags|topic|topics|category|categories|author|authors|city|cities)/[^/?#]+/?(?:[?#].*)?$", re.I)
def is_index_page(title, link=""):
    t = (title or "").strip()
    w = t.split()
    if link and INDEX_LINK_RX.search(link):
        return True
    if not w or any(ch.isdigit() for ch in t):
        return False
    if len(w) <= 3 and re.fullmatch(r"[A-Za-z .&'-]+", t) and w[-1].lower() in INDEX_WORDS:
        return True
    if len(w) <= 2 and re.fullmatch(r"[A-Za-z .&'-]+", t) and not re.search(r"\b(?:" + "|".join(INDEX_WORDS) + ")\b", t, re.I):
        return len(w) == 1 and t.lower() in {"gujarat", "ahmedabad", "surat", "vadodara", "baroda", "rajkot", "gandhinagar", "bhavnagar", "jamnagar", "kutch", "india", "world", "business", "politics"}
    if len(w) <= 2 and w[-1] in GU_INDEX:
        return True
    return False
def is_junk_item(title, link=""):
    return bool(STOCK_TIP_RX.search(title or "")) or is_index_page(title, link)

_orig_is_sports = F.is_sports
def is_sports(title, link=""):
    """Sports plus everyday non-news (games, horoscopes, deals, entertainment, share-price pages, index pages) are all left out."""
    return _orig_is_sports(title, link) or bool(SOFT_RX.search(title)) or is_junk_item(title, link)
F.is_sports = is_sports

def hard_only(clusters, items):
    before = len(clusters)
    clusters[:] = [c for c in clusters if c["section"] != "national"
                   or (not any(SOFT_RX.search(i["title"]) for i in c["items"]) and any(HARD_RX.search(i["title"]) for i in c["items"]))]
    def biz_ok(t):
        return not BIZ_JUNK.search(t) or bool(re.search(r"\b(rbi|repo rate|monetary policy|budget|gst council|finance minist\w+|sebi|irdai|new rules?|rule change|notif\w+|circular|government|govt|cabinet|policy|tax slab|epfo|pension)\b", t, re.I))
    clusters[:] = [c for c in clusters if c["section"] != "business"
                   or (any(biz_ok(i["title"]) and BIZ_POLICY.search(i["title"] + " " + i.get("summary", "")) for i in c["items"])
                       and sum(1 for i in c["items"] if not biz_ok(i["title"])) <= len(c["items"]) / 2)]
    items[:] = [i for i in items if not SOFT_RX.search(i["title"]) and not (i.get("section") == "business" and not biz_ok(i["title"]))]
    print("Hard-news filter: removed", before - len(clusters), "soft national/business stories")

_orig_explainers = F.build_explainers
def build_explainers(clusters, items, prios, now):
    try:
        hard_only(clusters, items)
    except Exception as e:
        print("National filter skipped -", type(e).__name__, str(e)[:100])
    if settings().get("auto_story", True):
        try:
            c = pick_auto(clusters, prios, now)
            if c is not None:
                c["priority"] = [AUTO_NAME]
                c["boost"] = 3
                F.PRIORITY_WEIGHTS[AUTO_NAME] = 3
                prios.append({"name": AUTO_NAME, "keywords": [], "weight": 3, "sections": ["gujarat", "national"], "rx": []})
                print("Today's big story:", c["title"][:90])
        except Exception as e:
            print("Today's big story: skipped -", type(e).__name__, str(e)[:100])
    return _orig_explainers(clusters, items, prios, now)
F.build_explainers = build_explainers

def add_extra_feeds():
    """Adds the extra Gujarat sources in extra_feeds.json to the list of feeds (feeds.json itself is not changed)."""
    try:
        base = json.load(open("feeds.json", encoding="utf-8"))
        extra = json.load(open("extra_feeds.json", encoding="utf-8")).get("feeds", [])
        base["feeds"] = [f for f in base["feeds"] if f.get("engine") != "yahoo" and f.get("name") != "IndiaSpend"]
        have = {(f["name"], f.get("search"), f.get("url")) for f in base["feeds"]}
        base["feeds"] += [f for f in extra if (f["name"], f.get("search"), f.get("url")) not in have]
        json.dump(base, open("feeds.json", "w", encoding="utf-8"), ensure_ascii=False)
        print("Extra feeds added:", len(base["feeds"]), "feeds in total")
    except Exception as e:
        print("Extra feeds skipped:", type(e).__name__)

_orig_trusted = F.load_trusted
def load_trusted():
    t = _orig_trusted()
    try:
        t = (set(t) | {F.norm_name("GSTV"), F.norm_name("Gujarat Tak")}) if t else t
    except Exception:
        pass
    return t
F.load_trusted = load_trusted

F.CAPSULE_PLAN[0] = ("priority", "Priority topics", 8, "")        # all priority stories come first in the capsules (up to 8)


# ---------------- page name, logo and wider Top News (applied to the published copy of index.html) ----------------
PAGE_NAME = "Gujarati News Dashboard"
def patch_page():
    path = "site/index.html"
    try:
        html = open(path, encoding="utf-8").read()
        logo = open("app-icon.svg", encoding="utf-8").read().strip().replace("<svg ", "<svg width=\"46\" height=\"46\" style=\"border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.3)\" ", 1) if os.path.exists("app-icon.svg") else ""
    except Exception as e:
        print("Page patch skipped:", type(e).__name__)
        return
    reps = [
        ("<title>Gujarat News Live</title>", f"<title>{PAGE_NAME}</title>"),
        ('<div class="eyebrow">Newsroom dashboard</div>', ''),
        ('<button class="view" role="tab" id="v-morning" aria-selected="false">Morning News Capsule</button>', '<button class="view" role="tab" id="v-morning" aria-selected="false" hidden style="display:none">Morning News Capsule</button>'),
        ('<button class="view" role="tab" id="v-evening" aria-selected="false">Evening News Capsule</button>', '<button class="view" role="tab" id="v-evening" aria-selected="false" hidden style="display:none">Evening News Capsule</button>'),
        ("<h1>Gujarat News Live</h1>", f'<h1 style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px"><span class="clogo" style="display:inline-flex;line-height:0">{logo}</span> {PAGE_NAME}</h1>'),
        ('{"1h":1,"2h":2,"3h":3,"24h":24}', '{"1h":1,"2h":2,"3h":3,"6h":6,"12h":12,"24h":24}'),
        ('["3h","Last 3 hours"],["24h"', '["3h","Last 3 hours"],["6h","Last 6 hours"],["12h","Last 12 hours"],["24h"'),
        ('lang:true,city:true,win:"2h",min:"2",color:"--c-guj"', 'lang:true,city:true,win:"6h",min:"1",color:"--c-guj"'),
        ('win:"2h",min:"2",age:"14"', 'win:"6h",min:"1",age:"14"'),
        ('src:"national",topic:"",lang:false,city:false,win:"1h",min:"2"', 'src:"national",topic:"",lang:false,city:false,win:"6h",min:"2"'),
        ("India's biggest stories right now, English outlets only, ranked by how many outlets are covering them.", "India's hard news right now: politics, economy, government decisions, big incidents and elections, ranked by how many outlets are covering them."),
        ("const prio=pr.slice(0,8);", "const prio=pr.slice(0,30);"),
        ("const MIN_STORIES=10;", "const MIN_STORIES=15;"),
        ("slice(0,25);const main=rows.length;", "slice(0,45);const main=rows.length;"),
        ("</head>", ('<link rel="stylesheet" href="theme.css">\n' if "theme.css" not in html else "") + ('<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="theme-color" content="#1e2a78">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Gujarati News">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n' if "manifest.webmanifest" not in html else "") + ("<!-- Cloudflare Web Analytics --><script defer src=\"https://static.cloudflareinsights.com/beacon.min.js\" data-cf-beacon='{\"token\": \"4f6a3da46b964b0284eb7f2b4d664e63\"}'></script><!-- End Cloudflare Web Analytics -->\n" if "cloudflareinsights" not in html else "") + "</head>"),
        ('<script src="youtube.js"></script>', '<script src="youtube.js"></script>\n  <script src="aibar.js"></script>\n  <script src="lanes.js"></script>\n  <script src="decisions.js"></script>\n  <script src="decide.js"></script>\n  <script src="events.js"></script>\n  <script src="discover.js"></script>\n  <script src="gap.js"></script>\n  <script src="topic.js"></script>\n  <script src="social.js"></script>\n  <script src="language.js"></script>\n  <script src="checkerdesk.js"></script>\n  <script src="story.js"></script>\n  <script src="today.js"></script>\n  <script src="guide.js"></script>\n  <script src="live.js"></script>\n  <script src="desk.js"></script>\n  <script src="navorder.js"></script>\n  <script src="layout.js"></script>' if 'events.js' not in html else '<script src="youtube.js"></script>'),
    ]
    for a, b in reps:
        if a in html:
            html = html.replace(a, b, 1)
        else:
            print("Page patch: not found ->", a[:50])
    open(path, "w", encoding="utf-8").write(html)

# ---------------- stronger capsules ----------------
CAP_SYSTEM = ("You are a careful editor on a Gujarat newsroom desk. For each story you get headlines and a short summary from trusted outlets. "
              "Use ONLY the information given. Never add facts, names, numbers or places from your own knowledge. "
              "Write in English. Return only JSON.")


def enrich_capsules():
    try:
        news = json.load(open("site/news.json", encoding="utf-8"))
    except Exception:
        return
    ideas = (news.get("youtube") or {}).get("news_ideas") or []
    itk = [(F.tokens(i["title"]), i) for i in ideas]
    use_ai = bool(os.environ.get("ANTHROPIC_API_KEY", "").strip())
    for kind in ("morning", "evening"):
        path = f"capsules/{kind}.json"
        try:
            cap = json.load(open(path, encoding="utf-8"))
        except Exception:
            continue
        todo = []
        for sec in cap.get("sections", []):
            for st in sec.get("stories", []):
                tk = F.tokens(st["title"])
                st.pop("idea", None)
                for t, i in itk:
                    if F.same_story(tk, t) or tk == t:
                        st["idea"] = {"text": i["text"], "why": i["why"], "labels": i["labels"]}
                        break
                if use_ai and not st.get("enriched"):
                    todo.append(st)
        for k in range(0, len(todo), 8):
            chunk = todo[k:k + 8]
            lines = "\n".join(f"{n}. Headlines: {st['title']} | Outlets: {', '.join(x['name'] for x in st['sources'][:5])} | Summary: {st.get('summary', '')}" for n, st in enumerate(chunk))
            old = F.EXPLAINER_SYSTEM
            F.EXPLAINER_SYSTEM = CAP_SYSTEM
            try:
                got = F.ask_claude("Stories:\n" + lines + '\n\nReturn JSON: {"stories":[{"n":0,"summary":"two plain sentences saying what happened","why":"one sentence on why it matters to people in Gujarat, only from the text above","watch":"one short line on what to check or watch next, phrased as a question or a thing to verify, not a fact"}]} with one entry per number.')
            finally:
                F.EXPLAINER_SYSTEM = old
            if isinstance(got, dict):
                for it in got.get("stories", []):
                    try:
                        st = chunk[int(it["n"])]
                    except Exception:
                        continue
                    if it.get("summary"):
                        st["summary"] = str(it["summary"])[:420]
                    st["why"] = str(it.get("why", ""))[:260]
                    st["watch"] = str(it.get("watch", ""))[:200]
                    st["enriched"] = True
        json.dump(cap, open(path, "w", encoding="utf-8"), ensure_ascii=False)
        if os.path.isdir("site/capsules"):
            json.dump(cap, open(f"site/capsules/{kind}.json", "w", encoding="utf-8"), ensure_ascii=False)
    print("Capsules: ideas" + (" and AI notes" if use_ai else " (no AI key: no 'why it matters' lines)") + " added")


# ---------------- Coming events in Gujarat (political, sports, cultural, festivals, important days) ----------------
EVENT_SKIP = re.compile(r"\b(concerts?|live show|live in concert|singing|singer|music (night|show|festival)|stage show|comedy|stand-?up|standup|"
                        r"theat(er|re)|drama|play|musical|dj night|dandiya night|talent show|reality show|fashion show|tour live)\b", re.I)
EVENT_CATS = {"politics", "govt", "visit", "news", "sports", "culture", "festival", "day"}
EVENT_LEAD = {"politics": 21, "govt": 7, "visit": 2, "news": 5, "sports": 14, "culture": 7, "festival": 7, "day": 5}

def build_events():
    import datetime as dt
    path = "events.json"
    if not os.path.exists(path):
        print("Events: events.json not found")
        return
    cfg = json.load(open(path, encoding="utf-8"))
    raw = cfg.get("events", [])
    window = int(cfg.get("window_days", 60))
    ist = dt.timezone(dt.timedelta(hours=5, minutes=30))
    today = dt.datetime.now(ist).date()
    out, skipped = [], 0
    for e in raw:
        try:
            title = str(e.get("title", "")).strip()
            cat = e.get("cat") if e.get("cat") in EVENT_CATS else "culture"
            if not title or EVENT_SKIP.search(title):
                skipped += 1
                continue
            start = dt.date.fromisoformat(str(e["date"])[:10])
            end = dt.date.fromisoformat(str(e["end"])[:10]) if e.get("end") else start
            if e.get("repeat") == "yearly":
                while end < today:
                    start = start.replace(year=start.year + 1)
                    end = end.replace(year=end.year + 1)
            if end < today or (start - today).days > window:
                continue
            lead = int(e.get("lead", EVENT_LEAD[cat]))
            days = (start - today).days
            plan_by = start - dt.timedelta(days=lead)
            out.append({
                "title": title, "gu": e.get("gu", ""), "cat": cat, "place": e.get("place", ""),
                "note": e.get("note", ""), "sure": bool(e.get("sure", True)), "url": e.get("url", ""),
                "start": start.isoformat(), "end": end.isoformat(), "days": days,
                "ongoing": start <= today <= end, "plan_by": plan_by.isoformat(),
                "plan_now": plan_by <= today and end >= today,
            })
        except Exception as ex:
            print("Events: skipped one entry -", type(ex).__name__, str(e.get("title", ""))[:40])
    try:                                                           # announced visits and programmes found in live news
        import events_live
        for ev in events_live.detect(today):
            if ev["start"]:
                st = dt.date.fromisoformat(ev["start"])
                en = dt.date.fromisoformat(ev["end"] or ev["start"])
                if (st - today).days > window:
                    continue
                out.append({"title": ev["title"], "gu": "", "cat": ev["cat"], "place": ev["place"],
                            "note": "Announced in the news. Reported by " + (ev["source"] or "a news outlet") + ". Open the story for the full schedule.",
                            "sure": True, "url": ev["url"], "start": st.isoformat(), "end": en.isoformat(), "days": (st - today).days,
                            "ongoing": st <= today <= en, "plan_by": st.isoformat(), "plan_now": False, "auto": True, "tbc": False})
            else:
                out.append({"title": ev["title"], "gu": "", "cat": ev["cat"], "place": ev["place"],
                            "note": "Announced in the news on " + ev["pub"] + " (" + (ev["source"] or "a news outlet") + "). The date is not clear in the headline: open the story to check.",
                            "sure": False, "url": ev["url"], "start": ev["pub"], "end": ev["pub"], "days": None, "ongoing": False,
                            "plan_by": ev["pub"], "plan_now": False, "auto": True, "tbc": True})
    except Exception as ex:
        print("Events: live detection skipped -", type(ex).__name__, str(ex)[:100])
    try:
        import events_live
        before = len(out)
        out = events_live.merge_duplicates(out)
        if len(out) < before:
            print("Events:", before - len(out), "repeated events merged")
    except Exception as ex:
        print("Events: duplicate check skipped -", type(ex).__name__, str(ex)[:100])
    out.sort(key=lambda x: (1 if x.get("tbc") else 0, x["start"] if not x["ongoing"] else "0000", x["title"]))
    os.makedirs("site", exist_ok=True)
    json.dump({"updated": today.isoformat(), "events": out}, open("site/events.json", "w", encoding="utf-8"), ensure_ascii=False)
    try:
        import shutil
        shutil.copy("events.js", "site/events.js")
        shutil.copy("navorder.js", "site/navorder.js")
        shutil.copy("social.js", "site/social.js")
        shutil.copy("language.js", "site/language.js")
        shutil.copy("checkerdesk.js", "site/checkerdesk.js")
        if os.path.exists("language_rules.txt"):
            shutil.copy("language_rules.txt", "site/language_rules.txt")
        shutil.copy("aibar.js", "site/aibar.js")
        shutil.copy("lanes.js", "site/lanes.js")
        shutil.copy("decisions.js", "site/decisions.js")
        shutil.copy("decide.js", "site/decide.js")
        shutil.copy("layout.js", "site/layout.js")
        shutil.copy("ai_config.json", "site/ai_config.json")
        shutil.copy("story.js", "site/story.js")
        shutil.copy("today.js", "site/today.js")
        shutil.copy("topic.js", "site/topic.js")
        shutil.copy("guide.js", "site/guide.js")
        shutil.copy("live.js", "site/live.js")
        shutil.copy("theme.css", "site/theme.css")
        for f in ("manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"):
            shutil.copy(f, "site/" + f)
    except Exception as ex:
        print("Events: could not copy events.js -", type(ex).__name__)
    print("Events:", len(out), "coming events published (", sum(1 for x in out if x.get("auto")), "from live news );", skipped, "skipped as shows/concerts")

try:                                                              # ask search engines not to list the dashboard (obscurity only, this is NOT security)
    os.makedirs("site", exist_ok=True)
    open("site/robots.txt", "w", encoding="utf-8").write(
        "# Asks search engines not to list this dashboard. It does not stop anyone who has the link: this is not security.\n"
        "# Note: crawlers only read robots.txt at the top of the website address, so the noindex tag inside index.html does the real work.\n"
        "User-agent: *\nDisallow: /\n")
except Exception as e:
    print("robots.txt not written:", type(e).__name__)

try:                                                              # the login screen file must be published next to index.html
    import shutil
    os.makedirs("site", exist_ok=True)
    shutil.copy("gate.js", "site/gate.js")
except Exception as e:
    print("gate.js not copied:", type(e).__name__)

def build_gap_step():
    import gap
    gap.build_gap()

def build_desk_step():
    import desk
    desk.build_desk()

def build_discover_step():
    import discover
    discover.build_discover()

def build_topic_step():
    import topic_tracker
    topic_tracker.build_topic()

def build_meeting_step():
    import meeting
    meeting.build_meeting()

if __name__ == "__main__":
    add_extra_feeds()
    import angles_filter
    angles_filter.install(F)
    F.main()
    for step in (enrich_capsules, build_events, build_discover_step, build_gap_step, build_desk_step, build_meeting_step, build_topic_step, patch_page):               # extras after the main update; they can never stop the news
        try:
            step()
        except Exception as e:
            print(step.__name__, "skipped -", type(e).__name__, str(e)[:120])
