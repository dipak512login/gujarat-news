"""Daily morning meeting list. Once a day (from 06:30 IST) it gathers the day's filtered news plus a few extra kinds of story
(health, features, diaspora, weather, mandi, viral and sports), asks the AI helper to choose about 12 stories for Gujarati readers,
and saves the result as site/meeting.json for the Today's stories tab. The AI only chooses from the lists it is given.
Runs from run.py after the news update; it can never stop the news. Sources: meeting_feeds.json and meeting_sources.json."""
import sys, json, re, os, shutil, time
from datetime import timedelta
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.error import HTTPError

F = sys.modules.get("fetch_news") or sys.modules["__main__"]
CACHE = "cache/meeting.json"
START_HOUR, START_MIN = 6, 30                      # the list is made from 06:30 IST
MAX_PROMPT = 11800                                 # the AI helper refuses longer prompts
ORIGIN = "https://dipak512login.github.io"
UA = "Mozilla/5.0 (compatible; GujaratNewsDesk/1.0)"

def load_json(path, default):
    try:
        return json.load(open(path, encoding="utf-8"))
    except Exception:
        return default

def allowed_names():
    return {F.norm_name(n) for n in load_json("meeting_sources.json", {}).get("trusted", []) if str(n).strip()}

# ---------------- candidates ----------------
def news_candidates(news, ok, now):
    """The same filtered clusters the dashboard shows, limited to the last 18 hours and to outlets on the meeting list."""
    rows = []
    for c in news.get("clusters", []):
        if c["section"] not in ("gujarat", "national", "business"):
            continue
        items = [i for i in c["items"] if F.norm_name(i["source"]) in ok]
        if not items:
            continue
        try:
            newest = max(F.iso(i["published"]) for i in items)
        except Exception:
            continue
        if now - newest > timedelta(hours=18):
            continue
        rows.append({"c": c, "items": items, "newest": newest})
    key = lambda r: (1 if r["c"].get("priority") else 0, len(r["items"]), r["newest"])
    pick = lambda f, n: sorted([r for r in rows if f(r["c"])], key=key, reverse=True)[:n]
    topic = lambda t: (lambda c: c["section"] == "gujarat" and t in (c.get("topics") or []))
    out, seen = [], set()
    def add(lst, kind):
        for r in lst:
            if r["c"]["title"] in seen:
                continue
            seen.add(r["c"]["title"])
            out.append({"kind": kind, "title": r["c"]["title"], "n": len(r["items"]), "newest": r["newest"], "link": r["items"][0]["link"],
                        "source": r["items"][0]["source"], "priority": bool(r["c"].get("priority"))})
    add(pick(topic("crime"), 3), "Gujarat crime")
    add(pick(topic("politics"), 3), "Gujarat politics")
    add(pick(lambda c: c["section"] == "gujarat", 9), "Gujarat")
    add(pick(lambda c: c["section"] == "national", 4), "National")
    add(pick(lambda c: c["section"] == "business", 4), "Business")
    return out

def extra_candidates(ok, now, fetch=None):
    """Health, features, diaspora, weather, mandi, viral and sports, from meeting_feeds.json (these never reach Top News)."""
    fetch = fetch or F.fetch
    feeds = load_json("meeting_feeds.json", {}).get("feeds", [])
    with ThreadPoolExecutor(max_workers=6) as ex:
        results = list(ex.map(fetch, feeds))
    out, seen = [], set()
    for feed, got, err in results:
        kind = feed.get("kind", "feature")
        eng = F.engine_of(feed)
        if err:
            print("Meeting: feed failed -", feed["name"], err[:60])
        for it in got:
            d = it.get("date")
            if d is None or d > now + timedelta(hours=2):
                continue
            title, source = it["title"], it.get("source") or ""
            link = F.unwrap_link(it["link"])
            if eng == "google" and " - " in title:
                head, tail = title.rsplit(" - ", 1)
                title, source = head, (source or tail)
            source = F.domain_name(it.get("source_url", "")) or F.canon(source or feed["name"])
            if F.norm_name(source) not in ok or F.blocked_source(source, link, it.get("source_url", "")):
                continue
            if kind not in ("sports", "viral") and F.is_sports(title, link):
                continue                                    # sports are allowed only in the sports and viral slots
            if F.detect_lang(title) == "hi":
                continue
            age = now - d
            if age > timedelta(hours=(168 if kind == "history" else 96 if kind in ("feature", "inspire") else 48)) or title in seen:
                continue
            seen.add(title)
            out.append({"kind": kind, "title": title, "n": 1, "newest": d, "link": link, "source": source, "priority": False})
    out.sort(key=lambda x: x["newest"], reverse=True)
    pick = []
    for kind, n in (("health", 6), ("feature", 4), ("history", 4), ("inspire", 4), ("youth", 3), ("diaspora", 2), ("civic", 3), ("viral", 3), ("sports", 5)):
        pick += [x for x in out if x["kind"] == kind][:n]
    return pick

