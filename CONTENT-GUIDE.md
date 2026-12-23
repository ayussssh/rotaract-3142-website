# Editing the website: a guide for the district team

Everything you see on the site, from numbers and team members to photos, links and event dates, lives in the `content/` folder.
You never have to touch the code. Change a file, check it, publish it.

```
content/
  site.json        name, email, social links, Pranali and form links, announcement bar, anthem
  stats.json       the big numbers (members, clubs, ...)
  team.json        core team for each Rotary year and the list of DRRs
  events.json      flagship initiatives and the event calendar
  about.json       values, pillars, thrust areas, avenues, year theme
  resources.json   the Resources page: Pranali, toolkit, brand files
  blogs.json       Stories written by Rotaractors
  faq.json         questions and answers
  quiz.json        the Rotaract quiz: questions with a hidden answer
  clubs.json       club directory (the Clubs page appears once you add a club)
  partners.json    partners and sponsors (the section appears once you add one)
  media/           photos, logos and audio used by the files above
```

## The 3-step routine

1. **Edit** the file in any text editor (VS Code is the easiest; it highlights mistakes). On GitHub you can also click a file, then the pencil icon.
2. **Check** your change: run `node build.mjs --check`. It lists every problem with the file and line, in plain words and changes nothing.
   To see the site, run `node serve.mjs` and open http://localhost:3142. It reloads by itself each time you save.
3. **Publish**: commit to `main` on GitHub. The site rebuilds and goes live in about two minutes.
   If anything is wrong, nothing is published and the old site stays up.

## Five rules that prevent almost every error

1. Text goes in "straight double quotes". Curly quotes from Word or WhatsApp (“like this”) break the file.
2. Put a comma between items and **no** comma after the last item before `}` or `]`.
3. Numbers that are counted go in **without** quotes: `"value": 2000`, not `"value": "2000"`.
4. Dates are always **DD/MM/YYYY**: `"date": "18/01/2027"`. The site shows them the same way.
5. Rotary years are written `"2026-27"`. The site works out the current Rotary year (July to June) by itself.

Inside longer texts you can use `**bold**`, `*italic*` and links like `[Pranali](https://pranali.rotaract3142.org/)`.
A blank line inside a text starts a new paragraph. In page titles, `*a word*` in asterisks shows in the pink italic accent font.

Keys that start with `_example` (like `_example_club`) are templates. The site ignores them. Copy one, paste it into the list above it and fill it in.

---

## Every July: the new Rotary year checklist

When the year changes, the build shows yellow reminders until these are done. The site still works meanwhile.

- [ ] **team.json**: add the new council at the **top** of `"councils"`. Older councils stay below as an archive.
- [ ] **team.json**: add the new DRR at the **top** of `"drrs"`.
- [ ] **about.json**: add the year theme at the **top** of `"yearThemes"` (title, logo image, optional text).
- [ ] **stats.json**: update the numbers.
- [ ] **resources.json**: update the toolkit link and its title (for example "Toolkit 2027–28").
- [ ] **events.json**: add the year's dates to `"calendar"`.
- [ ] **site.json**: check the email, social links, `joinForm` and `councilApplications` links.
- [ ] **quiz.json**: update the questions about the President of Rotary International, the club and member counts and anything else tied to the Rotary year.

## Common tasks

### Change the big numbers

`stats.json`:

```json
{"value": 3000, "suffix": "+", "label": "Members registered"}
```

Numbers of 1,000 and above show in short form (2500 becomes "2.5k+") so that four fit side by side. Add `"prefix": "₹"` for money.

### Add or change a team member

In `team.json`, inside the council for that year:

```json
{
  "name": "Full Name",
  "prefix": "Rtr.",
  "role": "Chair: Digital Communications",
  "group": "Communications",
  "photo": "media/team/full-name.webp",
  "linkedin": "https://www.linkedin.com/in/...",
  "instagram": ""
}
```

