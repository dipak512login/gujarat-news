"""Finds announced visits and government programmes in Gujarat from live news (PM, Home Minister, CM, Deputy CM, ministers, big programmes).
Used by run.py. It never stops the news: any failure just means no auto events this time."""
import json, os, re, time
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
import fetch_news as F

IST = timezone(timedelta(hours=5, minutes=30))
CACHE = F.RUNCACHE + "/events_live.json"
CACHE_MINUTES = 30

QUERIES = [
    ("Google: PM Modi Gujarat visit", "Modi Gujarat visit when:3d", "en"),
    ("Google: Amit Shah Gujarat", "Amit Shah Gujarat visit OR inaugurate OR programme when:3d", "en"),
    ("Google: CM Bhupendra Patel", "Bhupendra Patel to inaugurate OR \"will attend\" OR \"to visit\" OR \"will chair\" when:2d", "en"),
    ("Google: Deputy CM Sanghavi", "Harsh Sanghavi Gujarat programme OR inaugurate OR \"to attend\" when:2d", "en"),
    ("Google: Union minister Gujarat", "Union minister Gujarat visit OR \"to inaugurate\" when:3d", "en"),
    ("Google: Gujarat govt programme", "Gujarat government \"will launch\" OR \"to launch\" OR \"will hold\" OR \"to hold\" programme when:3d", "en"),
    ("Google: Governor and President", "Gujarat Governor OR President Murmu visit Gujarat when:3d", "en"),
    ("Google: Gujarati CM programme", "મુખ્યમંત્રી ભૂપેન્દ્ર પટેલ કાર્યક્રમ ઉદ્ઘાટન લોકાર્પણ when:2d", "gu"),
    ("Google: Gujarati PM Shah", "વડાપ્રધાન મોદી ગુજરાત પ્રવાસ OR અમિત શાહ ગુજરાત પ્રવાસ when:3d", "gu"),
]

VIP = re.compile(r"\b(pm modi|prime minister|modi|amit shah|shah|home minister|union (home )?minister|union minister|rajnath|nadda|"
                 r"president (droupadi )?murmu|vice[- ]president|governor|acharya devvrat|cm|chief minister|bhupendra patel|"
                 r"deputy cm|deputy chief minister|harsh sanghavi|c ?r patil)\b|વડાપ્રધાન|મોદી|અમિત શાહ|મુખ્યમંત્રી|ભૂપેન્દ્ર પટેલ|રાજ્યપાલ|ગૃહમંત્રી|નાયબ મુખ્યમંત્રી", re.I)
FUTURE = re.compile(r"\b(to visit|will visit|visits?|visiting|to inaugurate|will inaugurate|to lay|will lay|to address|will address|to attend|will attend|"
                    r"to chair|will chair|to launch|will launch|to flag off|will flag off|to hold|will hold|to unveil|will unveil|to preside|"
                    r"to participate|will participate|arrives? in|arriving|scheduled|set to|slated|two-day|three-day|day-long|to begin|to kick off|"
                    r"to dedicate|will dedicate|to felicitate|to review|will review|to lead|will lead|to be held|will be held|will be in)\b|"
                    r"આવશે|ઉદ્ઘાટન કરશે|લોકાર્પણ કરશે|ખાતમુહૂર્ત કરશે|હાજરી આપશે|પ્રવાસે|કાર્યક્રમ યોજાશે", re.I)
PAST = re.compile(r"\b(inaugurated|addressed|launched|attended|visited|chaired|unveiled|dedicated|said|says|slams|hits out|reacts|condole)\b", re.I)
GUJ = re.compile(r"\b(gujarat|ahmedabad|gandhinagar|surat|vadodara|rajkot|kutch|bhuj|somnath|dwarka|junagadh|bhavnagar|jamnagar|mehsana|anand|"
                 r"nadiad|navsari|valsad|bharuch|palanpur|banaskantha|patan|morbi|amreli|porbandar|narmada|ekta nagar|statue of unity|gift city|"
                 r"dholera|sanand|kheda|sabarkantha|himmatnagar|godhra|dahod|vapi|tapi|vyara)\b|ગુજરાત|અમદાવાદ|ગાંધીનગર|સુરત|વડોદરા|રાજકોટ|કચ્છ|સોમનાથ|દ્વારકા|જૂનાગઢ|ભાવનગર|જામનગર", re.I)
