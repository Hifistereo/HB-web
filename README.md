# henrix.lv

Static site for Henrix Band, served by GitHub Pages (Settings → Pages → Source: **GitHub Actions**; `.github/workflows/pages.yml` deploys every push to `main`) at https://henrix.lv (custom domain via `CNAME`).

- `index.html`, `assets/` — the site (no build step; interactions and motion port the original component logic 1:1).
- `en/index.html` — English version at https://henrix.lv/en/ (LV/EN switch in the header). It mirrors `index.html`: same section ids, JS hooks and form field names/values (enquiries arrive in the same format, marked `Valoda: EN`). **Make every content change in both files**; `tools/seo_check.py` fails on structural drift or untranslated Latvian text.
- `alternative/index.html`, `assets/alternative.css`, `assets/alternative.js` — **Henrix Alternative** page at https://henrix.lv/alternative/ (`/rock/` redirects there) (port of Claude Design direction 1a). English mirror: `en/alternative/index.html` at https://henrix.lv/en/alternative/ — edit both together (same ids, hooks, form names/values; UI strings set from JS switch on `<html lang>`). Linked from the "Henrix Alternative" wordmark in the main header and mobile menu (`/` → `/alternative/`, `/en/` → `/en/alternative/`). Its form uses the same FormSubmit address, marked `Programma: Henrix Alternative`.
- `kazam/index.html` ↔ `en/weddings/index.html`, `korporativajiem-pasakumiem/index.html` ↔ `en/corporate-events/index.html`, `duets/index.html` ↔ `en/duo/index.html`, `sastavi/index.html` ↔ `en/line-ups/index.html` (line-up comparison; the main page only links to it) — service landing pages. They share `assets/styles.css` and `assets/main.js` with the main page (every component in `main.js` is optional) and repeat its header, enquiry form and footer, so **change those in all ten files**. The form preselects the event type with `selected`. The promo video has `data-video="click"`: YouTube is contacted only after a click (the main page starts a muted loop when the card is on screen).
- `3d/index.html`, `en/3d/index.html` — **Henrix — Inside the Stage**, an interactive three.js concert stage (empty stage, haze, moving-head beams, LED wall) whose lights react to the band's audio (`assets/stage3d.js`, `assets/stage3d.css`). **Test phase**: `noindex`, not linked from the main page, not in `sitemap.xml` / `llms.txt` / `tools/seo_check.py`; once approved, switch robots to `index, follow`, add both pages to the sitemap, seo_check `PAGES`/`PAIRS`/`SINGLE` and `llms.txt`, and link it from the `#video` section. Audio: add `assets/audio/henrix-live.mp3` (see `assets/audio/README.txt`). three.js is vendored as `assets/vendor/three-stage.min.js` (CSP allows same-origin scripts only); rebuild with `tools/build-three.sh`.
- `3d/test/` — internal test page for the 3D stage with a tuning panel (quality tier, effect toggles, light modes, camera presets and coordinates, local audio file, reactivity/bloom sliders, GL context-loss test). `noindex, nofollow`, not linked.
- `_source/` — original Claude Design export, kept for reference. Jekyll skips `_` folders, so it is not published.
- `1ccfe30be6a008ec5381b6d6ea31564b.txt` — IndexNow key; after each deploy the workflow sends the `sitemap.xml` URLs to IndexNow (Bing). Do not delete or rename it without changing the key in `pages.yml`.

## Enquiry form
Submissions go through [FormSubmit](https://formsubmit.co) to henrixband@gmail.com (`action` on `<form id="enquiry">`; JS posts to the `/ajax/` endpoint, without JS the browser posts normally). The first submission triggers a one-time activation email — click "Activate Form" in it. `https://formsubmit.co` is allowed in the CSP `connect-src` / `form-action`.

`assets/form.js` is the form logic of all twelve pages (hooks: `data-enquiry`, `data-err`, `data-status`, `data-sent`, `data-again`). It rejects past dates and phone numbers with fewer than 7 digits, blocks double sending, gives up after 30 s and keeps the entered data when sending fails.

Each enquiry also carries `Programma`, `Lapa` (page the form was sent from), `Valoda`, `Pieteikuma nr.` (the same number on two e-mails = one enquiry sent twice) and, if the visitor came with `utm_*` tags, those tags and `Sākotnējā lapa` (first page). Nothing is stored in the browser: `form.js` adds the tags and `landing=` to the links between our pages, so they are kept until the visitor closes the page or types an address.

`privatums/index.html` ↔ `en/privacy/index.html` — privacy policy (`noindex`, not in the sitemap or `seo_check.py`). Update both when the form, its services or the way YouTube loads changes.

## Visit statistics
[Umami Cloud](https://cloud.umami.is) (EU region, free Hobby plan: data kept 6 months; no cookies, so no consent banner). The tag is in the `<head>` of the twelve content pages, the two privacy pages and `404.html`; `data-domains` keeps local copies out of the statistics. `cloud.umami.is` (script) and `gateway.umami.is` (data) are in the CSP `script-src` / `connect-src`. `assets/track.js` adds events: `enquiry_submit`, `enquiry_error`, `contact_click` (phone/email/whatsapp and place), `instagram_` / `facebook_` / `tiktok_` / `youtube_profile_click` (place), `lineup_select`, `video_play`. Never add form contents to events. UTM tags stay in the address between pages (see above), so enquiries can be filtered by campaign.

## Instagram
The contact section, mobile menu and footer of all twelve pages show the same row of four icons: Instagram, Facebook, TikTok, YouTube (`.soc`; plain links, no third-party scripts; `seo_check.py` fails if a row differs). WhatsApp is a contact, next to e-mail and phone. Next step, not built yet: a gallery on the main page made at deploy time from our own posts tagged `#henrixlive`. First run **Actions → Instagram check** (`.github/workflows/instagram-check.yml`, `tools/instagram_check.py`): it needs the Actions secret `IG_TOKEN` (Instagram Professional account, permission `instagram_business_basic`), prints only yes/no and counts, and tells whether refreshing the 60-day token keeps the same token. Never put the token in the repository.

## Publishing
Every push to `main` runs `pages.yml`: `tools/seo_check.py` (an error stops the deploy) → deploy → `tools/live_check.py` (sitemap pages, `robots.txt` and `llms.txt` online are the ones just published; internal files are not on the site) → IndexNow. If the live check fails the run turns red and IndexNow is skipped, but the new version stays online: fix it with a new commit or re-run. Actions are pinned to commit SHAs; Dependabot proposes updates once a month.

**The GitHub repository is public.** `CLAUDE.md`, `tools/` and `_source/` are kept off henrix.lv, but anyone can read them on GitHub. Never commit price calculations, client data, contracts, passwords or API keys; tokens belong in Actions secrets.

## To finish
- Update `lastmod` in `sitemap.xml` when content changes.
- After changing `assets/*.css` or `assets/*.js`, bump the `?v=` on their `<link>`/`<script>` tags (index.html, en/index.html, 404.html, the eight service pages, alternative/index.html, en/alternative/index.html, the two privacy pages) so browsers drop the cached copy.
