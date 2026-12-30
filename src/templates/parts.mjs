import {html, raw, md, mdInline, safeUrl, linkAttrs, isExternal} from "../lib/html.mjs";
import {img} from "../lib/media.mjs";
import {dayMonth, dmy} from "../lib/dates.mjs";
import {icon, socialIcon} from "./icons.mjs";

const fmt = new Intl.NumberFormat("en-IN");
// 2000 → "2k", 12500 → "12.5k": short enough that four big numbers fit side by side
export const compact = n => n >= 1000 ? `${fmt.format(Math.round(n / 100) / 10)}k` : fmt.format(n);

// Headings in content can mark an accent word with *asterisks*: "Initiatives that *define* us"
export const accent = text => raw(String(text).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]))
    .replace(/\*([^*]+)\*/g, "<em>$1</em>"));

export function announcementPill(site) {
    const a = site.announcement;
    if (!a) return "";
    const inner = html`<span class="pill__dot" aria-hidden="true"></span><span>${a.text}</span>${a.url ? html`<span class="pill__link">${a.linkText || "Learn more"} ${icon("arrow", {size: 14})}</span>` : ""}`;
    return a.url
        ? html`<a class="pill" href="${safeUrl(a.url)}"${linkAttrs(a.url)} data-announcement data-until="${a.untilIso}">${inner}</a>`
        : html`<p class="pill" data-announcement data-until="${a.untilIso}">${inner}</p>`;
}

export function crumbs(items) {
    return html`<nav class="crumbs" aria-label="Breadcrumb"><ol>
      <li><a href="/">Home</a></li>
      ${items.map((item, i) => i === items.length - 1
        ? html`<li aria-current="page">${item.name}</li>`
        : html`<li><a href="${item.url}">${item.name}</a></li>`)}
    </ol></nav>`;
}

export function pageHero(ctx, {crumbs: trail = [], eyebrow, title, lead, actions = "", aside = "", below = "", region = []}) {
    return html`<section class="phero">
  <div class="phero__glow" aria-hidden="true"></div>
  <div class="phero__grid" aria-hidden="true"></div>
  <div class="container phero__inner${aside ? " phero__inner--split" : ""}">
    <div class="phero__copy">
      ${crumbs(trail)}
      ${announcementPill(ctx.data.site)}
      ${eyebrow ? html`<p class="eyebrow eyebrow--dark">${eyebrow}</p>` : ""}
      <h1 class="phero__title" data-split>${accent(title)}</h1>
      ${lead ? html`<p class="phero__lead">${lead}</p>` : ""}
      ${region.length ? html`<p class="hero__region phero__region">${icon("pin", {size: 16})}<span>${region.join(" · ")}</span></p>` : ""}
      ${actions ? html`<div class="phero__actions">${actions}</div>` : ""}
    </div>
    ${aside}
  </div>
  ${below ? html`<div class="phero__below">${below}</div>` : ""}
</section>`;
}

export function sectionHead({eyebrow, title, lead, action = "", dark = false, id}) {
    return html`<div class="shead" data-reveal>
  <div class="shead__text">
    ${eyebrow ? html`<p class="eyebrow${dark ? " eyebrow--dark" : ""}">${eyebrow}</p>` : ""}
    <h2 class="h2"${id ? raw(` id="${id}"`) : ""}>${accent(title)}</h2>
    ${lead ? html`<p class="shead__lead">${lead}</p>` : ""}
  </div>
  ${action ? html`<div class="shead__action">${action}</div>` : ""}
</div>`;
}

export const arrowLink = (url, label, {dark = false} = {}) =>
    html`<a class="alink${dark ? " alink--dark" : ""}" href="${safeUrl(url)}"${linkAttrs(url)}><span>${label}</span>${icon(isExternal(url) ? "arrow-up-right" : "arrow", {size: 16})}</a>`;

