# henrix.lv

Static site for Henrix Band, served by GitHub Pages (Settings → Pages → Source: **GitHub Actions**; `.github/workflows/pages.yml` deploys every push to `main`) at https://henrix.lv (custom domain via `CNAME`).

- `index.html`, `assets/` — the site (no build step; interactions and motion port the original component logic 1:1).
- `en/index.html` — English version at https://henrix.lv/en/ (LV/EN switch in the header). It mirrors `index.html`: same section ids, JS hooks and form field names/values (enquiries arrive in the same format, marked `Valoda: EN`). **Make every content change in both files**; `tools/seo_check.py` fails on structural drift or untranslated Latvian text.
- `alternative/index.html`, `assets/alternative.css`, `assets/alternative.js` — **Henrix Alternative** page at https://henrix.lv/alternative/ (`/rock/` redirects there) (port of Claude Design direction 1a). English mirror: `en/alternative/index.html` at https://henrix.lv/en/alternative/ — edit both together (same ids, hooks, form names/values; UI strings set from JS switch on `<html lang>`). Linked from the "Henrix Alternative" wordmark in the main header and mobile menu (`/` → `/alternative/`, `/en/` → `/en/alternative/`). Its form uses the same FormSubmit address, marked `Programma: Henrix Alternative`.
- `kazam/index.html` ↔ `en/weddings/index.html`, `korporativajiem-pasakumiem/index.html` ↔ `en/corporate-events/index.html`, `duets/index.html` ↔ `en/duo/index.html` — service landing pages. They share `assets/styles.css` and `assets/main.js` with the main page (every component in `main.js` is optional) and repeat its header, enquiry form and footer, so **change those in all eight files**. The form preselects the event type with `selected`. The promo video has `data-video="click"`: YouTube is contacted only after a click (the main page starts a muted loop when the card is on screen).
- `3d/index.html`, `en/3d/index.html` — **Henrix — Inside the Stage**, an interactive three.js concert stage (empty stage, haze, moving-head beams, LED wall) whose lights react to the band's audio (`assets/stage3d.js`, `assets/stage3d.css`). **Test phase**: `noindex`, not linked from the main page, not in `sitemap.xml` / `llms.txt` / `tools/seo_check.py`; once approved, switch robots to `index, follow`, add both pages to the sitemap, seo_check `PAGES`/`PAIRS`/`SINGLE` and `llms.txt`, and link it from the `#video` section. Audio: add `assets/audio/henrix-live.mp3` (see `assets/audio/README.txt`). three.js is vendored as `assets/vendor/three-stage.min.js` (CSP allows same-origin scripts only); rebuild with `tools/build-three.sh`.
- `3d/test/` — internal test page for the 3D stage with a tuning panel (quality tier, effect toggles, light modes, camera presets and coordinates, local audio file, reactivity/bloom sliders, GL context-loss test). `noindex, nofollow`, not linked.
- `_source/` — original Claude Design export, kept for reference. Jekyll skips `_` folders, so it is not published.
- `1ccfe30be6a008ec5381b6d6ea31564b.txt` — IndexNow key; after each deploy the workflow sends the `sitemap.xml` URLs to IndexNow (Bing). Do not delete or rename it without changing the key in `pages.yml`.

## Enquiry form
Submissions go through [FormSubmit](https://formsubmit.co) to henrixband@gmail.com (`action` on `<form id="enquiry">`; JS posts to the `/ajax/` endpoint, without JS the browser posts normally). The first submission triggers a one-time activation email — click "Activate Form" in it. `https://formsubmit.co` is allowed in the CSP `connect-src` / `form-action`.

Each enquiry from the main and service pages also carries `Lapa` (page path), `Valoda` and any `utm_*` tags in the page address. They are read when the form is sent; nothing is stored in the browser, so UTM tags are lost if the visitor moves to another page first.

## To finish
- **Analytics**: add the script and its origin to the CSP `script-src` / `connect-src`.
- Update `lastmod` in `sitemap.xml` when content changes.
- After changing `assets/*.css` or `assets/*.js`, bump the `?v=` on their `<link>`/`<script>` tags (index.html, en/index.html, 404.html, the six service pages, alternative/index.html, en/alternative/index.html) so browsers drop the cached copy.
