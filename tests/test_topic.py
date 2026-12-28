import json, os, sys, tempfile, unittest
from datetime import datetime, timedelta, timezone
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import topic_tracker as T

RSS_BBC = b"""<?xml version="1.0"?><rss version="2.0"><channel>
<item><title>US strikes Cuba: what we know</title><link>https://www.bbc.com/news/a1</link><pubDate>Mon, 28 Dec 2026 05:00:00 GMT</pubDate><description>Havana shipyard hit</description></item>
<item><title>Weather in Wales</title><link>https://www.bbc.com/news/a2</link><pubDate>Mon, 28 Dec 2026 05:10:00 GMT</pubDate></item>
<item><title>Old Cuba story</title><link>https://www.bbc.com/news/a3</link><pubDate>Mon, 21 Dec 2026 05:10:00 GMT</pubDate></item>
</channel></rss>"""
RSS_GN = """<?xml version="1.0"?><rss version="2.0"><channel>
<item><title>Trump says Cuba strike a success - CBS News</title><link>https://news.google.com/x1</link><pubDate>Mon, 28 Dec 2026 06:00:00 GMT</pubDate><source url="https://cbsnews.com">CBS News</source></item>
<item><title>Cuba condemns US attack - BBC News</title><link>https://news.google.com/x2</link><pubDate>Mon, 28 Dec 2026 07:00:00 GMT</pubDate><source url="https://bbc.com">BBC News</source></item>
</channel></rss>""".encode()
TOPIC = {"id": "t", "title": "T", "start": "2026-12-28T00:00:00+05:30", "days": 3, "keywords": ["cuba", "havana", "ક્યુબા"],
         "feeds": [{"name": "BBC News (World)", "group": "bbc", "url": "bbc"}, {"name": "Google News: Cuba", "group": "auto", "url": "gn"}, {"name": "Broken", "group": "world", "url": "bad"}]}
def fake(url):
    if url == "bbc": return RSS_BBC
    if url == "gn": return RSS_GN
    raise OSError("down")

class Tests(unittest.TestCase):
    def test_collect(self):
        now = datetime(2026, 12, 28, 16, 0, tzinfo=T.IST)
        items, st = T.collect(TOPIC, fake, now)
        titles = {i["title"] for i in items}
        self.assertIn("US strikes Cuba: what we know", titles)
        self.assertNotIn("Weather in Wales", titles)      # no keyword
        self.assertNotIn("Old Cuba story", titles)         # before the start date
        self.assertIn("Trump says Cuba strike a success", titles)   # outlet name cut from the headline
        g = {i["source"]: i["group"] for i in items}
        self.assertEqual(g["BBC News"], "bbc")
        self.assertEqual(g["CBS News"], "world")
        self.assertEqual([s["ok"] for s in st], [True, True, False])
    def test_bbc_via_google_news_counts_as_bbc(self):
        now = datetime(2026, 12, 28, 16, 0, tzinfo=T.IST)
        items, _ = T.collect(TOPIC, fake, now)
        self.assertTrue(any(i["group"] == "bbc" and i["link"].endswith("x2") for i in items))
    def test_merge_dedupes_and_keeps_history(self):
        a = [{"title": "A", "source": "X", "published": "2026-12-28T10:00+05:30"}]
        b = [{"title": "A", "source": "X", "published": "2026-12-28T10:00+05:30"}, {"title": "B", "source": "Y", "published": "2026-12-28T11:00+05:30"}]
        m = T.merge(a, b)
        self.assertEqual([x["title"] for x in m], ["B", "A"])
    def test_our_news_gujarati_and_india(self):
        news = {"clusters": [{"items": [
            {"title": "ક્યુબા પર અમેરિકાનો હુમલો", "source": "Sandesh", "link": "l1", "published": "2026-12-28T04:00:00+00:00"},
            {"title": "US strike on Cuba: India reacts", "source": "The Hindu", "link": "l2", "published": "2026-12-28T05:00:00+00:00"},
            {"title": "IPL auction", "source": "X", "link": "l3", "published": "2026-12-28T05:00:00+00:00"}]}]}
        out = T.from_our_news(TOPIC, news)
        self.assertEqual(sorted(o["group"] for o in out), ["gujarati", "india"])
    def test_build_writes_file_and_expires(self):
        d = tempfile.mkdtemp(); cwd = os.getcwd(); os.chdir(d)
        try:
            os.makedirs("site"); json.dump({"topics": [TOPIC]}, open("topics.json", "w")); json.dump({"clusters": []}, open("site/news.json", "w"))
            T.build_topic(datetime(2026, 12, 28, 16, 0, tzinfo=T.IST), fake)
            out = json.load(open("site/topic.json"))
            self.assertEqual(len(out["topics"]), 1); self.assertTrue(out["topics"][0]["active"]); self.assertEqual(len(out["topics"][0]["items"]), 3)
            T.build_topic(datetime(2027, 1, 1, 9, 0, tzinfo=T.IST), fake)        # 1 Jan 09:00 = after end + 24h? end = 31 Dec 00:00, +24h = 1 Jan 00:00
            self.assertEqual(json.load(open("site/topic.json"))["topics"], [])
            T.build_topic(datetime(2026, 12, 31, 12, 0, tzinfo=T.IST), fake)     # after end, inside the extra day: not active, items kept
            o = json.load(open("site/topic.json"))["topics"][0]
            self.assertFalse(o["active"]); self.assertEqual(len(o["items"]), 3)
        finally:
            os.chdir(cwd)
if __name__ == "__main__":
    unittest.main()