def trend_lines(now):
    """What people are searching in Gujarat and India right now. Sports are kept here because the viral slot may use them."""
    try:
        res = F.fetch_trends()
    except Exception:
        return []
    out = []
    for g in res:
        for t in g.get("items", [])[:8]:
            out.append({"geo": g["name"], "q": t["query"], "traffic": t.get("traffic", ""), "sports": bool(t.get("sports")),
                        "news": [n["title"] for n in t.get("news", [])[:1]]})
    return out[:10]

# ---------------- prompt ----------------
SLOTS = """Choose 12 stories (11 if a slot has nothing good), strongest first within each slot, using this mix:
- 2 Gujarat hard news or civic stories (daily-life impact: civic works, weather, prices, local incidents)
- 1 Gujarat crime, law or politics story of real public interest (only one of the two, whichever is stronger)
- 1 business or pocket story (gold and silver, markets, tax, prices, jobs, farm rates)
- 2 health stories (doctor-backed, everyday, useful for families, with at least one aimed at women or young people)
- 2 big features: a Gujarat human or culture feature, or a historical story or anniversary with a fresh hook (a date this week, a new find, a debate)
- 1 'inspire me' story: a Gujarati (especially a woman or a young person) who achieved something, or a person from a small town or village
- 1 sports story: a result, a record, a Gujarati athlete or a debate; sports works well for us, so pick one every day if the lists have anything
- 1 young-audience or women-focused story (education, careers, exams, safety, rights, money, relationships, trends, anything this group is discussing)
- 1 diaspora, viral or fact-check story (use the viral and trending lists; a viral claim only as a fact-check)
Any story can also be framed as an explainer. A feature, historical or inspire-me story may be an 'AI આઇડિયા' not based on the lists, but give at most three of those. If a slot has nothing good, skip it; do not fill it with something weak or invented."""

RULES = """OUR REQUIREMENTS AND BBC GUJARATI-STYLE STANDARDS:
- Our team is small and our reporters are on the ground. Prefer stories where a reporter can add something nobody else has (a visit, a voice, a document, a short video) and mention that in the angle. Prefer big, shareable stories over rewriting routine news that every outlet already has. We are actively growing young (under 35) and women audiences on the website and social pages, so choose angles, voices and formats (Short, card, reel, explainer) that work for them. Our website's strongest content is feature, health, historical, sports and 'inspire me' stories.
- Readers: Gujarat first (Ahmedabad, Surat, Rajkot, Vadodara, Saurashtra, Kutch, North and South Gujarat), city traders and MSMEs, farmers, families, students and job seekers, and the Gujarati diaspora. What they come back for every day: hyperlocal and civic news, weather and monsoon alerts, business and gold or silver rates, mandi prices and farm schemes. Next: state politics, schemes and jobs, crime and breaking incidents. Then: culture, cinema, spirituality, sports and NRI news explained in simple Gujarati.
- Accuracy and verification first: use only the lists below. Do not invent facts, figures, quotes, names or events. Say what must be confirmed and with which official body or person.
- Impartiality and fairness: give the other side or the official response. No sensational language. For crime use 'alleged' or 'accused' where the law needs it, no graphic detail, protect victims and minors, no speculation about motives.
- Explain, do not just report: why it happened, what it means for readers' lives, what comes next.
- Fresh and new: a story must have a real new development in the last day. Old stories without news are left out.
- Voices: include women, rural and ordinary people where the story allows.
- A viral rumour is pitched only as a fact-check against official records, never as fact.
- The same event can appear in Gujarati and in English: treat it as one story.
- Headlines: Gujarati, 65 to 75 characters, the main place, person or topic in the first 3 words, no clickbait, no '!!' or '?!'."""

