"""Small tests for the pure helpers touched in quick-fix round 1. Run:  python3 -m unittest discover -s tests -v"""
import sys, os, types, unittest
from datetime import date, datetime, timezone, timedelta
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import fetch_news as F
sys.modules["__main__"] = sys.modules.get("fetch_news")
import events_live as E

class Entities(unittest.TestCase):
    def test_double_escaped(self):
        self.assertEqual(F.clean("Don&amp;#x27;t miss&amp;nbsp;this"), "Don't miss this")
        self.assertEqual(F.clean("Tom &amp;amp; Jerry"), "Tom & Jerry")
        self.assertEqual(F.clean("a&nbsp;b &#39;c&#39;"), "a b 'c'")
    def test_plain_untouched(self):
        self.assertEqual(F.clean("Rain in Surat: 3 dead"), "Rain in Surat: 3 dead")
        self.assertEqual(F.clean("<b>Hi</b> there"), "Hi there")
        self.assertEqual(F.clean("ગુજરાતમાં ઠંડી"), "ગુજરાતમાં ઠંડી")

class Dates(unittest.TestCase):
    pub = date(2026, 12, 18)
    def test_english(self):
        self.assertEqual(E.find_date("PM to visit Kutch on 22 Dec", self.pub)[0], date(2026, 12, 22))
        self.assertEqual(E.find_date("CM to attend event Dec 24", self.pub)[0], date(2026, 12, 24))
    def test_gujarati_month_and_digits(self):
        self.assertEqual(E.find_date("વડાપ્રધાન 22 ડિસેમ્બરે ગુજરાત આવશે", self.pub)[0], date(2026, 12, 22))
        self.assertEqual(E.find_date("શાહ ૨૪ ડિસેમ્બરે કાર્યક્રમમાં હાજરી આપશે", self.pub)[0], date(2026, 12, 24))
    def test_numeric(self):
        self.assertEqual(E.find_date("Shah to inaugurate on 25/12", self.pub)[0], date(2026, 12, 25))
        self.assertEqual(E.find_date("Version 3.5 released", self.pub), (None, None))
    def test_next_year_roll(self):
        self.assertEqual(E.find_date("PM to visit on 5 Jan", self.pub)[0], date(2027, 1, 5))
    def test_no_date(self):
        self.assertEqual(E.find_date("PM to visit Gujarat soon", self.pub), (None, None))

class Dupes(unittest.TestCase):
    def ev(self, title, s, e=None, **k):
        d = {"title": title, "start": s, "end": e or s, "tbc": False}; d.update(k); return d
    def test_curated_and_live_merge(self):
        out = E.merge_duplicates([
            self.ev("PM Modi to inaugurate Statue of Unity tourism project in Ekta Nagar", "2026-12-22", auto=True),
            self.ev("PM Modi inaugurates Statue of Unity tourism project Ekta Nagar", "2026-12-22", note="plan")])
        self.assertEqual(len(out), 1)
        self.assertFalse(out[0].get("auto"))      # the curated one is kept
    def test_undated_live_item_merges_with_dated(self):
        out = E.merge_duplicates([
            self.ev("Amit Shah to visit Gandhinagar for cooperative summit", "2026-12-19", tbc=True, auto=True),
            self.ev("Amit Shah to visit Gandhinagar cooperative summit", "2026-12-23", auto=True)])
        self.assertEqual(len(out), 1)
    def test_different_events_stay(self):
        out = E.merge_duplicates([
            self.ev("Rann Utsav 2026-27 Tent City Dhordo", "2026-11-01", "2027-03-07"),
            self.ev("Vibrant Gujarat regional conference Rajkot", "2026-12-22")])
        self.assertEqual(len(out), 2)
    def test_same_title_far_apart_dates_stay(self):
        out = E.merge_duplicates([self.ev("Kite festival preparations meeting Ahmedabad", "2026-12-20"),
                                  self.ev("Kite festival preparations meeting Ahmedabad", "2027-01-20")])
        self.assertEqual(len(out), 2)

if __name__ == "__main__":
    unittest.main()

import discover as D

def cluster(title, n=2):
    return {"title": title, "items": [{"title": title, "link": "https://x.test/1", "source": "S"}] * n, "latest": datetime.now(timezone.utc).isoformat(),
            "section": "national", "lang": "en", "cities": [], "priority": []}

class DiscoverKind(unittest.TestCase):
    now = datetime.now(timezone.utc)
    def kind(self, t):
        return D.score_cluster(cluster(t), [], self.now)[2]
    def test_world_politics_not_human(self):
        self.assertNotEqual(self.kind("Trump wins big as record crowd cheers"), "human")
    def test_cricket_not_human(self):
        self.assertNotEqual(self.kind("India wins by 5 wickets, Kohli sets new record"), "human")
    def test_real_human_story_kept(self):
        self.assertEqual(self.kind("Surat farmer's daughter tops state exam, inspires village"), "human")
    def test_gujarati_human_kept(self):
        self.assertEqual(self.kind("ગામની દીકરીએ પ્રથમ વખત રાજ્યમાં ટોપ કર્યું"), "human")

class AuditHelpers(unittest.TestCase):
    def test_meta_unescapes(self):
        html_ = '<meta property="og:title" content="Don&#x27;t miss &amp;amp; more">'
        self.assertEqual(D.meta(html_, "og:title"), "Don't miss & more")
    def test_feed_articles_prefers_article_link(self):
        feed = b'''<rss xmlns:atom="http://www.w3.org/2005/Atom"><channel><item><title>A &amp;amp; B</title>
          <link>https://site.test/a</link><atom:link rel="self" href="https://site.test/feed/self"/></item></channel></rss>'''
        orig = D.fetch
        D.fetch = lambda url, limit=0: (feed, {})
        try:
            arts = D.feed_articles("https://site.test/feed", 5)
        finally:
            D.fetch = orig
        self.assertEqual(arts, [("A & B", "https://site.test/a")])