- `group` must be one of the names in `"groups"` at the top of the file. These power the filter buttons on the Team page.
- Members show in the order you list them, so put the DRR first.
- `name` on the council (for example `"Council 58"`) is optional.
- Every member with a photo also appears as a fan of photo cards on the home page and the Team page: two rows of 8 on a computer, four rows of 4 on a phone (the rows adjust to the number of people). The first member in the list sits in the middle of the top row, so keep the DRR first.
  The first member sits on top in the middle, so list the DRR first. Visitors can drag the cards around.

The heading and short text beside those photos are in `"intro"` at the top of `team.json`.
Write `{count}`, `{year}` or `{council}` in the text and the site fills in the number of members, the Rotary year and the council name,
so the text stays right every year:

```json
"intro": {
  "title": "Led by Rotaractors, *for* Rotaractors",
  "text": "The {count} Rotaractors of the {year} core team plan the flagship events and support clubs across the district."
}
```

### Photos

There are three ways to give any `image`, `photo` or `logo` field a picture:

| You have | Write | Notes |
|---|---|---|
| A Google Drive photo | `"https://drive.google.com/file/d/.../view?usp=sharing"` | **Easiest.** Nothing to upload to the code. See below. |
| A file | `"media/team/full-name.webp"` | Put the file in `content/media/...`. |
| Any image on the web | `"https://..."` | Must start with https://. Loads from that website, so it is slower and can break. |

#### Photos from Google Drive (recommended for the core team)

1. Keep the website photos in a Drive folder that belongs to the **district account**, not someone's personal Drive,
   for example `Website photos/2026-27/Core team`. Photos in a personal Drive disappear when that person deletes them
   or leaves and the next build then stops with an error.
2. Share the folder as **"Anyone with the link" → Viewer** (Share → General access). Every photo inside it is then shared too.
3. For each person, right-click their photo → Share → **Copy link** and paste it as their `"photo"`:
   ```json
   { "name": "Full Name", "prefix": "Rtr.", "role": "District Secretary", "group": "Leadership",
     "photo": "https://drive.google.com/file/d/1AbC...xyz/view?usp=sharing" }
   ```
   It must be the link of **one photo**, not of the folder.

What happens next: while the site is built, the photo is downloaded from Drive in four sizes (400, 600, 800 and 1200
pixels wide) and the website serves those copies. Visitors never load anything from Drive, so the site stays fast and
nobody needs to resize or compress anything. JPG, PNG and iPhone HEIC photos all work; any size is fine.

- **Changed a photo in Drive?** Using "Manage versions" keeps the same link: the site picks it up in the nightly rebuild
  (01:00) or straight away if you run the workflow on GitHub (Actions → Build and deploy → Run workflow). A new photo
  with a new link: paste the new link.
- **"links to a Google Drive file the website cannot open"**: the photo is not shared as "Anyone with the link" or the
  link is of a folder or a document. Nothing is published until it is fixed, so the live site is never left with a broken photo.
- On your own computer the downloaded copies are kept in `.cache/drive/` and refreshed once a day. Delete that folder to
  download everything again.

#### Photo tips

- Team photos look best as portraits (4:5, for example 1080 × 1350), face in the upper middle, all with a similar
  background and light.
- For a logo with a see-through background, use PNG. For everything else, JPG.