OUT = """Give exactly one section per story. title = 'સ્ટોરી N: ' plus a short Gujarati slot tag (for example ગુજરાત/નાગરિક, ક્રાઇમ, રાજકારણ, બિઝનેસ, આરોગ્ય, ફીચર, ઇતિહાસ, પ્રેરણા, સ્પોર્ટ્સ, યુવા/મહિલા, ડાયસ્પોરા, વાઇરલ). text = lines starting with '- ', in this order:
- 'હેડલાઇન:' one Gujarati headline
- 'કેમ આજે:' one sentence on what is new and why readers care
- 'કોને અસર:' who in Gujarat is affected and how, in one short line (for a story with no direct effect, write: સીધી અસર નથી)
- 'એંગલ:' our own angle, how we add value beyond the outlets
- 'ચકાસવું અને ફોન:' what to confirm and which official body or person to call
- 'ફોર્મેટ:' text, explainer, long video, Short or card, plus one detail on what to show
- 'પ્રયાસ:' how much work: S (quick update), M (standard article), L (explainer or service story) or XL (field reporting or video), with the reason in a few words
- 'આધાર:' the codes of the stories used, for example C3, C7. Write 'AI આઇડિયા' if it is a feature idea that is not based on a listed story.
Write everything in simple Gujarati. Keep codes, proper nouns and acronyms in English."""