SKIP = re.compile(r"\b(concert|singer|singing|comedy|stand-?up|theat(er|re)|stage show|film|movie|trailer|ipl|cricketer|match preview|"
                  r"election result|poll result|horoscope|obituary|dies|death of|killed|arrested|accident)\b", re.I)

MONTHS = {m: i + 1 for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
MON = r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
D1 = re.compile(r"\b(\d{1,2})(?:st|nd|rd|th)?(?:\s*(?:-|to|and|&)\s*(\d{1,2})(?:st|nd|rd|th)?)?\s+" + MON + r"\b", re.I)
D2 = re.compile(r"\b" + MON + r"\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*(?:-|to|and|&)\s*(\d{1,2})(?:st|nd|rd|th)?)?\b", re.I)
GU_MONTHS = {"જાન્યુઆરી": 1, "ફેબ્રુઆરી": 2, "માર્ચ": 3, "એપ્રિલ": 4, "મે": 5, "જૂન": 6, "જુલાઈ": 7, "ઓગસ્ટ": 8, "સપ્ટેમ્બર": 9,
             "ઑક્ટોબર": 10, "ઓક્ટોબર": 10, "નવેમ્બર": 11, "ડિસેમ્બર": 12}
GU_DIG = str.maketrans("૦૧૨૩૪૫૬૭૮૯", "0123456789")
D3 = re.compile(r"(\d{1,2})\s*(" + "|".join(sorted(GU_MONTHS, key=len, reverse=True)) + r")")
D4 = re.compile(r"(?<![\d/.])(\d{1,2})/(\d{1,2})(?![\d/.])")
WEEK = re.compile(r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b", re.I)
WD = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
PLACES = ["Ahmedabad", "Gandhinagar", "Surat", "Vadodara", "Rajkot", "Kutch", "Bhuj", "Somnath", "Dwarka", "Junagadh", "Bhavnagar", "Jamnagar",
          "Mehsana", "Anand", "Nadiad", "Navsari", "Valsad", "Bharuch", "Banaskantha", "Patan", "Morbi", "Amreli", "Porbandar", "Narmada",
          "Ekta Nagar", "Statue of Unity", "GIFT City", "Dholera", "Sanand", "Kheda", "Himmatnagar", "Dahod", "Vapi", "Tapi"]


def mk(y, m, d):
    try:
        return datetime(y, m, d).date()
    except ValueError:
        return None


def find_date(text, pub):
    """Returns (start, end) as dates, or (None, None). pub is the publish date (IST)."""
    def fix(m, d):
        dt = mk(pub.year, m, d)
        if dt and dt < pub - timedelta(days=20):
            dt = mk(pub.year + 1, m, d)
        return dt
    m = D1.search(text)
    if m:
        a = fix(MONTHS[m.group(3)[:3].lower()], int(m.group(1)))
        b = fix(MONTHS[m.group(3)[:3].lower()], int(m.group(2))) if m.group(2) else a
        if a:
            return a, b or a
    m = D3.search(text.translate(GU_DIG))
    if m:
        a = fix(GU_MONTHS[m.group(2)], int(m.group(1)))
        if a:
            return a, a
    m = D4.search(text)
    if m and 1 <= int(m.group(2)) <= 12 and 1 <= int(m.group(1)) <= 31:
        a = fix(int(m.group(2)), int(m.group(1)))          # Indian order: day/month
        if a:
            return a, a
    m = D2.search(text)
    if m:
        mo = MONTHS[m.group(1)[:3].lower()]
        a = fix(mo, int(m.group(2)))
        b = fix(mo, int(m.group(3))) if m.group(3) else a
        if a:
            return a, b or a
    low = text.lower()
    if re.search(r"\btomorrow\b|આવતીકાલે", low):
        return pub + timedelta(days=1), pub + timedelta(days=1)
    if re.search(r"\btoday\b|\btonight\b|આજે", low):
        return pub, pub
    m = WEEK.search(low)
    if m:
        want = WD.index(m.group(1))
        delta = (want - pub.weekday()) % 7
        d = pub + timedelta(days=delta)
        return d, d
    return None, None


def norm_tokens(t):
    return {w for w in re.findall(r"[a-z]{4,}", t.lower())}


def gather():
    feeds = [{"name": n, "search": q, "lang": l} for n, q, l in QUERIES]
    out = []
    with ThreadPoolExecutor(3) as ex:
        for feed, items, err in ex.map(F.fetch, feeds):
            for it in items:
                it["_q"] = feed["name"]
                out.append(it)
    return out


def detect(today):
    """Returns a list of event dicts (start/end/title/source/url/cat/tbc). today is a date in IST."""
    cache = None
    try:
        cache = json.load(open(CACHE, encoding="utf-8"))
    except Exception:
        pass
    now = time.time()
    if cache and now - cache.get("at", 0) < CACHE_MINUTES * 60:
        events = cache.get("events", [])
    else:
        items = gather()
        seen, events = [], []
        for it in items:
            title = it.get("title", "")
            text = title + " " + it.get("summary", "")
            d = it.get("date")
            if not d or not title:
                continue
            pub = d.astimezone(IST).date()
            if (today - pub).days > 3:
                continue
            if not (VIP.search(title) and FUTURE.search(title) and GUJ.search(text)):
                continue
            if SKIP.search(title) or (PAST.search(title) and not re.search(r"\b(will|to|set to|scheduled)\b", title, re.I)):
                continue
            src = it.get("source") or ""
            try:
                if src and not F.is_trusted(src):
                    continue
            except Exception:
                pass
            a, b = find_date(title, pub)
            if not a:
                a, b = find_date(it.get("summary", ""), pub)
            if a and a < today:
                continue
            toks = norm_tokens(title)
            dup = False
            for s in seen:
                if len(toks & s[0]) >= 0.55 * min(len(toks), len(s[0])) and (s[1] == a or not a or not s[1]):
                    dup = True
                    s[2]["more"] = s[2].get("more", 0) + 1
                    break
            if dup:
                continue
            place = next((p for p in PLACES if re.search(r"\b" + p + r"\b", text, re.I)), "")
            ev = {"title": title[:170], "source": src, "url": it.get("link", ""), "pub": pub.isoformat(),
                  "start": a.isoformat() if a else "", "end": (b or a).isoformat() if a else "", "place": place,
                  "cat": "visit" if re.search(r"modi|prime minister|shah|home minister|union|president|governor|vice|nadda|rajnath", text, re.I) else "govt"}
            seen.append((toks, a, ev))
            events.append(ev)
        try:
            os.makedirs(F.RUNCACHE, exist_ok=True)
            json.dump({"at": now, "events": events}, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
        except Exception:
            pass
    keep = []
    for ev in events:
        if ev["start"]:
            if (datetime.fromisoformat(ev["end"] or ev["start"]).date() < today):
                continue
        elif (today - datetime.fromisoformat(ev["pub"]).date()).days > 2:
            continue
        keep.append(ev)
    return keep[:30]


def merge_duplicates(events):
    """Drops repeats of the same event: a curated entry and a live-news item about it, or two live-news items.
    The curated entry is kept (it has the plan note). Two events are the same when their titles share most of their
    words and their dates overlap (or one of them has no date yet)."""
    def span(e):
        try:
            return (datetime.fromisoformat(e["start"]).date(), datetime.fromisoformat(e.get("end") or e["start"]).date())
        except Exception:
            return None
    ordered = sorted(events, key=lambda e: (1 if e.get("auto") else 0, 1 if e.get("tbc") else 0))
    kept = []
    for e in ordered:
        te = norm_tokens(e["title"])
        dup = None
        for k in kept:
            tk = norm_tokens(k["title"])
            if not te or not tk or len(te & tk) < 0.6 * min(len(te), len(tk)):
                continue
            se, sk = (None if e.get("tbc") else span(e)), (None if k.get("tbc") else span(k))
            if se is None or sk is None or (se[0] <= sk[1] and sk[0] <= se[1]):
                dup = k
                break
        if dup is not None:
            dup["more"] = dup.get("more", 0) + 1
            continue
        kept.append(e)
    return kept
