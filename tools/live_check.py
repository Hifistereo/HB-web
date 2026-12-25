#!/usr/bin/env python3
"""Checks the published site after a deploy (run by .github/workflows/pages.yml, before IndexNow). Exit 1 if anything is wrong.

Usage: python3 tools/live_check.py <published folder> [seconds to keep retrying, default 0]

- every sitemap.xml page, robots.txt, llms.txt and sitemap.xml answers 200 with exactly the content of the published folder
- files that must stay off the site answer 404
Retries are needed because the CDN may serve the previous version for up to 10 minutes.
"""
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SITE = "https://henrix.lv/"
PRIVATE = ("CLAUDE.md", "README.md", "tools/seo_check.py", "assets/audio/README.txt")


def fetch(path):
    req = urllib.request.Request(SITE + path, headers={"User-Agent": "henrix-live-check", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""
    except OSError as e:  # DNS, TLS, timeout
        return str(e), b""


def check(root, path):
    """a problem as text, or None"""
    status, body = fetch(path)
    if path in PRIVATE:
        return None if status == 404 else f"/{path}: should not be published (got {status}, expected 404)"
    if status != 200:
        return f"/{path}: got {status}, expected 200"
    local = root / path / "index.html" if path == "" or path.endswith("/") else root / path
    return None if body == local.read_bytes() else f"/{path}: differs from the published files"


def main():
    root, wait = Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 0
    pages = [u.replace(SITE, "", 1) for u in re.findall(r"<loc>([^<]+)</loc>", (root / "sitemap.xml").read_text(encoding="utf-8"))]
    if not pages:
        sys.exit("sitemap.xml has no pages")
    todo, end = [*pages, "robots.txt", "llms.txt", "sitemap.xml", *PRIVATE], time.monotonic() + wait
    total = len(todo)
    while True:
        with ThreadPoolExecutor(4) as pool:
            bad = {p: e for p, e in zip(todo, pool.map(lambda p: check(root, p), todo)) if e}
        if not bad:
            print(f"OK: {total} addresses checked")
            return
        if time.monotonic() >= end:
            break
        print(f"{len(bad)} not ready yet, trying again in 20 s", flush=True)
        todo = list(bad)
        time.sleep(20)
    for e in bad.values():
        print("ERROR", e)
    sys.exit(1)


if __name__ == "__main__":
    main()