export function stats(items, {dark = false} = {}) {
    if (!items.length) return "";
    return html`<div class="stats${dark ? " stats--dark" : ""}">
  ${items.map((s, i) => html`<div class="stat" data-reveal style="--i:${i}">
    <span class="stat__num" data-count="${s.value}" data-prefix="${s.prefix}" data-suffix="${s.suffix}">${s.prefix}${compact(s.value)}${s.suffix}</span>
    <span class="stat__label">${s.label}</span>
  </div>`)}
</div>`;
}

export function marquee(words) {
    const run = html`${words.map(w => html`<span class="marquee__word">${w}</span><span class="marquee__star" aria-hidden="true">${icon("sparkle", {size: 22})}</span>`)}`;
    return html`<div class="marquee" aria-hidden="true"><div class="marquee__track"><div class="marquee__run">${run}${run}</div><div class="marquee__run">${run}${run}</div></div></div>`;
}

// A cover for initiatives that have no photo yet: their name set large on a gradient
const artCover = (event, i) => html`<div class="ecard__art" style="--hue:${(i * 47) % 360}" aria-hidden="true"><span>${event.title}</span></div>`;

export function eventCard(event, i, {sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 85vw", transitionName = true, reveal = true} = {}) {
    return html`<a class="ecard" href="${event.url}" data-category="${event.category}"${reveal ? raw(` data-reveal style="--i:${i % 4}"`) : ""}>
  <div class="ecard__media">
    ${event.image ? img(event.image, {alt: event.imageAlt, sizes, style: transitionName ? `view-transition-name: ev-${event.slug}` : ""}) : artCover(event, i)}
  </div>
  <span class="ecard__shade" aria-hidden="true"></span>
  <span class="chip chip--glass ecard__chip">${event.category}</span>
  <span class="ecard__body">
    <span class="ecard__title">${event.title}</span>
    ${event.summary ? html`<span class="ecard__sub">${event.summary}</span>` : ""}
  </span>
  <span class="ecard__go" aria-hidden="true">${icon("arrow-up-right", {size: 20})}</span>
</a>`;
}

/**
 * A carousel that keeps moving in a loop (site.js clones the cards to close the loop).
 * It eases to a stop on hover, focus or touch and can be dragged, flung, stepped or paused.
 * Without JavaScript it is a plain sideways-scrolling row.
 */
export function eventRail(events, {label = "Initiatives", exclude} = {}) {
    const list = events.filter(e => e.slug !== exclude);
    return html`<div class="rail" data-rail>
  <button class="rail__toggle" type="button" data-rail-toggle>Pause the moving carousel</button>
  <span class="rail__state" aria-hidden="true">${icon("pause", {size: 12})} Paused</span>
  <div class="rail__viewport" data-rail-viewport role="region" aria-label="${label}">
    <div class="rail__strip" data-rail-strip>
      ${list.map((event, i) => eventCard(event, i, {sizes: "(min-width: 1385px) 360px, (min-width: 962px) 26vw, (min-resolution: 2.5dppx) 200px, 250px"}))}
    </div>
  </div>
</div>`;
}

const gcalStamp = date => `${date.y}${String(date.m).padStart(2, "0")}${String(date.d).padStart(2, "0")}`;
function googleCalendarUrl(site, entry) {
    const end = entry.end ?? entry.start;
    const after = new Date(Date.UTC(end.y, end.m - 1, end.d + 1));
    const endStamp = `${after.getUTCFullYear()}${String(after.getUTCMonth() + 1).padStart(2, "0")}${String(after.getUTCDate()).padStart(2, "0")}`;
    const params = new URLSearchParams({
        action: "TEMPLATE", text: entry.title, dates: `${gcalStamp(entry.start)}/${endStamp}`,
        details: [entry.summary, entry.time, `${site.url}/events`].filter(Boolean).join("\n"),
        location: entry.venue || "",
    });
    return `https://calendar.google.com/calendar/render?${params}`;
}

export function calendarList(ctx, entries) {
    const {site} = ctx.data;
    return html`<div class="cal-list">
  ${entries.map((entry, i) => {
        const {day, month} = dayMonth(entry.start);
        return html`<article class="cal" data-reveal style="--i:${i % 4}" data-date="${entry.startIso}" data-end="${entry.endIso || entry.startIso}">
    <div class="cal__date" aria-hidden="true"><span class="cal__day">${day}</span><span class="cal__mon">${month} ${entry.start.y}</span></div>
    <div class="cal__body">
      <h3 class="cal__title">${entry.title}</h3>
      <p class="cal__meta">
        <span>${icon("calendar", {size: 15})}${dmy(entry.start)}${entry.end ? html` – ${dmy(entry.end)}` : ""}</span>
        ${entry.time ? html`<span>${icon("clock", {size: 15})}${entry.time}</span>` : ""}
        ${entry.venue ? html`<span>${icon("pin", {size: 15})}${entry.venue}</span>` : ""}
      </p>
      ${entry.summary ? html`<p class="cal__summary">${entry.summary}</p>` : ""}
      <div class="cal__actions">
        ${entry.registerUrl ? html`<a class="btn btn--primary btn--sm" href="${safeUrl(entry.registerUrl)}"${linkAttrs(entry.registerUrl)}>Register ${icon("arrow-up-right", {size: 14})}</a>` : ""}
        <a class="btn btn--ghost btn--sm" href="${googleCalendarUrl(site, entry)}" target="_blank" rel="noopener">${icon("calendar", {size: 14})} Add to Google Calendar</a>
        ${entry.initiative ? arrowLink(entry.initiative.url, `About ${entry.initiative.title}`) : ""}
      </div>
    </div>
  </article>`;
    })}
</div>`;
}

const initials = name => name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();

// The team story from team.json with {count}, {year} and {council} filled in
export const teamStory = (team, council) => md(team.intro.text
    .replace(/\{count\}/g, council.members.length)
    .replace(/\{year\}/g, council.yearLabel)
    .replace(/\{council\}/g, council.name || "the council"));

// Most portraits in one row of the fan: wide screens, tablets (≤ 900px), phones (≤ 640px)
const FAN_ROW = {l: 8, m: 6, s: 4};

/**
 * Portraits as prints on a desk: they fan out as the section scrolls in and any of them can be dragged on top.
 * Everyone with a photo is shown, in as many rows as the screen needs (rows split as evenly as possible).
 * People are placed in list order: left to right along a row, then on to the next row.
 * Each print lies on the one to its left, covering only that one's right edge, so every name (which starts at the left) stays readable.
 * decorative: the same people are listed right below (Team page), so screen readers skip the photos.
 */
export function teamFan(members, {decorative = false, label = "The core team"} = {}) {
    const people = members.filter(m => m.photo);
    if (people.length < 2) return "";
    // A short list (up to 9) stays one row on wide screens
    const layouts = Object.entries(FAN_ROW).map(([size, most]) => {
        const max = size === "l" && people.length <= 9 ? 9 : most;
        const rows = Math.ceil(people.length / max), base = Math.floor(people.length / rows), extra = people.length % rows;
        const spots = [];
        for (let row = 0, start = 0; row < rows; row++) {
            const count = base + (row < extra ? 1 : 0);
            Array.from({length: count}, (_, j) => j - (count - 1) / 2)
                .forEach((t, k) => { spots[start + k] = {t, row, z: 100 - row * 20 + Math.round(t * 2)}; });
            start += count;
        }
        return {size, rows, per: base + (extra ? 1 : 0), spots};
    });
    const cards = people.map((m, k) => {
        const jitter = (((k * 37) % 7) - 3) * 0.7;
        const place = layouts.map(({size, spots}) => `--t${size}:${spots[k].t};--r${size}:${spots[k].row};--z${size}:${spots[k].z}`).join(";");
        return html`<figure class="fan__card" style="${place};--jit:${jitter.toFixed(1)}deg">
      <div class="fan__photo">${img(m.photo, {alt: decorative ? "" : `${m.prefix} ${m.name}`.trim(), sizes: "(max-width: 640px) 26vw, (max-width: 900px) 18vw, (min-width: 1700px) 220px, 13vw"})}</div>
      <figcaption><strong>${m.name}</strong><span>${m.role}</span></figcaption>
    </figure>`;
    });
    const grid = layouts.map(({size, rows, per}) => `--per-${size}:${per};--rows-${size}:${rows}`).join(";");
    return html`<div class="fan" data-fan style="${grid}">
  <div class="fan__deck"${decorative ? raw(` aria-hidden="true"`) : html` role="group" aria-label="${label}"`}>
    ${cards}
  </div>
  <div class="fan__foot">
    <p class="fan__hint">${icon("move", {size: 15})} <span class="fan__hint-mouse">Drag the photos around</span><span class="fan__hint-touch">Tap or drag the photos</span></p>
    <button class="fan__reset" type="button" hidden>Tidy up</button>
  </div>
</div>`;
}

export function teamCard(member, i, {featured = false} = {}) {
    const links = [
        member.linkedin && {url: member.linkedin, kind: "LinkedIn"},
        member.instagram && {url: member.instagram, kind: "Instagram"},
    ].filter(Boolean);
    // Email sits right after the name as a small icon
    const mail = member.email ? html` <a class="tcard__mail" href="${safeUrl(`mailto:${member.email}`)}" aria-label="Email ${member.name}" title="${member.email}">${icon("mail", {size: 15})}</a>` : "";
    return html`<article class="tcard${featured ? " tcard--featured" : ""}" data-group="${member.group}" data-reveal style="--i:${i % 4}">
  <div class="tcard__photo">
    ${member.photo ? img(member.photo, {alt: `${member.prefix} ${member.name}`.trim(), sizes: featured ? "(min-width: 1024px) 30vw, 90vw" : "(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"}) : html`<span class="tcard__initials" aria-hidden="true">${initials(member.name)}</span>`}
  </div>
  <div class="tcard__body">
    <h3 class="tcard__name">${member.prefix ? html`<span class="tcard__prefix">${member.prefix}</span> ` : ""}${member.name}${mail}</h3>
    <p class="tcard__role">${member.role}</p>
    ${links.length ? html`<div class="tcard__links">${links.map(l => html`<a href="${safeUrl(l.url)}"${linkAttrs(l.url)} aria-label="${member.name} on ${l.kind}">${icon(socialIcon(l.kind), {size: 16})}</a>`)}</div>` : ""}
  </div>
</article>`;
}

export function faqList(items, {name = "faq"} = {}) {
    return html`<div class="faq">
  ${items.map((item, i) => html`<details class="faq__item" name="${name}" data-reveal style="--i:${i % 4}">
    <summary><span>${item.q}</span><span class="faq__icon" aria-hidden="true"></span></summary>
    <div class="faq__a">${md(item.a)}</div>
  </details>`)}
</div>`;
}

// A quiz question whose answer sits blurred in the card until it is tapped, then clears in place.
// It is a plain <details>: the blurred copy is part of the <summary> (so tapping it opens the card) and the real
// answer below takes exactly the same space, so nothing moves. No JavaScript, next to nothing to load.
export function quizCard(item, i, {id = `q-${i + 1}`, reveal = true, label = ""} = {}) {
    const answer = linked => {
        // A line break in the text ("\n" in quiz.json) starts a new item, for answers that are lists. Each item is its own
        // line with a little space above it, so an item that wraps onto two lines still reads as one item.
        const inline = text => {
            const lines = String(text).split(/\n+/).map(line => line.trim()).filter(Boolean);
            let out = lines.length > 1 ? lines.map(line => `<span class="qcard__line">${mdInline(line)}</span>`).join("") : String(mdInline(text));
            return raw(linked ? out : out.replace(/<a [^>]*>(.*?)<\/a>/g, "<span>$1</span>"));
        };
        return html`<span class="qcard__body"${linked ? "" : raw(' aria-hidden="true"')}><span class="qcard__ans">${inline(item.a)}</span>${item.fact ? html`<span class="qcard__fact">${inline(item.fact)}</span>` : ""}</span>`;
    };
    return html`<details class="qcard spot" id="${id}" data-topic="${item.topic}"${reveal ? raw(` data-reveal style="--i:${i % 4}"`) : ""}>
  <summary class="qcard__head">
    <span class="qcard__meta"><span class="qcard__num">${label || String(i + 1).padStart(2, "0")}</span>${item.topic ? html`<span class="qcard__topic">${item.topic}</span>` : ""}</span>
    <span class="qcard__hide">${icon("eye-off", {size: 15})} Hide answer</span>
    <span class="qcard__q">${item.q}</span>
    <span class="qcard__veil">${answer(false)}<span class="qcard__cue">${icon("eye", {size: 16})} Reveal answer</span></span>
  </summary>
  <div class="qcard__a">${answer(true)}</div>
</details>`;
}

export function resourceTile(item, i) {
    const url = safeUrl(item.url);
    const external = isExternal(url);
    return html`<a class="rtile spot" href="${url}"${external ? raw(' target="_blank" rel="noopener"') : ""}${item.download ? raw(" download") : ""} data-reveal style="--i:${i % 4}">
  <span class="rtile__icon">${icon(item.icon, {size: 22})}</span>
  <span class="rtile__title">${item.title}</span>
  ${item.text ? html`<span class="rtile__text">${item.text}</span>` : ""}
  <span class="rtile__go" aria-hidden="true">${icon(item.download ? "download" : external ? "arrow-up-right" : "arrow", {size: 18})}</span>
</a>`;
}

export function blogCard(post, i) {
    return html`<a class="bcard" href="${safeUrl(post.url)}"${linkAttrs(post.url)} data-reveal style="--i:${i % 4}">
  <div class="bcard__media">${post.image ? img(post.image, {alt: "", sizes: "(min-width: 1024px) 40vw, 92vw"}) : html`<span class="bcard__art" aria-hidden="true">${icon("quote", {size: 40})}</span>`}</div>
  <div class="bcard__body">
    ${post.source ? html`<span class="chip">${post.source}</span>` : ""}
    <h3 class="bcard__title">${post.title}</h3>
    ${post.excerpt ? html`<p class="bcard__excerpt">${post.excerpt}</p>` : ""}
    <p class="bcard__meta">${post.author}${post.date ? html` · ${dmy(post.date)}` : ""}<span class="bcard__go">${icon("arrow-up-right", {size: 16})}</span></p>
  </div>
</a>`;
}

export function ctaPanel(ctx, {title = "Find your people. *Serve together.*", text} = {}) {
    const {site} = ctx.data;
    return html`<section class="section section--paper">
  <div class="container">
    <div class="cta" data-reveal>
      <div class="cta__orb" aria-hidden="true"></div>
      <div class="cta__grain" aria-hidden="true"></div>
      <p class="eyebrow eyebrow--dark">Join ${site.nickname}</p>
      <h2 class="cta__title">${accent(title)}</h2>
      <p class="cta__text">${text ?? `Rotaract is for everyone aged 16 and above. Meet people who care, learn by doing and leave every place a little better than you found it.`}</p>
      <div class="cta__actions">
        <a class="btn btn--light btn--lg" href="/join" data-magnetic>How to join ${icon("arrow", {size: 18})}</a>
        ${site.contact.email ? html`<a class="btn btn--ghost-dark btn--lg" href="mailto:${site.contact.email}">${icon("mail", {size: 18})} Write to us</a>` : ""}
      </div>
    </div>
  </div>
</section>`;
}

/**
 * A book: each item is a chapter. The right page holds the text; turning it (click, arrows, keys or swipe)
 * flips it over the spine to show the next chapter's number page on the left and its text on the right.
 * Sheet k carries item k's text on its front and item k+1's number page on its back, so the HTML reads in order.
 * theme: "paper" for light sections, "ink" for dark ones.
 */
export function book(items, {label = "Book", theme = "paper"} = {}) {
    const total = items.length;
    if (!total) return "";
    const num = i => String(i + 1).padStart(2, "0");
    // left-hand page: the running head, a big chapter number and the chapter's mark
    const cover = i => html`<div class="book__cover" style="--k:${i}">
      <span class="book__head">${label}</span>
      <span class="book__big" aria-hidden="true">${num(i)}</span>
      <span class="book__mark">${icon(items[i].icon, {size: 34})}</span>
    </div>`;
    // right-hand page; every page but the last has a folded corner to show it can be turned
    const content = i => html`<div class="book__content">
      <span class="book__icon">${icon(items[i].icon, {size: 22})}</span>
      <h3 class="book__title">${items[i].title}</h3>
      <p class="book__text">${items[i].text}</p>
      <span class="book__next" aria-hidden="true">${i < total - 1 ? html`Next: ${items[i + 1].title} ${icon("arrow", {size: 15})}` : html`Back to the start ${icon("rewind", {size: 15})}`}</span>
      ${i < total - 1 ? raw('<span class="book__ear" aria-hidden="true"></span>') : ""}
    </div>`;
    return html`<div class="book book--${theme}" data-book role="group" aria-roledescription="book" aria-label="${label}" style="--count:${total}">
  <div class="book__spread" data-book-spread>
    <div class="book__page book__page--left book__page--base">${cover(0)}</div>
    ${items.slice(0, -1).map((_, k) => html`<div class="book__sheet" data-book-sheet style="--k:${k}">
      <div class="book__face book__face--front">${content(k)}</div>
      <div class="book__face book__face--back">${cover(k + 1)}</div>
    </div>`)}
    <div class="book__page book__page--right book__page--base book__page--last" data-book-last>${content(total - 1)}</div>
  </div>
  <div class="book__nav">
    <p class="book__hint" aria-hidden="true"><span class="book__hint-book">Click the page to turn it</span><span class="book__hint-cards">Swipe for more</span></p>
    <div class="book__controls">
      <button class="iconbtn" type="button" data-book-prev aria-label="Previous page" disabled>${icon("chevron-left", {size: 20})}</button>
      <span class="book__count" aria-hidden="true"><b data-book-current>01</b> / ${num(total - 1)}</span>
      <button class="iconbtn" type="button" data-book-next aria-label="Next page">${icon("chevron-right", {size: 20})}</button>
    </div>
    <span class="sr-only" aria-live="polite" data-book-live></span>
  </div>
</div>`;
}

export function pillarCards(pillars) {
    return html`<div class="bento">
  ${pillars.map((p, i) => html`<article class="bento__card spot" data-reveal style="--i:${i % 3}">
    <span class="bento__icon">${icon(p.icon, {size: 24})}</span>
    <h3 class="bento__title">${p.title}</h3>
    <p class="bento__text">${p.text}</p>
    <span class="bento__num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
  </article>`)}
</div>`;
}

/**
 * Thrust areas (About page): a pie with one slice per area, each labelled with its icon and name. Pointing at a slice,
 * tabbing to it or tapping it slides it out like a slice of pizza and shows its description beside the pie (site.js).
 * Without JavaScript every description is listed under the pie.
 */
export function thrustPie(areas) {
    const n = areas.length, C = 300, R = 270, step = 360 / n;
    const at = (deg, rad) => [C + rad * Math.cos(deg * Math.PI / 180), C + rad * Math.sin(deg * Math.PI / 180)].map(v => Math.round(v * 10) / 10);
    const slices = areas.map((t, i) => {
        const a0 = -90 + i * step, a1 = a0 + step, mid = (a0 + a1) / 2;
        const [x0, y0] = at(a0, R), [x1, y1] = at(a1, R), [lx, ly] = at(mid, R * .6), [dx, dy] = at(mid, 26).map(v => Math.round((v - C) * 10) / 10);
        const d = n > 1 ? `M${C} ${C} L${x0} ${y0} A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${x1} ${y1} Z` : `M${C - R} ${C} a${R} ${R} 0 1 0 ${2 * R} 0 a${R} ${R} 0 1 0 ${-2 * R} 0`;
        return html`<g class="tpie__slice${i === 0 ? " is-active" : ""}" style="--dx:${dx}px;--dy:${dy}px" tabindex="0" role="button" aria-pressed="${i === 0}" aria-label="${t.title}" aria-controls="tpie-${i}">
      <path class="tpie__shape" d="${d}"/>
      <g class="tpie__label" transform="translate(${lx} ${ly})"><g class="tpie__glyph" transform="translate(-13 -40)">${icon(t.icon, {size: 26})}</g><text class="tpie__name" y="14" text-anchor="middle">${t.title}</text></g>
    </g>`;
    });
    return html`<div class="tpie" data-tpie data-reveal>
  <div class="tpie__chart">
    <svg class="tpie__svg" viewBox="0 0 600 600" aria-label="Thrust areas: choose one to read about it">
      <defs><linearGradient id="tpie-active" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4f93"/><stop offset=".55" stop-color="#d41c68"/><stop offset="1" stop-color="#9e1050"/></linearGradient></defs>
      ${slices}
    </svg>
  </div>
  <div class="tpie__details" aria-live="polite">
    ${areas.map((t, i) => html`<article class="tpie__item${i === 0 ? " is-active" : ""}" id="tpie-${i}">
      <p class="tpie__count"><b>${String(i + 1).padStart(2, "0")}</b> / ${String(n).padStart(2, "0")}</p>
      <span class="tpie__icon">${icon(t.icon, {size: 26})}</span>
      <h3 class="tpie__title">${t.title}</h3>
      <p class="tpie__text">${t.text}</p>
    </article>`)}
    <p class="tpie__hint" aria-hidden="true">${icon("move", {size: 15})} <span class="tpie__hint-mouse">Point at a slice to read about it</span><span class="tpie__hint-touch">Tap a slice to read about it</span></p>
  </div>
</div>`;
}

/**
 * Avenues of service (About page). On a computer each card shows its picture with the name over it; pointing at the card
 * (or tabbing to it) turns it like a cube to show the icon, name and one line on the side face. Tablets, phones and touch
 * screens show the picture beside or above the text instead. The colours run through five tones, shifted on each row of five.
 */
export function avenueTiles(avenues) {
    return html`<ul class="avenues" data-reveal>${avenues.map((a, i) => {
      const num = String(i + 1).padStart(2, "0");
      const tone = (i + 2 * Math.floor(i / 5)) % 5;
      return html`<li class="avenue${a.image ? " avenue--turns" : ""}"${a.image ? raw(' tabindex="0"') : ""} style="--tone:var(--tone-${tone})">
    <div class="avenue__cube">
      <div class="avenue__info">
        <span class="avenue__top"><span class="avenue__icon">${icon(a.icon, {size: 24})}</span><span class="avenue__num">${num}</span></span>
        <h3 class="avenue__title">${a.title}</h3>
        ${a.text ? html`<p class="avenue__text">${a.text}</p>` : ""}
      </div>
      ${a.image ? html`<div class="avenue__pic" aria-hidden="true">${img(a.image, {alt: "", sizes: "(min-width: 961px) 20vw, (min-width: 641px) 46vw, 76px"})}<span class="avenue__caption">${a.title}</span></div>` : ""}
    </div>
  </li>`;
  })}</ul>`;
}

export {mdInline, md};
