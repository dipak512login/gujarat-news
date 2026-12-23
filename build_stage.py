"""Builds the TEST copy of the dashboard at <site>/test/ .
It reuses the live news data that run.py has just produced in site/, but uses the page and script files from the
'staging' branch (checked out in ./stage). Live files are never changed. Failure here never stops the live site."""
import os, shutil, subprocess, sys, glob

LIVE, STAGE, DEST = "site", "stage", os.path.join("site", "test")
BANNER = ('<div id="testbanner" style="position:sticky;top:0;z-index:99999;background:#b42318;color:#fff;text-align:center;'
          'padding:7px 10px;font:700 14px system-ui,sans-serif">TEST COPY: this is not the live dashboard. Changes here are not published yet.</div>')

def main():
    if not os.path.isdir(STAGE) or not os.path.isdir(LIVE):
        print("Test copy: skipped (no staging branch)"); return
    if os.path.isdir(DEST):
        shutil.rmtree(DEST)
    shutil.copytree(LIVE, DEST, ignore=shutil.ignore_patterns("test"))           # live data + live files as the starting point
    work = os.path.join(STAGE, "site")                                           # staging code makes its own page from its own index.html
    shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
    shutil.copy(os.path.join(STAGE, "index.html"), os.path.join(work, "index.html"))
    r = subprocess.run([sys.executable, "-c", "import run; run.patch_page()"], cwd=STAGE, capture_output=True, text=True, timeout=120)
    print((r.stdout or "")[-400:], (r.stderr or "")[-300:])
    page = os.path.join(work, "index.html")
    if not os.path.exists(page):
        print("Test copy: page not built"); return
    for f in glob.glob(os.path.join(STAGE, "*.js")) + glob.glob(os.path.join(STAGE, "*.css")) + [os.path.join(STAGE, n) for n in ("ai_config.json", "language_rules.txt")]:
        if os.path.exists(f):
            shutil.copy(f, DEST)                                                 # staging versions of every script and style
    html = open(page, encoding="utf-8").read()
    html = html.replace("<title>", "<title>TEST - ", 1)
    html = html.replace("<body>", "<body>\n" + BANNER, 1) if "<body>" in html else BANNER + html
    open(os.path.join(DEST, "index.html"), "w", encoding="utf-8").write(html)
    shutil.rmtree(work, ignore_errors=True)
    print("Test copy: built at /test/ from the staging branch")

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("Test copy: not built -", type(e).__name__, str(e)[:150])
