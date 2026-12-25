# henrix.lv

Static one-page site for Henrix Band (Latvian live cover band). See README.md for hosting and the enquiry form.

- Content language is Latvian (`index.html`); keep diacritics correct. `en/index.html` is the English mirror — edit both together (same ids, hooks, form names/values). Same for `alternative/index.html` ↔ `en/alternative/index.html`, `kazam/index.html` ↔ `en/weddings/index.html`, `korporativajiem-pasakumiem/index.html` ↔ `en/corporate-events/index.html`, `duets/index.html` ↔ `en/duo/index.html`, `sastavi/index.html` ↔ `en/line-ups/index.html`. `llms.txt` is English.
- Facts must match across visible copy, meta/OG tags, JSON-LD, and `llms.txt`.
- Service pages (`/kazam/`, `/korporativajiem-pasakumiem/` + EN) keep standard inclusions and services "pēc vienošanās" (ceremony music, first dance, speech sound, outdoor, English programme) apart. No invented testimonials, prices, client names or guarantees.
- Client reviews (`#atsauksmes` on the main page and `/kazam/` + EN): real quotes supplied by the band. Keep the Latvian verbatim (cuts marked […]), EN is a translation. The figure "96 % iesaka · 22 vērtējumi" is on all four pages and in `llms.txt`; update it everywhere. No Review/AggregateRating JSON-LD (Google does not allow self-hosted reviews of your own organisation).
- Sales focus: Henrix Full Experience (5 musicians, marked "Iesakām") and Henrix Alternative come first everywhere; 2–4 musicians are the smaller option. Don't list instruments for the 3- and 4-musician line-ups.
- Line-ups: the main page shows only a compact row per line-up; details live on `/sastavi/` + `/en/line-ups/`. Don't grow the main-page section back.
- Social links: always the same `.soc` row (Instagram, Facebook, TikTok, YouTube, in this order) in the contact section, mobile menu and footer. WhatsApp belongs with e-mail and phone, not in that row.
- CSP is a `<meta>` tag in `index.html`/`404.html`; new third-party origins must be added there.
- Run `python3 tools/seo_check.py` after editing `index.html`, `robots.txt`, `sitemap.xml` or `llms.txt` (CI runs it too).
- Project skills: `henrix-seo` (search), `henrix-geo` (AI search / llms.txt), `henrix-analytics` (tracking).
- Henrix Alternative positioning: core is 90s/00s alternative rock, but not limited to it — anything energetic and rocky (newer and older), programme adapted from a wide repertoire to each party's mood: from a proper rock concert to a poppier, calmer set when the event format needs it (always say both). Example artists: Blur, Muse, Green Day, Placebo, Bon Jovi, Foo Fighters, Måneskin, The White Stripes, The Offspring, Nickelback (keep strip, setlist and `llms.txt` in sync).
- Duo facts: vocals / acoustic guitar + electric guitar, 3 × 30 min, from €800 with equipment (band line-ups: 3 × 50 min, price on request). Experience is stated only as "vairāk nekā 10 gadus", never a founding year.
