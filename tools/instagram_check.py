#!/usr/bin/env python3
"""One-off check: can our own Instagram posts be read with IG_TOKEN, and are the fields a gallery needs there?

Usage: IG_TOKEN=... python3 tools/instagram_check.py   (normally run by .github/workflows/instagram-check.yml)
The log is public: print only yes/no and counts, never the token, captions or media addresses.
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter

API = os.environ.get("IG_API", "https://graph.instagram.com")
VERSION = "v26.0"
ACCOUNT = "henrixband"
TAG = "#henrixlive"
FIELDS = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp"


class ApiError(Exception):
    pass


def get(path, token, **params):
    url = f"{API}/{path}?{urllib.parse.urlencode({**params, 'access_token': token})}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        try:
            err = json.load(e).get("error", {})
        except (ValueError, AttributeError):
            err = {}
        # Meta's free-text message can repeat request data, so only the codes are shown
        raise ApiError(f"HTTP {e.code}, type {err.get('type')}, code {err.get('code')}, subcode {err.get('error_subcode')}") from None
    except (urllib.error.URLError, TimeoutError, ValueError) as e:
        raise ApiError(f"no usable answer ({type(e).__name__})") from None


def yes(ok):
    return "yes" if ok else "NO"


def main():
    token = os.environ.get("IG_TOKEN", "").strip()
    if not token:
        print("IG_TOKEN is not set (Settings → Secrets and variables → Actions).")
        return 1
    try:
        me = get(f"{VERSION}/me", token, fields="user_id,username,account_type")
        media = get(f"{VERSION}/me/media", token, fields=FIELDS, limit=50)
    except ApiError as e:
        print(f"Posts can be read: NO — {e}")
        return 1

    posts = media.get("data", [])
    print(f"Account is @{ACCOUNT}: {yes(me.get('username') == ACCOUNT)}")
    print(f"Account type: {me.get('account_type')}")
    print(f"Posts can be read: {yes(posts)} ({len(posts)} on the first page, more pages: {yes('next' in media.get('paging', {}))})")
    kinds = Counter(f"{p.get('media_type')}/{p.get('media_product_type')}" for p in posts)
    for kind, n in kinds.most_common():
        group = [p for p in posts if f"{p.get('media_type')}/{p.get('media_product_type')}" == kind]
        video = kind.startswith("VIDEO")
        picture = sum(bool(p.get("thumbnail_url" if video else "media_url")) for p in group)
        rest = sum(all(p.get(k) for k in ("id", "permalink", "timestamp")) for p in group)
        print(f"  {kind}: {n} posts, picture in {picture}, id/link/date in {rest}")
    tagged = sum(TAG in (p.get("caption") or "").lower().split() for p in posts)
    print(f"Posts with {TAG} in the caption: {tagged}")

    try:
        new = get("refresh_access_token", token, grant_type="ig_refresh_token")
    except ApiError as e:
        print(f"Token refresh: NO — {e} (a token younger than 24 hours cannot be refreshed yet)")
        return 0 if posts else 1
    print(f"Token refresh: yes, valid for {int(new.get('expires_in', 0)) // 86400} days")
    print(f"Refresh keeps the same token: {yes(new.get('access_token') == token)}")
    try:
        get(f"{VERSION}/me", token, fields="user_id")
        print("The stored token still works after the refresh: yes")
    except ApiError as e:
        print(f"The stored token still works after the refresh: NO — {e}")
    return 0 if posts else 1


if __name__ == "__main__":
    sys.exit(main())
