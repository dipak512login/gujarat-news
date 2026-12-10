"""Angles tab: keep features, ground reports, explainers and other non-news. Drop news-of-the-day."""
import re

FEATURE = re.compile(
    r"ground report|on the ground|explained|explainer|explains|what (?:is|are|we know|it means)|\bwhy\b|\bhow\b|"
    r"\binside\b|story of|stories|\blives?\b|living|journey|\bmeet\b|profile|interview|a look at|behind the|"
    r"in pictures|photo essay|long read|special report|investigation|diary|diaries|voices|struggle|livelihood|"
    r"tradition|heritage|craft|artisan|weaver|\bfolk\b|culture|recipe|\bfood\b|cuisine|travel|offbeat|village|"
    r"villagers|inspir|success story|dream|first woman|decoded|real story|startup|entrepreneur|founder|"
    r"કહાણી|વાર્તા|સફર|ગ્રાઉન્ડ|સમજો|કેમ|કેવી રીતે|શા માટે|વિશેષ|પ્રેરણા|પરંપરા|વારસો|જીવન|કળા|હસ્તકળા|ખાણીપીણી|ઇન્ટરવ્યૂ|ઇન્ટરવ્યુ|મુલાકાત",
    re.I)
STRONG = re.compile(
    r"ground report|on the ground|explained|explainer|story of|interview|profile|\binside\b|long read|"
    r"in pictures|photo essay|special report|કહાણી|ગ્રાઉન્ડ રિપોર્ટ|સમજો|ઇન્ટરવ્યૂ", re.I)
HARD = re.compile(
    r"\b(?:arrest\w*|murder\w*|killed|dies|died|dead|death toll|accident|fir|bail|verdict|sentenced|convicted|"
    r"police|raid|booked|results?|announces?|launch\w*|inaugurat\w*|to visit|poll|bypoll|election|rally|slams|"
    r"hits out|attacks?|sensex|nifty|live|breaking|injured|crash|fire|blast|remand|chargesheet|ultimatum|ipl|"
    r"cricket|match|toll)\b|ધરપકડ|હત્યા|મોત|અકસ્માત|ચુકાદો|જામીન|પોલીસ|પરિણામ|જાહેરાત|ઉદ્ઘાટન|ચૂંટણી|રેલી|બ્રેકિંગ|લાઇવ|આગ",
    re.I)


def install(F):
    orig = F.angle_check

    def feature_angle_check(title, summary, lang, feed):
        base = orig(title, summary, lang, feed)
        if base is None:
            return None
        if HARD.search(title) and not STRONG.search(title):
            return None
        text = title + " " + (summary or "")[:200]
        if feed.get("angle_filter") and not FEATURE.search(text):
            return None
        types = [t for t in base if t != "Impact"]
        if re.search(r"ground report|on the ground|ગ્રાઉન્ડ", title, re.I):
            types.insert(0, "Ground report")
        return (types or ["Feature"])[:3]

    F.angle_check = feature_angle_check
    F.ANGLE_LOGIC_VERSION = 6
    F.ANGLE_CAP_DEFAULT = 4
