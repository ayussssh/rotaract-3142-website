# rotaract3142.org

Website of Rotaract District 3142 (Ekatra 3142).

**To change content (team, numbers, photos, links, dates), read [CONTENT-GUIDE.md](CONTENT-GUIDE.md).** You do not need to touch the code for that.

## Run it

Needs Node.js 20 or newer. There is nothing to install: no `npm install`, no dependencies.

```sh
node serve.mjs          # preview at http://localhost:3142, rebuilds and reloads on every save
node build.mjs --check  # validate content/ only
node build.mjs          # build the site into dist/
```

`npm run dev`, `npm run check`, `npm run build` and `npm run deploy` do the same.

## Publish

Pushing to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml): it builds the site, and deploys `dist/` to Firebase Hosting.
Pull requests get a 7-day preview link. If the content has errors the build fails and nothing is deployed.

One-time setup in the GitHub repository (Settings → Secrets and variables → Actions):

- secret `FIREBASE_SERVICE_ACCOUNT`: a Firebase service account key. `firebase init hosting:github` creates it for you.
- variable `FIREBASE_PROJECT_ID`: the Firebase project that serves the domain.

Manual deploy: `npm i -g firebase-tools`, `firebase login`, then `firebase deploy --only hosting --project <id>`.
[firebase.json](firebase.json) sets clean URLs (`/about`, not `/about.html`), caching and security headers.

## How it is built

A small static site generator with no dependencies. Every page is plain HTML generated at build time, so it is fast and fully readable by search engines.

```
content/            all data and media (JSON + content/media/)
src/lib/            content.mjs  loads and validates content/, with friendly errors
                    media.mjs    images: local files, Google Drive links, srcset, sizes
                    drive.mjs    downloads photos linked from Google Drive at build time (cached in .cache/drive/)
                    dates.mjs    DD/MM/YYYY dates, Rotary year (July to June)
                    seo.mjs      JSON-LD (Organization, WebSite, Breadcrumbs, FAQ, Event, Person)
                    html.mjs     escaping html`` template tag and a small Markdown subset
src/templates/      layout.mjs (head, header, footer, search, anthem player), pages.mjs, parts.mjs, icons.mjs
src/assets/         site.css, site.js, fonts (Inter, Instrument Serif; OFL)
src/public/         favicons and app icons, copied to the site root
build.mjs           writes dist/: pages, sitemap.xml, robots.txt, site.webmanifest, search-index.json
serve.mjs           dev server with clean URLs and live reload
```

Things that happen without any editing:

- The Rotary year is computed from today's date. The build warns when the team, DRR list or year theme is out of date.
- Past calendar dates and expired announcements are hidden at build time and again in the browser.
- The Clubs page, the Partners section and the Stories page appear only when they have content.
- `?v=<hash>` on CSS and JS changes with their content, so they can be cached forever.

Front-end details: cross-document View Transitions, speculation-rules prerendering, scroll-driven progress bar, IntersectionObserver reveals,
a Ctrl/⌘ K search palette over `search-index.json`. All motion is turned off under `prefers-reduced-motion`, and all content stays readable without JavaScript.

Keeping it light (the home page is about 660 KB on a laptop and 930 KB on a phone, most of it photos that load as you scroll):

- Event photos have `-400`, `-600` and `-800` copies beside them, and every `sizes` hint matches the real width of its card, so each
  screen downloads the smallest copy that still looks sharp. Phones with 3× screens are given about 2.4× sharpness, which nobody can tell apart.
- `inter-latin.woff2` is trimmed to what the site uses (weights 400 to 900, upright, Latin): 84 KB instead of 170 KB. To redo it from a
  fresh Inter download: `fonttools varLib.instancer Inter.woff2 wght=400:900 slnt=0`, then `pyftsubset` with `--flavor=woff2`.
- Photos linked from Google Drive are downloaded while building, at 400, 600, 800 and 1200 px from Google's own resizer
  (WebP, or JPEG at quality 80 when the original is a PNG without transparency), and served from the site like any other file.
  Nothing loads from Drive in the visitor's browser. Each copy's name carries a hash of its bytes, so a changed photo gets a new URL.
- The stylesheet is minified at build time; the HTML, CSS and JS are each 9 to 13 KB once Firebase compresses them.
- Animation loops sleep when nothing moves: the initiatives carousel stops its frame loop while held, off screen or in a hidden tab.

The workflow also rebuilds every night at 01:00 IST, so past dates leave the sitemap and search data without anyone pushing.
