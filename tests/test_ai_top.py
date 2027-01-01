"""AI top 10: no network. Run: python3 -m unittest tests.test_ai_top"""
import os, sys, json, shutil, tempfile, unittest
from datetime import datetime, timezone, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import fetch_news as F
import ai_top

def news(n=30):
    now = datetime.now(timezone.utc)
    cl = []
    for i in range(n):
        cl.append({"section": "gujarat", "title": f"Story number {i} about Gujarat", "priority": [],
                   "items": [{"source": "Divya Bhaskar", "published": (now - timedelta(minutes=10 + i)).isoformat()},
                             {"source": "Sandesh", "published": (now - timedelta(minutes=12 + i)).isoformat()}]})
    cl.append({"section": "national", "title": "A national story", "items": [{"source": "TOI", "published": now.isoformat()}]})
    return {"clusters": cl}

class T(unittest.TestCase):
    def test_prompt_and_candidates(self):
        now = datetime.now(F.IST)
        c = ai_top.candidates(news(), now)
        self.assertEqual(len(c), 30)
        self.assertFalse(any("national" in x["title"] for x in c))
        p = ai_top.build_prompt(c, now)
        self.assertTrue(p.startswith("You are a senior news editor at a Gujarati"))   # the only opening the AI helper accepts for this
        self.assertLess(len(p), 12000)
    def test_parse(self):
        c = [{"title": f"T{i}"} for i in range(12)]
        good = json.dumps({"picks": [{"c": "S3", "why": "a"}, {"c": "S1", "why": "b"}, {"c": "S3", "why": "dup"}, {"c": "S99", "why": "bad"}, {"c": "x", "why": "bad"}]})
        r = ai_top.parse_picks("```json\n" + good + "\n```", c)
        self.assertEqual([x["title"] for x in r], ["T2", "T0"])
        self.assertEqual(ai_top.parse_picks("I cannot do that", c), [])
        self.assertEqual(ai_top.parse_picks('{"picks": "nonsense"}', c), [])
        self.assertEqual(len(ai_top.parse_picks('noise {"picks":[{"c":"S1","why":"x"}]} noise', c)), 1)
    def run_in_tmp(self, reply, existing=None):
        tmp = tempfile.mkdtemp(); old = os.getcwd()
        try:
            os.chdir(tmp); os.makedirs("site"); os.makedirs("cache")
            json.dump(news(), open("site/news.json", "w"))
            if existing: json.dump(existing, open("cache/ai_top.json", "w"))
            sys.modules.setdefault("meeting", __import__("meeting"))
            ai_top.build_ai_top(ask=lambda p: {"result": reply})
            return json.load(open("site/ai_top.json", encoding="utf-8")) if os.path.exists("site/ai_top.json") else None
        finally:
            os.chdir(old); shutil.rmtree(tmp, ignore_errors=True)
    def test_good_reply_saved(self):
        reply = json.dumps({"picks": [{"c": f"S{i}", "why": "કારણ"} for i in range(1, 11)]})
        out = self.run_in_tmp(reply)
        self.assertEqual(len(out["items"]), 10)
    def test_bad_reply_keeps_old(self):
        old = {"at": (datetime.now(F.IST) - timedelta(hours=2)).isoformat(), "items": [{"title": "Old", "why": ""}] * 10}
        out = self.run_in_tmp("sorry, no", existing=old)
        self.assertEqual(out["items"][0]["title"], "Old")
        self.assertIsNone(self.run_in_tmp("sorry, no"))

if __name__ == "__main__":
    unittest.main()
