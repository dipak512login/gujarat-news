"""Starts the news update with the extra features: daily automatic 'Today's big story',
'enabled: false' for priority topics, and at most two priority stories in Top News capsules.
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

_orig_explainers = F.build_explainers
def build_explainers(clusters, items, prios, now):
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

F.CAPSULE_PLAN[0] = ("priority", "Priority topics", 2, "")        # only one or two priority stories in the capsules

try:                                                              # the login screen file must be published next to index.html
    import shutil
    os.makedirs("site", exist_ok=True)
    shutil.copy("gate.js", "site/gate.js")
except Exception as e:
    print("gate.js not copied:", type(e).__name__)if __name__ == "__main__":
    F.main()