def fmt_age(now, d):
    m = max(0, int((now - d).total_seconds() // 60))
    return f"{m} min" if m < 90 else f"{round(m / 60)} h"

def build_prompt(cands, trends, yt, disc, now, trim=0):
    cs = cands[:len(cands) - trim] if trim else cands
    lines = []
    for i, c in enumerate(cs, 1):
        d = disc.get(c["title"])
        lines.append(f"- C{i} | {c['kind']} | {c['title'][:105]} | {c['n']} outlet{'s' if c['n'] > 1 else ''} ({c['source']}) | {fmt_age(now, c['newest'])} ago"
                     + (" | priority" if c["priority"] else ""))
    t = [f"- {x['geo']}: {x['q']}" + (f" ({x['traffic']})" if x["traffic"] else "") + (" [sport]" if x["sports"] else "") + (f" - {x['news'][0][:70]}" if x["news"] else "") for x in trends[:max(4, 10 - trim)]]
    v = [f"- {x['title'][:80]} | {x['channel']} | {x.get('per_hour', 0)}/hr" for x in yt["videos"][:max(3, 5 - trim)]]
    q = [f"- {x['q'][:110]}" for x in yt["questions"][:max(2, 4 - trim)]]
    ist = now.astimezone(F.IST).strftime("%d %b %Y, %I:%M %p IST")
    return ("You are a senior news editor at a Gujarati digital newsroom. Prepare the curated story list for today's morning editorial meeting: the stories we should do today, chosen for Gujarati readers.\n\n"
            + SLOTS + "\n\n" + RULES + "\n\n" + OUT + "\n\nNow: " + ist
            + "\n\nCandidate stories (code | kind | headline | outlets | age):\n" + "\n".join(lines)
            + "\n\nSearches rising now (a viral or sports story may come from here, but only if a candidate story above covers it):\n" + ("\n".join(t) or "(none)")
            + "\n\nTop news-channel videos on YouTube (what viewers watch):\n" + ("\n".join(v) or "(none)")
            + "\n\nViewer questions from comments (ideas only, not facts):\n" + ("\n".join(q) or "(none)"))

# ---------------- the AI helper ----------------
def ask_worker(prompt, plan=True):
    url = load_json("ai_config.json", {}).get("worker_url")
    if not url:
        raise RuntimeError("no AI helper address in ai_config.json")
    last = ""
    for attempt in range(3):
        req = Request(url, data=json.dumps({"prompt": prompt, **({"mode": "plan"} if plan else {})}).encode("utf-8"),
                      headers={"Content-Type": "application/json", "Origin": ORIGIN, "User-Agent": UA})
        try:
            with urlopen(req, timeout=150) as r:
                return json.load(r)
        except HTTPError as e:
            try:
                last = json.load(e).get("error", "")
            except Exception:
                last = f"HTTP {e.code}"
            if e.code != 503:
                raise RuntimeError("AI helper refused: " + str(last)[:120])
        except Exception as e:
            last = type(e).__name__
        time.sleep(25)
    raise RuntimeError("AI helper busy: " + str(last)[:80])

def parse_sections(text):
    t = (text or "").strip()
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", t)
    try:
        d = json.loads(t)
        return d if isinstance(d, list) else []
    except Exception:
        pass
    out, depth, start, instr, esc = [], 0, None, False, False          # keep the complete objects of a cut-off answer
    for i, ch in enumerate(t):
        if instr:
            esc = (not esc and ch == "\\"); instr = not (ch == '"' and not esc) if not esc else instr
            continue
        if ch == '"':
            instr = True
        elif ch == "{":
            depth += 1; start = i if depth == 1 else start
        elif ch == "}":
            depth -= 1
            if depth == 0 and start is not None:
                try:
                    out.append(json.loads(t[start:i + 1]))
                except Exception:
                    pass
                start = None
    return out

def to_items(sections, cands, now):
    byc = {f"C{i}": c for i, c in enumerate(cands, 1)}
    items = []
    for s in sections[:14]:
        title, text = str(s.get("title", "")).strip(), s.get("text", "")
        raw = text if isinstance(text, str) else "\n".join(map(str, text))
        lines = []
        for ln in raw.split("\n"):
            ln = re.sub(r"^\s*[-•*]\s*", "", ln).strip()
            if ":" in ln:
                k, v = ln.split(":", 1)
                if v.strip():
                    lines.append({"k": k.strip()[:40], "v": v.strip()[:600]})
        if not any(l["k"].startswith("હેડલાઇન") for l in lines):
            continue
        basis = " ".join(l["v"] for l in lines if l["k"].startswith("આધાર"))
        codes = [c for c in dict.fromkeys(re.findall(r"\bC\d+\b", basis)) if c in byc]
        src = [{"code": c, "title": byc[c]["title"][:140], "url": byc[c]["link"], "source": byc[c]["source"], "age": fmt_age(now, byc[c]["newest"]), "kind": byc[c]["kind"]} for c in codes]
        items.append({"title": title[:80], "lines": lines, "sources": src, "ai_idea": not src})
    return items

# ---------------- main step ----------------
def due(now_ist, existing, manual):
    today = now_ist.date().isoformat()
    if (now_ist.hour, now_ist.minute) < (START_HOUR, START_MIN):
        return False
    if existing and existing.get("date") == today:
        if not manual:
            return False
        try:
            return now_ist - F.iso(existing["at"]) > timedelta(hours=2)        # a manual run refreshes a list that is over 2 hours old
        except Exception:
            return True
    return True

def build_meeting(now=None, ask=None, fetch=None):
    ask = ask or ask_worker
    now = now or F.datetime.now(F.IST)
    existing = load_json(CACHE, None)
    manual = os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch" or bool(os.environ.get("MEETING_FORCE"))
    if existing:
        os.makedirs("site", exist_ok=True)
        json.dump(existing, open("site/meeting.json", "w", encoding="utf-8"), ensure_ascii=False)      # show the last list while a new one is made
    if not due(now, existing, manual):
        print("Meeting: " + ("list for today is ready" if existing and existing.get("date") == now.date().isoformat() else "not due yet"))
        return
    news = load_json("site/news.json", {})
    ok = allowed_names()
    if not ok:
        print("Meeting: meeting_sources.json is missing or empty; nothing made")
        return
    cands = news_candidates(news, ok, now) + extra_candidates(ok, now, fetch)
    if len([c for c in cands if c["kind"].startswith("Gujarat")]) < 3:
        print("Meeting: too few Gujarat stories right now; will try again next run")
        return
    disc = {p["title"]: p for p in load_json("site/discover.json", {}).get("picks", [])}
    y = news.get("youtube") or {}
    w48 = now - timedelta(hours=48)
    vids = []
    for v in (y.get("videos") or []):
        try:
            if F.iso(v["published"]) >= w48:
                vids.append(v)
        except Exception:
            pass
    vids.sort(key=lambda v: v.get("per_hour") or 0, reverse=True)
    yt = {"videos": vids, "questions": (((y.get("insights") or {}).get("questions") or {}).get("top") or [])}
    trends = trend_lines(now)
    trim = 0
    prompt = build_prompt(cands, trends, yt, disc, now)
    while len(prompt) > MAX_PROMPT and trim < len(cands) - 12:
        trim += 1
        prompt = build_prompt(cands, trends, yt, disc, now, trim)
    cands = cands[:len(cands) - trim] if trim else cands
    print(f"Meeting: {len(cands)} candidate stories, prompt {len(prompt)} characters")
    res = ask(prompt)
    items = to_items(parse_sections(res.get("result", "")), cands, now)
    if len(items) < 6:
        print("Meeting: the AI gave only", len(items), "usable stories; keeping the earlier list")
        return
    out = {"date": now.date().isoformat(), "at": now.isoformat(), "cut": bool(res.get("cut")), "candidates": len(cands), "items": items}
    os.makedirs("cache", exist_ok=True)
    json.dump(out, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(out, open("site/meeting.json", "w", encoding="utf-8"), ensure_ascii=False)
    print(f"Meeting: list ready with {len(items)} stories")