For files in `content/media/`:
- Use WebP or JPG, under **400 KB**. [squoosh.app](https://squoosh.app) compresses for free. The build warns above 600 KB.
- Team photos look best as portraits (4:5, for example 600 × 750).
- Name files in lowercase with dashes: `full-name.webp`.
- Optional but worth it for event photos: save smaller copies next to the original as `name-400.webp`, `name-600.webp` and `name-800.webp` (the same photo, that many pixels wide). Each screen then downloads the smallest copy that still looks sharp; a card on a phone needs the 400 or 600 one, not the full photo.
- Always fill in `imageAlt` when a field has one: a few words describing the photo. Google and screen readers use it.

### Photo albums and Drive links

Each initiative in `events.json` has an `"albumUrl"`. Paste a Google Drive **folder** link (or Google Photos album) there and a
"View photo album" button appears on that initiative's page. Drive folder links are fine here, because it is a link, not an image.

Each initiative also has a `"highlightsUrl"`: paste the share link of its Instagram story highlight there and a "Watch highlights"
button appears on its page. You can delete the tracking bit at the end of a shared link (everything after `story_media_id=…`).
Leave it empty and the page links to the district's Instagram profile instead.

An initiative with its own WhatsApp group (Drop of Hope has one for blood requests and donors) can add `"whatsappUrl"` (the
group's invite link; delete anything after `?`) and `"whatsappNote"` (one sentence on who the group is for). The page then leads
with a "Join the WhatsApp group" button, shows the note under the buttons and lists the group under "At a glance". If the
invite link is reset in WhatsApp, the old one stops working, so update it here too.

An initiative with its own website (Elevate has a Google Site) can add `"websiteUrl"`: its page then leads with a
"Visit <title>" button and lists "Website" under "At a glance".

### Add an event date

`events.json` → `"calendar"` (copy `_example_calendar_entry`):

```json
{
  "title": "R.I.S.E 2027",
  "date": "18/01/2027",
  "endDate": "19/01/2027",
  "time": "8:00 AM onwards",
  "venue": "Venue name, City",
  "summary": "One or two lines about this edition.",
  "initiative": "rise",
  "registerUrl": "https://forms.gle/...",
  "image": ""
}
```

- `endDate`, `time`, `venue`, `registerUrl` and `image` are optional.
- `initiative` is the `slug` of a flagship. The date then also shows on that initiative's page.
- Past dates disappear on their own, so there is nothing to delete afterwards.
- Every date gets an "Add to Google Calendar" link and is marked up so Google can list it as an event.

### Add a flagship initiative

`events.json` → `"flagships"`. The `slug` becomes the web address (`"slug": "red"` → rotaract3142.org/events/red), so keep it short, lowercase, with dashes and never change it once published.

- `category` makes the filter buttons on the Initiatives page.
- `summary` is the line under the name on every card and in the home page slideshow. Keep it to one short sentence of
  under about 55 characters (6 to 9 words), so it is never cut off on phones; the check warns above 60. The longer
  story goes in `description`. Leave off the full stop: it reads as a caption ("Teaching and mentoring children in
  need") and the site removes a final full stop anyway so every card matches.
- `fullForm` (optional) is what an acronym stands for, such as "Rotaract Initiative for Sports Excellence" for R.I.S.E.
  It shows on the initiative's own page and in search. Leave it empty when the name is not an acronym.
- `description` is a list of paragraphs.
- `facts` are optional big numbers for the "At a glance" box: `[{"label": "Participants", "value": "1,200+"}]`.
- `"showInHero": false` keeps it out of the home page slideshow. Initiatives without a photo never appear there and get a colourful cover instead.

### Show an announcement bar

`site.json` → `"announcement"`:

```json
{"show": true, "text": "Council applications for 2027–28 are open", "linkText": "Apply now", "url": "https://forms.gle/...", "until": "31/03/2027"}
```

It disappears by itself after the `until` date.

### Add a story

`blogs.json` → `"posts"`: `title`, `excerpt` (one or two lines), `author`, `date` (optional), `source` (for example "LinkedIn" or "Medium"), `url` and `image`.

### Add clubs or partners

Copy `_example_club` in `clubs.json` (or `_example_partner` in `partners.json`) into the list. The Clubs page, with its menu link, appears as soon as there is one club; it has a search box and zone filters. As soon as there is one partner, the home page shows a scrolling strip of logos and the site gets a Partners page (/partners), linked from the footer and the Contact page. A partner without a logo shows its name instead. Logos: save them in `content/media/partners/` as `.webp`, about 160px tall, with the empty edges cropped off; they are shown in grey and turn to colour on hover. For a white logo add `"dark": true` so it sits on a dark tile.

### Change links on the Resources page

`resources.json` → `"groups"` → `"items"`. Each item has `title`, `text`, `url`, an `icon` and optionally `"featured": true` (shown on the home page) or `"download": true` (for files in `media/`).

### Quiz questions

`quiz.json` → `"items"`. Each question has a `q`, a short answer `a`, an optional `fact` (one sentence shown under the
answer, to teach something more) and an optional `topic`. Copy `_example_question` into the list and fill it in.

```json
{ "q": "What is the full form of DRR?", "a": "District Rotaract Representative",
  "fact": "The Rotaractor who leads the district's Rotaract clubs for one Rotary year." }
```

- On the card the answer is blurred until the visitor taps it. Keep `a` short (a name, a date, a few words) and the `fact`
  to one sentence, so the card stays compact.
- A `fact` must not give away the answer to another question (for example, the World Rotaract Day fact does not
  mention the year, because another question asks for it).
- The quiz page shows the questions in a new random order on every visit, numbered as they appear. (If a browser
  has JavaScript switched off, it shows them in the order you list them.)
- When two or more topics are used, the quiz page shows a filter button for each topic. Keep the spelling of a topic
  exactly the same every time or it becomes a second button.
- The home page shows one question as the question of the day, a different one each day (the site rebuilds every night).
- The quiz page, its footer link and the home page question appear only while the list has at least one question.
- Answers and facts can use `**bold**`, `*italic*` and links. Questions are plain text.
- For an answer that is a list, put `\n` between the items: each starts on a new line.
  `"a": "Zone 1: Navi Mumbai\nZone 2: Thane"` shows as two lines.

### Pillars and thrust areas

`about.json` → `"pillars"` and `"thrustAreas"`: each has a `title`, an `icon` and a `text`. On the home page they are the pages of a book
that visitors turn by clicking (on phones, a row of cards to swipe), so keep each `text` under about 30 words (the check warns if
one is too long to fit on its page). Add, remove or reorder entries freely: the page numbers, the "Next: …" line and the count
follow by themselves. On the About page the pillars are cards and the thrust areas are the slices of a pie: pointing at a
slice (tapping it on phones) slides it out and shows its `text` beside the pie. Each thrust area needs an `icon`, which also
appears on its slice. The pie works for any number of areas, but slice names stay readable up to about eight; on phones the
slices show only their icons.

`about.json` → `"avenues"`: each has a `title`, a `text` (one sentence), an `icon` and an `image`. On a computer each avenue
is a card showing its picture with the name over it; pointing at it turns the card like a cube to show the text. On tablets the picture
is a banner above the text and on phones a small thumbnail beside it. The pictures that come with the site are drawings
in `media/avenues/` (tall, 600 × 880); to use a photo instead, put its path or a Google Drive link in `image`, the same as
for team photos. Pick tall photos with the subject in the upper half, since tablets crop to the top part.

### Icons

Fields called `icon` take one of these names:

arrow, arrow-up-right, search, mail, phone, instagram, linkedin, x, facebook, youtube, calendar, pin, clock, folder, file, form, download, login, bulb, eye, eye-off, help, users, sparkle, briefcase, network, globe, trophy, flag, leaf, trending, heart, book, megaphone, link, copy, check, music, image, box, idcard, compass, star, handshake, quote

A misspelt name is reported by the check and a default icon is used meanwhile.

### Site-wide details

`site.json` holds the email, phone, social accounts, the Pranali link, the join form, the anthem file and its Spotify link (`anthem.spotifyUrl`, shown on the About page, in the footer and on Resources), the words in the pink scrolling band (`"marquee"`), SEO keywords, the share image (`seo.defaultImage`, 1200 × 630) and the Google Analytics id (`analytics.ga4MeasurementId`, for example `"G-XXXXXXX"`).

---

## When the check reports a problem

The message names the file, the line and what to do. The most common ones:

- **"is not valid JSON"** on line N: look at the end of the line **above** N for a missing comma or for a comma before `}`.
- **"does not exist"**: the photo path has a typo or the file is not in `content/media/`. Paths are case-sensitive on the server.
- **"is a Google Drive folder link"**: an image field needs a link to one photo, not a folder.
- **"links to a Google Drive file the website cannot open"**: share the photo (or its folder) as "Anyone with the link" and check the link is of a photo.
- **"could not be downloaded from Google Drive"**: no internet or Drive was busy. Build again in a few minutes.
- **Yellow warnings** (the newest council is from last year, a photo is too large, a photo has no description) do not block publishing, but fix them when you can.
