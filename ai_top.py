"""Automatic AI top 10 for the Gujarat Top News page. After each news update the AI helper is given the best ~40 Gujarat
stories (headline, outlets, age) and returns the 10 to lead with, in order, each with a one-line reason.
It can only choose from the list it is given; the page ignores anything it cannot match and falls back to the rules order.
Saves site/ai_top.json and cache/ai_top.json. Runs from run.py after the news update; it can never stop the news."""
import sys, json, re, os
from datetime import timedelta

F = sys.modules.get("fetch_news") or sys.modules["__main__"]
CACHE = "cache/ai_top.json"
MAX_PROMPT = 11500
MIN_GAP_MIN = 25                      # do not ask again sooner than this unless the run was started by hand
PICKS = 10

def load_json(path, default):
    try:
        return json.load(open(path, encoding="utf-8"))
    except Exception:
        return default

def candidates(news, now, limit=40):
    rows = []
    for c in news.get("clusters", []):
        if c.get("section") != "gujarat":
            continue
        try:
            newest = max(F.iso(i["published"]) for i in c["items"])
        except Exception:
            continue
        if now - newest > timedelta(hours=18):
            continue
        n = len({i["source"] for i in c["items"]})
        rows.append({"title": c["title"], "n": n, "newest": newest, "priority": bool(c.get("priority")), "lang": c.get("lang", "")})
    rows.sort(key=lambda r: (r["priority"], r["n"], r["newest"]), reverse=True)
    return rows[:limit]

def age(now, t):
    m = max(0, int((now - t).total_seconds() // 60))
    return f"{m} min" if m < 90 else f"{round(m / 6) / 10} h"

RULES = """Choose the 10 stories that should lead the Gujarat home page right now, in order, the way a BBC home page editor would.
What belongs at the top: big incidents with deaths or large public impact in Gujarat; politics and big government decisions; what changes from today (new rules, prices, deadlines that affect many people); court orders that affect Gujarat; major public-service stories; a world event only if Indians or Gujarat are directly affected.
What must NOT be at the top: ceremonies, inaugurations, MoU or policy announcements with no stated public effect; routine crime; evergreen how-to or explainer stories (how to apply, benefits of a scheme); horoscopes, celebration or New Year filler; local honours and competitions; private-life items; trivia reported by one outlet.
More outlets reporting a story is a useful signal but not decisive. Use only the headlines given. Do not add facts."""
OUT = """Reply with a JSON array of exactly 10 items, best first, each story code used once. For each item, "text" is only the story code (for example "S4") and "why" is at most 14 words in Gujarati saying why it deserves its place."""

def build_prompt(cands, now, trim=0):
    cs = cands[:len(cands) - trim] if trim else cands
    lines = [f"- S{i} | {c['title'][:115]} | {c['n']} outlet{'s' if c['n'] > 1 else ''} | {age(now, c['newest'])} ago" + (" | marked priority" if c["priority"] else "")
             for i, c in enumerate(cs, 1)]
    ist = now.astimezone(F.IST).strftime("%d %b %Y, %I:%M %p IST")
    return ("You are a senior news editor at a Gujarati digital newsroom. " + RULES + "\n\n" + OUT + "\n\nNow: " + ist
            + "\n\nCandidate stories (code | headline | outlets | age):\n" + "\n".join(lines))

def parse_picks(text, cands):
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", (text or "").strip())
    data = None
    for cand in (t, (re.search(r"\[.*\]", t, re.S) or re.search(r"\{.*\}", t, re.S) or [None])[0]):
        if not cand:
            continue
        try:
            data = json.loads(cand)
            break
        except Exception:
            pass
    if isinstance(data, dict):
        data = data.get("picks") or data.get("items") or []
    out, seen = [], set()
    for p in data if isinstance(data, list) else []:
        if not isinstance(p, dict):
            continue
        m = re.search(r"\bS(\d+)\b", str(p.get("text") or p.get("c") or p.get("title") or ""), re.I)
        if not m:
            continue
        i = int(m.group(1)) - 1
        if i < 0 or i >= len(cands) or i in seen:
            continue
        seen.add(i)
        out.append({"title": cands[i]["title"], "why": str(p.get("why", "")).strip()[:200]})
    return out[:PICKS]

def due(now, existing, manual):
    if manual or not existing:
        return True
    try:
        return (now - F.iso(existing["at"])).total_seconds() >= MIN_GAP_MIN * 60
    except Exception:
        return True

def build_ai_top(now=None, ask=None):
    import meeting
    ask = ask or (lambda p: meeting.ask_worker(p, plan=False))
    now = now or F.datetime.now(F.IST)
    existing = load_json(CACHE, None)
    os.makedirs("site", exist_ok=True)
    if existing:
        json.dump(existing, open("site/ai_top.json", "w", encoding="utf-8"), ensure_ascii=False)     # keep showing the last list
    manual = os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch"
    if not due(now, existing, manual):
        print("AI top: recent list is still fresh")
        return
    cands = candidates(load_json("site/news.json", {}), now)
    if len(cands) < 12:
        print("AI top: too few Gujarat stories right now (%d); keeping the earlier list" % len(cands))
        return
    trim = 0
    prompt = build_prompt(cands, now)
    while len(prompt) > MAX_PROMPT and trim < len(cands) - 15:
        trim += 1
        prompt = build_prompt(cands, now, trim)
    cands = cands[:len(cands) - trim] if trim else cands
    print(f"AI top: {len(cands)} candidates, prompt {len(prompt)} characters")
    res = ask(prompt)
    picks = parse_picks(res.get("result", ""), cands)
    if len(picks) < 6:
        print("AI top: the AI gave only", len(picks), "usable picks; keeping the earlier list. Reply started:", str(res.get("result", ""))[:300].replace("\n", " "))
        return
    out = {"at": now.isoformat(), "candidates": len(cands), "items": picks}
    os.makedirs("cache", exist_ok=True)
    json.dump(out, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(out, open("site/ai_top.json", "w", encoding="utf-8"), ensure_ascii=False)
    print(f"AI top: list ready with {len(picks)} stories")
