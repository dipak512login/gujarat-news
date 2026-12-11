"""Journalist desk: share-market snapshot plus weather and air quality for Gujarat cities. Free sources, no key.
Writes site/desk.json. If a source is down, the last good numbers are kept (with their time) so the panel never goes blank."""
import json, os, shutil, datetime as dt
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
MARKETS = [("Sensex", "^BSESN", "index"), ("Nifty 50", "^NSEI", "index"), ("Bank Nifty", "^NSEBANK", "index"),
           ("USD / INR", "INR=X", "fx"), ("Brent crude", "BZ=F", "usd"), ("Gold (per oz)", "GC=F", "usd"), ("Silver (per oz)", "SI=F", "usd")]
WATCH = [("Adani Enterprises", "ADANIENT.NS"), ("Adani Ports", "ADANIPORTS.NS"), ("Reliance", "RELIANCE.NS"), ("Torrent Power", "TORNTPOWER.NS")]
CITIES = [("Ahmedabad", 23.0225, 72.5714), ("Gandhinagar", 23.2156, 72.6369), ("Surat", 21.1702, 72.8311), ("Vadodara", 22.3072, 73.1812),
          ("Rajkot", 22.3039, 70.8022), ("Bhavnagar", 21.7645, 72.1519), ("Jamnagar", 22.4707, 70.0577), ("Bhuj", 23.2420, 69.6669)]
CACHE = "desk_cache.json"
# gujarathavaman.in district slugs for the same cities (their free API: https://gujarathavaman.in/api/v1/districts.json)
GH_API = "https://gujarathavaman.in/api/v1/districts.json"
GH_SLUG = {"Ahmedabad": "ahmedabad", "Gandhinagar": "gandhinagar", "Surat": "surat", "Vadodara": "vadodara",
           "Rajkot": "rajkot", "Bhavnagar": "bhavnagar", "Jamnagar": "jamnagar", "Bhuj": "kutch"}


def get(url):
    r = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; newsroom-dashboard)"})
    return json.loads(urlopen(r, timeout=20).read().decode("utf-8"))


def quote(sym):
    d = get("https://query1.finance.yahoo.com/v8/finance/chart/" + sym.replace("^", "%5E") + "?interval=1d&range=5d")["chart"]["result"][0]
    m = d["meta"]
    price, t = m.get("regularMarketPrice"), m.get("regularMarketTime")
    ts = d.get("timestamp") or []
    closes = (d.get("indicators", {}).get("quote") or [{}])[0].get("close") or []
    pairs = [(a, c) for a, c in zip(ts, closes) if c is not None]
    prev = None
    if pairs:
        same_day = dt.datetime.fromtimestamp(pairs[-1][0], IST).date() == dt.datetime.fromtimestamp(t, IST).date()
        prev = pairs[-2][1] if same_day and len(pairs) > 1 else pairs[-1][1]
        if not same_day:
            prev = pairs[-1][1]
    if price is None or not prev:
        raise ValueError("no price")
    return {"price": round(price, 2), "prev": round(prev, 2), "chg": round(price - prev, 2), "pct": round((price - prev) / prev * 100, 2), "time": t}


def markets():
    items = [(n, s, k) for n, s, k in MARKETS] + [(n, s, "stock") for n, s in WATCH]
    def one(x):
        try:
            return {"name": x[0], "kind": x[2], **quote(x[1])}
        except Exception as e:
            print("Desk: quote failed", x[1], str(e)[:60])
            return None
    with ThreadPoolExecutor(max_workers=6) as ex:
        return [r for r in ex.map(one, items) if r]


def weather_gh():
    """Preferred source: gujarathavaman.in (Gujarat district forecast, Gujarati names, official-style alert level)."""
    j = get(GH_API)
    by = {d.get("slug"): d for d in j.get("districts", [])}
    out = []
    for name, _, _ in CITIES:
        d = by.get(GH_SLUG[name])
        if not d:
            continue
        now, today, air, alert = d.get("now") or {}, d.get("today") or {}, d.get("air") or {}, d.get("alert") or {}
        if now.get("temp_c") is None:
            continue
        out.append({"city": name, "name_gu": d.get("name_gu") or d.get("gu"), "url": d.get("url") or ("https://gujarathavaman.in/" + GH_SLUG[name] + "/"),
                    "temp": now.get("temp_c"), "code": now.get("weather_code"), "sky_gu": now.get("sky_gu"),
                    "max": today.get("max_c"), "min": today.get("min_c"), "rain": today.get("rain_chance_pct"),
                    "aqi": air.get("us_aqi"), "alert": alert.get("level"), "alert_gu": alert.get("level_gu")})
    if len(out) < 4:
        raise ValueError("too few districts")
    return out


def weather():
    try:
        return weather_gh()
    except Exception as e:
        print("Desk: gujarathavaman failed, using Open-Meteo:", str(e)[:80])
    return weather_om()


def weather_om():
    lat = ",".join(str(c[1]) for c in CITIES)
    lon = ",".join(str(c[2]) for c in CITIES)
    w = get("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
            "&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=1")
    try:
        a = get("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + lat + "&longitude=" + lon + "&current=us_aqi&timezone=Asia%2FKolkata")
    except Exception as e:
        print("Desk: AQI failed", str(e)[:60]); a = None
    w = w if isinstance(w, list) else [w]
    a = a if isinstance(a, list) else ([a] if a else [None] * len(CITIES))
    out = []
    for c, wi, ai in zip(CITIES, w, a):
        cur, day = wi.get("current", {}), wi.get("daily", {})
        out.append({"city": c[0], "temp": cur.get("temperature_2m"), "code": cur.get("weather_code"),
                    "max": (day.get("temperature_2m_max") or [None])[0], "min": (day.get("temperature_2m_min") or [None])[0],
                    "rain": (day.get("precipitation_probability_max") or [None])[0],
                    "aqi": ((ai or {}).get("current") or {}).get("us_aqi")})
    return out


def clean_nums(x):
    """JSON from Python can hold NaN, which browsers cannot read. Turn any NaN or infinity into null."""
    if isinstance(x, float) and (x != x or x in (float("inf"), float("-inf"))):
        return None
    if isinstance(x, dict):
        return {k: clean_nums(v) for k, v in x.items()}
    if isinstance(x, list):
        return [clean_nums(v) for v in x]
    return x


def build_desk():
    import fetch_news as F
    try:
        old = json.load(open(os.path.join(F.RUNCACHE, CACHE), encoding="utf-8"))
    except Exception:
        old = {}
    now = dt.datetime.now(IST)
    out = {"updated": now.isoformat(), "markets": [], "weather": []}
    try:
        out["markets"] = markets()
    except Exception as e:
        print("Desk: markets failed", str(e)[:80])
    try:
        out["weather"] = weather()
    except Exception as e:
        print("Desk: weather failed", str(e)[:80])
    if not out["markets"] and old.get("markets"):
        out["markets"], out["markets_stale"] = old["markets"], True
    if not out["weather"] and old.get("weather"):
        out["weather"], out["weather_stale"] = old["weather"], True
    if out["markets"] or out["weather"]:
        os.makedirs(F.RUNCACHE, exist_ok=True)
        json.dump(out, open(os.path.join(F.RUNCACHE, CACHE), "w", encoding="utf-8"), ensure_ascii=False)
    out = clean_nums(out)
    os.makedirs("site", exist_ok=True)
    json.dump(out, open("site/desk.json", "w", encoding="utf-8"), ensure_ascii=False)
    shutil.copy("desk.js", "site/desk.js")
    print("Desk:", len(out["markets"]), "quotes,", len(out["weather"]), "cities")
