"""Govt tab and trusted list: no network. Run: python3 -m unittest tests.test_govt  (or python3 tests/test_govt.py)"""
import os, sys, json, shutil, tempfile, types, unittest
from datetime import datetime, timezone, timedelta
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import fetch_news as F

def now_iso(mins=30):
    return datetime.now(timezone.utc) - timedelta(minutes=mins)

class Rules(unittest.TestCase):
    def setUp(self):
        os.chdir(ROOT)
        F.TRUSTED.clear(); F.TRUSTED.update(F.load_trusted())
        F.GOVT.clear(); F.GOVT.update(F.load_govt())
    def test_announcements(self):
        yes = ["Rajesh Power Services Ltd signs ₹3,436 crore MoU with Gujarat Govt", "Gujarat cabinet approves new solar policy",
               "CM flags off 50 new buses in Surat", "Gujarat inks pact with Japan firm", "મુખ્યમંત્રીએ નવા પુલનું લોકાર્પણ કર્યું"]
        no = ["Gujarat MoU scam: ED arrests two officials", "Three dead as bridge collapse hits Vadodara", "Congress alleges fraud in MoU deal",
              "Surat diamond units face crisis", "High court asks Gujarat govt to explain MoU delay"]
        for t in yes: self.assertTrue(F.is_govt_announcement(t), t)
        for t in no: self.assertFalse(F.is_govt_announcement(t), t)
    def test_trusted(self):
        for n in ["Divya Bhaskar", "Kutch Mitra", "kutchmitra", "Phulchhab", "Vibes Of India", "Maktoob Media", "The Wire", "Mumbai Samachar", "Gujarat First", "I Am Gujarat", "GSTV Gujarati news", "Mint Money"]:
            self.assertTrue(F.is_trusted(n), n)
        for n in ["Jamawat", "Hum Dekhenge", "Multibagg AI", "ChiniMandi", "Social News XYZ", "NorthBlockSouthBlock"]:
            self.assertFalse(F.is_trusted(n), n)
    def test_govt_sources_kept_not_outlets(self):
        for n in ["CMO Gujarat", "PIB", "RBI", "SEBI"]:
            self.assertTrue(F.is_trusted(n) and F.is_govt_source(n), n)
        self.assertFalse(F.is_govt_source("Divya Bhaskar"))

class EndToEnd(unittest.TestCase):
    def test_reroute(self):
        tmp = tempfile.mkdtemp()
        for f in ("trusted_sources.json", "govt_sources.json", "index.html"):
            shutil.copy(os.path.join(ROOT, f), tmp)
        json.dump({"feeds": [
            {"name": "TV9 Gujarati", "section": "gujarat", "lang": "en", "url": "x1", "local": True},
            {"name": "RBI", "section": "govt", "lang": "en", "url": "x2", "all_india": True},
            {"name": "Times of India", "section": "national", "lang": "en", "url": "x3"}]}, open(os.path.join(tmp, "feeds.json"), "w"))
        def it(title, src, link):
            return {"title": title, "link": link, "source": src, "source_url": "", "summary": "", "date": now_iso(), "related": []}
        data = {"x1": [it("Gujarat signs MoU worth 500 crore with Tata in Dholera", "Divya Bhaskar", "http://a/1"),
                       it("Gujarat signs MoU worth 500 crore with Tata in Dholera", "Jamawat", "http://a/2"),
                       it("Three killed in Rajkot road accident", "Sandesh", "http://a/3")],
                "x2": [it("- RBI", "RBI", "http://r/2"), it("RBI cancels licence of a Gujarat cooperative bank", "RBI", "http://r/1")],
                "x3": [it("Parliament passes new bill", "Times of India", "http://t/1")]}
        old = (F.fetch, F.add_summaries, F.build_explainers, F.trends_cached, F.save_summary_cache, F.load_summary_cache, os.getcwd(), sys.modules.get("youtube_news"))
        F.fetch = lambda feed: (feed, data[feed["url"]], None)
        F.add_summaries = lambda *a, **k: None
        F.build_explainers = lambda *a, **k: []
        F.trends_cached = lambda n: []
        F.save_summary_cache = lambda: None
        F.load_summary_cache = lambda n: {}
        sys.modules["youtube_news"] = types.SimpleNamespace(youtube_block=lambda *a, **k: {"ok": False, "videos": [], "channels": []})
        try:
            os.chdir(tmp)
            F.main()
            news = json.load(open("site/news.json", encoding="utf-8"))
        finally:
            F.fetch, F.add_summaries, F.build_explainers, F.trends_cached, F.save_summary_cache, F.load_summary_cache = old[:6]
            os.chdir(old[6])
            if old[7] is not None: sys.modules["youtube_news"] = old[7]
            else: sys.modules.pop("youtube_news", None)
            shutil.rmtree(tmp, ignore_errors=True)
        secs = {c["title"][:20]: (c["section"], [i["source"] for i in c["items"]]) for c in news["clusters"]}
        mou = [c for c in news["clusters"] if "MoU" in c["title"]][0]
        self.assertEqual(mou["section"], "govt")                       # announcement leaves Top News
        self.assertEqual([i["source"] for i in mou["items"]], ["Divya Bhaskar"])   # weak outlet dropped
        acc = [c for c in news["clusters"] if "accident" in c["title"]][0]
        self.assertEqual(acc["section"], "gujarat")
        rbi = [c for c in news["clusters"] if "RBI" in c["title"]][0]
        self.assertEqual(rbi["section"], "govt")
        self.assertFalse([c for c in news["clusters"] if c["title"].strip("-– ").strip() in ("", "RBI")])
        self.assertEqual([c for c in news["clusters"] if "Parliament" in c["title"]][0]["section"], "national")

if __name__ == "__main__":
    unittest.main()

class Titles(unittest.TestCase):
    def test_empty_title_dropped(self):
        os.chdir(ROOT)
        F.GOVT.clear(); F.GOVT.update(F.load_govt())
        self.assertEqual(F.norm_name("- CMO Gujarat".lstrip("-–| ")), F.norm_name("CMO Gujarat"))
