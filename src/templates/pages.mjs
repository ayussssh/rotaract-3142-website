import {html, raw, md, mdText, safeUrl, linkAttrs, truncate} from "../lib/html.mjs";
import {img} from "../lib/media.mjs";
import {compareDates, today} from "../lib/dates.mjs";
import * as seo from "../lib/seo.mjs";
import {icon, socialIcon} from "./icons.mjs";
import {documentShell} from "./layout.mjs";
import {
    accent, announcementPill, arrowLink, crumbs, blogCard, calendarList, ctaPanel, eventCard, eventRail, faqList,
    book, marquee, pageHero, pillarCards, quizCard, resourceTile, sectionHead, stats, teamCard, teamFan, teamStory, avenueTiles, thrustPie,
} from "./parts.mjs";

const upcomingOf = calendar => calendar.filter(e => compareDates(e.end ?? e.start, today()) >= 0);
// The smallest file in an image's srcset: plenty for a blurred backdrop
const smallSrc = image => image.srcset ? image.srcset.split(",")[0].trim().split(" ")[0] : image.src;
const regionLine = site => site.region.length ? site.region.join(" · ") : "";
const preloadImage = (image, sizes) => image ? raw(`<link rel="preload" as="image" href="${image.src}"${image.srcset ? ` imagesrcset="${image.srcset}" imagesizes="${sizes}"` : ""} fetchpriority="high">`) : "";
const anthemButton = (site, label = "Play the anthem") => site.anthem.file ? html`<button class="btn btn--ghost-dark btn--lg" type="button" data-anthem-toggle>
  <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span data-anthem-label>${label}</span>
</button>` : "";

function filterChips(name, values, label) {
    return html`<div class="chips" role="toolbar" aria-label="${label}" data-filter="${name}">
  <button type="button" class="chipbtn" aria-pressed="true" data-value="">All</button>
  ${values.map(v => html`<button type="button" class="chipbtn" aria-pressed="false" data-value="${v}">${v}</button>`)}
</div>`;
}

// ---------------------------------------------------------------- Home
export function homePage(ctx) {
    const {site, about, events, team, posts, resources, faqs, quiz, partners} = ctx.data;
    const slides = events.flagships.filter(e => e.showInHero);
    // A different quiz question each day: the site is rebuilt every night at 01:00 IST
    const {y, m, d} = today();
    const quizIndex = quiz.length ? Math.floor(Date.UTC(y, m - 1, d) / 864e5) % quiz.length : -1;
    const upcoming = upcomingOf(events.calendar).slice(0, 3);
    const featured = resources.groups.flatMap(g => g.items).filter(i => i.featured).slice(0, 4);
    const council = team.current;
    const leader = council?.members.find(m => /district rotaract representative/i.test(m.role)) ?? council?.members[0];
    const heroSizes = "(min-width: 1024px) 36vw, (min-resolution: 2.5dppx) 62vw, 90vw";  // 3× phones: the 800px copy is plenty

    const body = html`
<section class="hero" data-hero>
  <div class="hero__ambient" aria-hidden="true">
    <span class="hero__ambient-layer is-on" data-ambient style="${slides[0] ? `background-image:url('${smallSrc(slides[0].image)}')` : ""}"></span>
    <span class="hero__ambient-layer" data-ambient></span>
  </div>
  <div class="hero__grid" aria-hidden="true"></div>
  <div class="container hero__inner">
    <div class="hero__copy">
      ${announcementPill(site)}
      <p class="eyebrow eyebrow--dark">${site.nickname} · ${site.parentOrganization?.name ?? "Rotaract"}</p>
      <h1 class="hero__title" data-split>We are Rotaract District <em>3142</em></h1>
      <p class="hero__lead">${site.tagline}</p>
      <div class="hero__actions">
        <a class="btn btn--primary btn--lg" href="/join" data-magnetic>Join Rotaract ${icon("arrow", {size: 18})}</a>
        <a class="btn btn--ghost-dark btn--lg" href="/events">Explore initiatives</a>
      </div>
      ${site.region.length ? html`<p class="hero__region">${icon("pin", {size: 16})}<span>${regionLine(site)}</span></p>` : ""}
    </div>
    ${slides.length ? html`<div class="hero__stage">
      <div class="stage" data-stage aria-roledescription="carousel" aria-label="Our initiatives">
        <div class="stage__frames">
          ${slides.map((e, i) => html`<a class="stage__frame${i === 0 ? " is-active" : ""}" href="${e.url}" data-title="${e.title}" data-label="${e.category}" data-sub="${e.summary}"${i ? raw(' tabindex="-1" aria-hidden="true"') : ""}>
            ${img(e.image, {alt: e.imageAlt, sizes: heroSizes, eager: i === 0, defer: i > 0})}
          </a>`)}
        </div>
        <div class="stage__shade" aria-hidden="true"></div>
        <div class="stage__caption" aria-live="polite">
          <span class="stage__count"><b data-stage-index>01</b> / ${String(slides.length).padStart(2, "0")}</span>
          <span class="stage__label" data-stage-label>${slides[0].category}</span>
          <strong class="stage__title" data-stage-title>${slides[0].title}</strong>
          <span class="stage__sub" data-stage-sub>${slides[0].summary}</span>
        </div>
        <div class="stage__controls">
          <button class="iconbtn iconbtn--glass" type="button" data-stage-prev aria-label="Previous initiative">${icon("chevron-left", {size: 18})}</button>
          <span class="stage__progress" aria-hidden="true"><i data-stage-progress></i></span>
          <button class="iconbtn iconbtn--glass" type="button" data-stage-next aria-label="Next initiative">${icon("chevron-right", {size: 18})}</button>
        </div>
      </div>
      ${site.anthem.file ? html`<button class="badge" type="button" data-anthem-toggle aria-label="Play ${site.anthem.title}, the ${site.anthem.subtitle.toLowerCase()}">
        <svg class="badge__ring" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="badge-path" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0"/></defs>
          <text><textPath href="#badge-path" textLength="290">${site.anthem.title.toUpperCase()} · DISTRICT ANTHEM · </textPath></text></svg>
        <span class="badge__core"><span class="badge__play">${icon("play", {size: 18})}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span>
      </button>` : ""}
    </div>` : ""}
  </div>
  <a class="hero__scroll" href="#growth" aria-label="Scroll to the next section"><span></span></a>
</section>

<section class="section section--paper section--tight" aria-label="District in numbers">
  <div class="container">${stats(ctx.data.stats.items)}</div>
</section>

${marquee(site.marquee)}

<section class="section section--paper section--rail" id="initiatives">
  <div class="container">
    ${sectionHead({eyebrow: "Flagship initiatives", title: "Initiatives that *define* us", lead: "From blood donation drives to inter-zone sports and culture, these are the events Rotaractors across the district look forward to every year.", action: arrowLink("/events", "All initiatives")})}
  </div>
  <div class="container container--bleed">${eventRail(events.flagships)}</div>
</section>

${upcoming.length ? html`<section class="section section--paper-2" id="calendar">
  <div class="container">
    ${sectionHead({eyebrow: "Calendar", title: "What's *coming up*", action: arrowLink("/events#calendar", "Full calendar")})}
    ${calendarList(ctx, upcoming)}
  </div>
</section>` : ""}

<section class="section section--ink" id="thrust">
  <div class="container split split--center">
    <div class="split__aside">
      ${sectionHead({eyebrow: "Focus", title: "Thrust areas *driving* 3142", lead: `${about.thrustAreas.length === 6 ? "Six" : about.thrustAreas.length} areas every club in the district builds its projects around.`, dark: true})}
    </div>
    <div class="split__main" data-reveal>${book(about.thrustAreas, {label: "Thrust areas", theme: "ink"})}</div>
  </div>
</section>

<section class="section section--paper-2" id="growth">
  <div class="container split split--center">
    <div class="split__aside">
      ${sectionHead({eyebrow: "Who we are", title: "Your path to *learning & growth*", lead: about.intro, action: arrowLink("/about", "More about us")})}
    </div>
    <div class="split__main" data-reveal>${book(about.pillars, {label: "What Rotaract gives you", theme: "paper"})}</div>
  </div>
</section>

${council ? html`<section class="section section--ink team-sec" id="team">
  <div class="container team-teaser">
    ${sectionHead({eyebrow: `${council.name ? council.name + " · " : ""}${council.yearLabel}`, title: team.intro.title, dark: true})}
    <div class="team-teaser__side" data-reveal>
      <div class="team-teaser__story">${teamStory(team, council)}</div>
      <a class="btn btn--light btn--lg" href="/team" data-magnetic>Meet the core team ${icon("arrow", {size: 18})}</a>
    </div>
  </div>
  ${teamFan([leader, ...council.members.filter(m => m !== leader)], {label: `The ${council.yearLabel} core team`})}
</section>` : ""}

${partners.length ? partnersSection(partners) : ""}

${posts.length ? html`<section class="section section--paper-2" id="stories">
  <div class="container">
    ${sectionHead({eyebrow: "Stories", title: "Written by *our* Rotaractors", lead: "Experiences and insights from fellow Rotaractors on the projects and ideas that move them.", action: arrowLink("/blogs", "All stories")})}
    <div class="grid grid--2">${posts.slice(0, 2).map(blogCard)}</div>
  </div>
</section>` : ""}

${faqs.length ? html`<section class="section section--paper" id="faq">
  <div class="container split">
    <div class="split__aside">${sectionHead({eyebrow: "FAQ", title: "Questions, *answered*", lead: "New to Rotaract? Start here.", action: arrowLink("/join#faq", "All questions")})}</div>
    <div class="split__main">${faqList(faqs.slice(0, 5), {name: "home-faq"})}</div>
  </div>
</section>` : ""}

${ctaPanel(ctx)}

${featured.length ? html`<section class="section section--paper-2" id="resources">
  <div class="container">
    ${sectionHead({eyebrow: "For Rotaractors", title: "Everything you *need*, in one place", lead: "Reporting, templates, the district network and help, a click away.", action: arrowLink("/resources", "All resources")})}
    <div class="grid grid--4">${featured.map(resourceTile)}</div>
  </div>
</section>` : ""}

${quizIndex >= 0 ? html`<section class="section section--paper" id="quiz">
  <div class="container split split--center">
    <div class="split__aside">${sectionHead({eyebrow: "Quiz", title: "How well do you *know* Rotaract?", lead: `Think of your answer, then tap "Reveal answer" to check it.${quiz.length > 1 ? ` ${quiz.length - 1} more questions are waiting on the quiz page.` : ""}`, action: arrowLink("/quiz", "Take the quiz")})}</div>
    <div class="split__main">${quizCard(quiz[quizIndex], quizIndex, {id: "quiz-today", label: "Question of the day"})}</div>
  </div>
</section>` : ""}
`;

    return documentShell(ctx, {
        path: "/", title: site.name, description: truncate(site.description),
        jsonld: [seo.organization(ctx.data), seo.website(ctx.data), ...upcoming.map(e => seo.eventSchema(ctx.data, e))],
        preload: slides[0] ? preloadImage(slides[0].image, heroSizes) : "",
        body,
    });
}

// A partner's logo (or its name, when there is no logo yet) on a tile; a white logo gets a dark tile
const partnerLogo = (p, {link = true} = {}) => {
    const face = p.logo ? img(p.logo, {alt: p.name, sizes: "200px"}) : html`<span class="plogo__name">${p.name}</span>`;
    const cls = `plogo${p.dark ? " plogo--dark" : ""}`;
    return link && p.url
        ? html`<a class="${cls}" href="${safeUrl(p.url)}" target="_blank" rel="noopener" title="${p.name}">${face}</a>`
        : html`<span class="${cls}" title="${p.name}">${face}</span>`;
};

// Home: the logos drift past in a slow strip (two copies, so the loop has no seam), in the order of partners.json
// (most famous first) and only those with a logo; the full list, names included, is on /partners
function partnersSection(partners) {
    const withLogo = partners.filter(p => p.logo);
    const run = html`${(withLogo.length >= 4 ? withLogo : partners).map(p => html`<li>${partnerLogo(p, {link: false})}</li>`)}`;
    return html`<section class="section section--paper" id="partners" aria-labelledby="partners-title">
  <div class="container">
    ${sectionHead({eyebrow: "Partners", title: "Brands that *back* us", id: "partners-title", lead: "From global names to local favourites, they have supported our projects and events over the years.", action: arrowLink("/partners", "See all partners")})}
  </div>
  <div class="pstrip" data-reveal>
    <ul class="pstrip__track" aria-label="Our partners">${run}</ul>
    <ul class="pstrip__track" aria-hidden="true">${run}</ul>
  </div>
</section>`;
}

// ---------------------------------------------------------------- Partners
export function partnersPage(ctx) {
    const {partners, site} = ctx.data;
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Partners", url: "/partners"}], eyebrow: "Partners",
        title: "Our *partners*",
        lead: `From global names to local favourites, these brands have backed ${site.name}'s projects and events over the years. Thank you for making the work possible.`,
        actions: site.contact.email ? html`<a class="btn btn--primary btn--lg" href="mailto:${site.contact.email}?subject=${encodeURIComponent("Partnering with " + site.name)}" data-magnetic>${icon("handshake", {size: 18})} Partner with us</a>` : "",
    })}
<section class="section section--paper section--tight-top">
  <div class="container">
    <ul class="plogos">${partners.map((p, i) => html`<li data-reveal style="--i:${i % 4}">${partnerLogo(p)}<span class="plogos__name">${p.name}</span></li>`)}</ul>
  </div>
</section>
`;
    return documentShell(ctx, {
        path: "/partners", title: "Our partners",
        description: truncate(`Brands that have partnered with ${site.name}: ${partners.map(p => p.name).join(", ")}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Partners", url: "/partners"}])],
        body,
    });
}

// ---------------------------------------------------------------- About
export function aboutPage(ctx) {
    const {site, about, stats: st, team} = ctx.data;
    const theme = about.yearThemes[0];
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "About", url: "/about"}], eyebrow: "About us",
        title: "About Rotaract District *3142*", lead: about.intro,
        actions: html`${anthemButton(site)}<a class="btn btn--primary btn--lg" href="/events" data-magnetic>Our initiatives ${icon("arrow", {size: 18})}</a>`,
    })}

<section class="section section--paper">
  <div class="container media-split">
    <div class="media-split__copy" data-reveal>
      <p class="eyebrow">Values & principles</p>
      <h2 class="h2">A beacon of <em>service</em>, leadership and fellowship</h2>
      <div class="prose">${md(about.values)}</div>
    </div>
    ${about.valuesImageResolved ? html`<figure class="media-split__media frame" data-reveal>${img(about.valuesImageResolved, {alt: about.valuesImageAlt ?? "", sizes: "(min-width: 1024px) 42vw, 92vw"})}</figure>` : ""}
  </div>
</section>

${marquee(site.marquee)}

${about.ekatra ? html`<section class="section section--ink">
  <div class="container ekatra" data-reveal>
    <p class="eyebrow eyebrow--dark">Our identity</p>
    <h2 class="ekatra__title">${accent(about.ekatra.title)}</h2>
    <p class="ekatra__text">${about.ekatra.text}</p>
    <div class="ekatra__actions">${anthemButton(site, "Listen to the anthem")}${site.anthem.spotifyUrl ? html`<a class="alink alink--dark" href="${safeUrl(site.anthem.spotifyUrl)}" target="_blank" rel="noopener"><span>Listen on Spotify</span>${icon("spotify", {size: 16})}</a>` : ""}${site.anthem.file ? html`<a class="alink alink--dark" href="/${site.anthem.file}" download><span>Download MP3</span>${icon("download", {size: 16})}</a>` : ""}</div>
  </div>
</section>` : ""}

<section class="section section--paper">
  <div class="container">
    ${sectionHead({eyebrow: "What you gain", title: "Your path to *learning & growth*"})}
    ${pillarCards(about.pillars)}
  </div>
</section>

${about.thrustAreas.length ? html`<section class="section section--ink">
  <div class="container">
    ${sectionHead({eyebrow: "Focus", title: "Thrust areas *driving* 3142", lead: `${about.thrustAreas.length === 6 ? "Six" : about.thrustAreas.length} areas every club in the district builds its projects around.`, dark: true})}
    ${thrustPie(about.thrustAreas)}
  </div>
</section>` : ""}

${about.avenues.length ? html`<section class="section section--paper">
  <div class="container">
    ${sectionHead({eyebrow: "How we serve", title: "Avenues of *service*", lead: "Every club works across these avenues, each led by a director on the club's board."})}
    ${avenueTiles(about.avenues)}
  </div>
</section>` : ""}

${theme ? html`<section class="section section--paper-2">
  <div class="container media-split media-split--reverse">
    <div class="media-split__copy" data-reveal>
      <p class="eyebrow">Year theme · ${theme.yearLabel}</p>
      <h2 class="h2">${theme.title}</h2>
      ${theme.text ? html`<div class="prose">${md(theme.text)}</div>` : ""}
      ${about.yearThemes.length > 1 ? html`<ul class="theme-history">${about.yearThemes.slice(1).map(t => html`<li><span>${t.yearLabel}</span>${t.title}</li>`)}</ul>` : ""}
    </div>
    ${theme.imageResolved ? html`<figure class="media-split__media frame frame--contain" data-reveal>${img(theme.imageResolved, {alt: `${theme.title}, the ${theme.yearLabel} year theme`, sizes: "(min-width: 1024px) 36vw, 80vw"})}</figure>` : ""}
  </div>
</section>` : ""}

<section class="section section--paper">
  <div class="container">
    ${sectionHead({eyebrow: "Where we are", title: "One district, *many* cities", lead: site.region.length ? `Our clubs meet across ${site.region.slice(0, -1).join(", ")} and ${site.region.at(-1)}.` : ""})}
    ${site.region.length ? html`<ul class="region" data-reveal>${site.region.map(r => html`<li>${icon("pin", {size: 16})}${r}</li>`)}</ul>` : ""}
    <div class="about-stats">${stats(st.items)}</div>
  </div>
</section>

${team.drrs.length ? html`<section class="section section--ink">
  <div class="container">
    ${sectionHead({eyebrow: "Leadership", title: "District Rotaract *Representatives*", lead: "Each Rotary year, a District Rotaract Representative (DRR) leads the district.", action: arrowLink("/team", "Meet the core team", {dark: true}), dark: true})}
    ${drrTimeline(team.drrs)}
  </div>
</section>` : ""}

${ctaPanel(ctx)}
`;
    return documentShell(ctx, {
        path: "/about", title: "About", description: truncate(`${about.intro} ${mdText(about.values[0] ?? "")}`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "About", url: "/about"}]), seo.organization(ctx.data)],
        body,
    });
}

function drrTimeline(drrs) {
    return html`<ol class="timeline">${drrs.map((d, i) => html`<li class="timeline__item${d.current ? " is-current" : ""}" data-reveal style="--i:${i % 4}"${d.current ? html` aria-current="true"` : ""}>
  <span class="timeline__year">${d.yearLabel}</span><span class="timeline__dot" aria-hidden="true"></span>
  <span class="timeline__name">${d.prefix ? html`<span class="timeline__prefix">${d.prefix}</span> ` : ""}${d.name}</span>${d.elect ? html`<span class="timeline__tag">DRR Elect</span>` : ""}
</li>`)}</ol>`;
}

// ---------------------------------------------------------------- Initiatives
export function eventsPage(ctx) {
    const {events} = ctx.data;
    const categories = [...new Set(events.flagships.map(e => e.category))];
    const upcoming = upcomingOf(events.calendar);
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Initiatives", url: "/events"}], eyebrow: "Initiatives",
        title: "Initiatives that *define* who we are",
        lead: "Culture, sport, education, blood donation and fellowship: the flagship events of Rotaract District 3142, hosted every Rotary year.",
        actions: upcoming.length ? html`<a class="btn btn--primary btn--lg" href="#calendar" data-magnetic>See what's coming up ${icon("arrow", {size: 18})}</a>` : "",
    })}
<section class="section section--paper">
  <div class="container">
    ${categories.length > 2 ? filterChips("category", categories, "Filter initiatives by category") : ""}
    <div class="grid grid--3 egrid" data-filter-list="category">
      ${events.flagships.map((e, i) => eventCard(e, i))}
    </div>
  </div>
</section>
${upcoming.length ? html`<section class="section section--paper-2" id="calendar">
  <div class="container">
    ${sectionHead({eyebrow: "Calendar", title: "What's *coming up*", lead: "Dates are added as they are announced. Past events drop off on their own."})}
    ${calendarList(ctx, upcoming)}
  </div>
</section>` : ""}
${ctaPanel(ctx, {title: "Be part of the *next one*."})}
`;
    return documentShell(ctx, {
        path: "/events", title: "Initiatives & events",
        description: truncate(`Flagship initiatives of Rotaract District 3142: ${events.flagships.map(e => e.title).join(", ")}.`),
        image: events.flagships.find(e => e.image)?.image,
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Initiatives", url: "/events"}]), ...upcoming.map(e => seo.eventSchema(ctx.data, e))],
        body,
    });
}

export function eventPage(ctx, event) {
    const {events} = ctx.data;
    const dates = upcomingOf(events.calendar).filter(e => e.initiative?.slug === event.slug);
    const trail = [{name: "Initiatives", url: "/events"}, {name: event.title, url: event.url}];
    const index = events.flagships.indexOf(event);
    const instagram = ctx.data.site.social.find(s => socialIcon(s.platform) === "instagram");
    const body = html`
<section class="phero phero--event">
  <div class="phero__glow" aria-hidden="true"></div>
  <div class="phero__grid" aria-hidden="true"></div>
  <div class="container ehero">
    <div class="ehero__copy">
      ${crumbs(trail)}
      <span class="chip chip--dark">${event.category}</span>
      <h1 class="phero__title" data-split>${event.title}</h1>
      ${event.fullForm ? html`<p class="ehero__full">${event.fullForm}</p>` : ""}
      <p class="phero__lead">${event.summary}</p>
      <div class="phero__actions">
        ${[
          event.websiteUrl && {href: safeUrl(event.websiteUrl), icon: "globe", label: `Visit ${event.title}`, external: true},
          event.whatsappUrl && {href: safeUrl(event.whatsappUrl), icon: "whatsapp", label: "Join the WhatsApp group", external: true},
          event.albumUrl && {href: safeUrl(event.albumUrl), icon: "image", label: "View photo album", external: true},
          event.highlightsUrl && {href: safeUrl(event.highlightsUrl), icon: "instagram", label: "Watch highlights", external: true},
          dates.length && {href: "#dates", label: "Upcoming dates"},
        ].filter(Boolean).map((a, k) => html`<a class="btn ${k ? "btn--ghost-dark" : "btn--primary"} btn--lg" href="${a.href}"${a.external ? raw(' target="_blank" rel="noopener"') : ""}${k ? "" : raw(" data-magnetic")}>${a.icon ? icon(a.icon, {size: 18}) : ""} ${a.label}</a>`)}
        <a class="btn btn--ghost-dark btn--lg" href="/events">${icon("arrow-left", {size: 18})} All initiatives</a>
      </div>
      ${event.whatsappUrl && event.whatsappNote ? html`<p class="ehero__note">${icon("whatsapp", {size: 16})} ${event.whatsappNote}</p>` : ""}
    </div>
    <figure class="ehero__media">
      ${event.image ? img(event.image, {alt: event.imageAlt, sizes: "(min-width: 1024px) 40vw, 92vw", eager: true, style: `view-transition-name: ev-${event.slug}`})
        : html`<div class="ecard__art ecard__art--big" style="--hue:${(index * 47) % 360}" aria-hidden="true"><span>${event.title}</span></div>`}
    </figure>
  </div>
</section>

<section class="section section--paper">
  <div class="container article">
    <div class="article__body prose prose--lg" data-reveal>${md(event.description)}</div>
    <aside class="article__facts" data-reveal>
      <h2 class="eyebrow">At a glance</h2>
      ${event.facts.length ? html`<dl>${event.facts.map(f => html`<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`)}</dl>` : ""}
      <ul class="article__meta">
        <li><span>Category</span>${event.category}</li>
        <li><span>Hosted by</span>${ctx.data.site.name}</li>
      </ul>
      <div class="article__links">
        ${event.websiteUrl ? html`<a href="${safeUrl(event.websiteUrl)}" target="_blank" rel="noopener">${icon("globe", {size: 16})} Website</a>` : ""}
        ${event.whatsappUrl ? html`<a href="${safeUrl(event.whatsappUrl)}" target="_blank" rel="noopener">${icon("whatsapp", {size: 16})} WhatsApp group</a>` : ""}
        ${event.albumUrl ? html`<a href="${safeUrl(event.albumUrl)}" target="_blank" rel="noopener">${icon("image", {size: 16})} Photo album</a>` : ""}
        ${event.highlightsUrl || instagram ? html`<a href="${safeUrl(event.highlightsUrl || instagram.url)}" target="_blank" rel="noopener">${icon("instagram", {size: 16})} ${event.highlightsUrl ? "Highlights on Instagram" : "Follow us on Instagram"}</a>` : ""}
        <a href="/contact">${icon("handshake", {size: 16})} Partner with this initiative</a>
      </div>
    </aside>
  </div>
</section>

${dates.length ? html`<section class="section section--paper-2" id="dates">
  <div class="container">
    ${sectionHead({eyebrow: "Calendar", title: `${event.title}: *upcoming dates*`})}
    ${calendarList(ctx, dates)}
  </div>
</section>` : ""}

<section class="section section--paper section--rail">
  <div class="container">${sectionHead({eyebrow: "Keep exploring", title: "More *initiatives*", action: arrowLink("/events", "All initiatives")})}</div>
  <div class="container container--bleed">${eventRail(events.flagships, {exclude: event.slug, label: "More initiatives"})}</div>
</section>
${ctaPanel(ctx, {title: "Be part of the *next one*."})}
`;
    return documentShell(ctx, {
        path: event.url, title: `${event.title}${event.fullForm && event.fullForm !== event.title ? ` (${event.fullForm})` : ""}`,
        description: truncate(`${event.summary}${/[.!?]$/.test(event.summary) ? "" : "."} ${mdText(event.description)}`),
        image: event.image, imageAlt: event.imageAlt, type: "article",
        jsonld: [seo.breadcrumbs(ctx.data, trail), ...dates.map(e => seo.eventSchema(ctx.data, e))],
        preload: event.image ? preloadImage(event.image, "(min-width: 1024px) 40vw, 92vw") : "",
        body,
    });
}


// ---------------------------------------------------------------- Team
export function teamPage(ctx) {
    const {team, site} = ctx.data;
    const council = team.current;
    const usedGroups = council ? team.groups.filter(g => council.members.some(m => m.group === g)) : [];
    const past = team.councils.slice(1);
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Team", url: "/team"}], eyebrow: council ? `${council.name ? council.name + " · " : ""}${council.yearLabel}` : "Team",
        title: "Meet the *core team*",
        lead: council ? "" : "The district council will be announced soon.",
        aside: council ? html`<div class="phero__lead phero__story phero__side">${teamStory(team, council)}</div>` : "",
        below: council ? teamFan(council.members, {decorative: true}) : "",
        actions: site.links.councilApplications ? html`<a class="btn btn--primary btn--lg" href="${safeUrl(site.links.councilApplications)}"${linkAttrs(site.links.councilApplications)} data-magnetic>Apply for the council ${icon("arrow-up-right", {size: 18})}</a>` : "",
    })}
${council ? html`<section class="section section--paper">
  <div class="container">
    ${usedGroups.length > 1 ? filterChips("group", usedGroups, "Filter the team by portfolio") : ""}
    <div class="grid grid--4 tgrid" data-filter-list="group">${council.members.map((m, i) => teamCard(m, i))}</div>
  </div>
</section>` : ""}
${team.drrs.length ? html`<section class="section section--ink">
  <div class="container">
    ${sectionHead({eyebrow: "Leadership through the years", title: "District Rotaract *Representatives*", dark: true})}
    ${drrTimeline(team.drrs)}
  </div>
</section>` : ""}
${past.length ? html`<section class="section section--paper-2">
  <div class="container">
    ${sectionHead({eyebrow: "Archive", title: "Past *councils*"})}
    <div class="faq">${past.map(c => html`<details class="faq__item" name="councils" data-reveal>
      <summary><span>${c.name ? `${c.name} · ` : ""}${c.yearLabel}<small> · ${c.members.length} members</small></span><span class="faq__icon" aria-hidden="true"></span></summary>
      <div class="faq__a"><ul class="roster">${c.members.map(m => html`<li><strong>${m.prefix} ${m.name}</strong><span>${m.role}</span></li>`)}</ul></div>
    </details>`)}</div>
  </div>
</section>` : ""}
${ctaPanel(ctx)}
`;
    return documentShell(ctx, {
        path: "/team", title: council ? `Core team ${council.yearLabel}` : "Team",
        description: truncate(council ? `Meet the ${council.members.length}-member core team of ${site.name} for ${council.yearLabel}: ${council.members.slice(0, 4).map(m => `${m.name} (${m.role})`).join(", ")} and more.` : `The core team of ${site.name}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Team", url: "/team"}]), council ? seo.personList(ctx.data, council) : null],
        body,
    });
}

// ---------------------------------------------------------------- Resources
export function resourcesPage(ctx) {
    const {resources, site} = ctx.data;
    const help = resources.groups.flatMap(g => g.items).find(i => /help/i.test(i.title));
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Resources", url: "/resources"}], eyebrow: "Resources",
        title: "Everything a Rotaractor *needs*",
        lead: "Pranali, the toolkit for your year, the Connect 3142 network and brand assets, all in one place.",
        actions: site.links.pranali ? html`<a class="btn btn--primary btn--lg" href="${site.links.pranali}" target="_blank" rel="noopener" data-magnetic>Log in to Pranali ${icon("arrow-up-right", {size: 18})}</a>` : "",
    })}
${resources.groups.map((group, gi) => html`<section class="section ${gi % 2 ? "section--paper-2" : "section--paper"} section--tight-top">
  <div class="container">
    ${sectionHead({eyebrow: String(gi + 1).padStart(2, "0"), title: group.title, lead: group.description})}
    <div class="grid grid--3">${group.items.map(resourceTile)}</div>
  </div>
</section>`)}
<section class="section section--paper">
  <div class="container">
    <div class="helpbar" data-reveal>
      <span class="helpbar__icon">${icon("help", {size: 26})}</span>
      <div><h2 class="helpbar__title">Can't find something?</h2><p>Ask the district team and we will point you to it.</p></div>
      <div class="helpbar__actions">
        ${help ? html`<a class="btn btn--primary" href="${safeUrl(help.url)}"${linkAttrs(help.url)}>${help.title}</a>` : ""}
        ${site.contact.email ? html`<a class="btn btn--ghost" href="mailto:${site.contact.email}">${icon("mail", {size: 16})} Email us</a>` : ""}
      </div>
    </div>
  </div>
</section>
`;
    return documentShell(ctx, {
        path: "/resources", title: "Resources for Rotaractors",
        description: truncate(`Pranali login, the club toolkit, Connect 3142 and brand assets for Rotaractors of ${site.name}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Resources", url: "/resources"}])],
        body,
    });
}

// ---------------------------------------------------------------- Quiz (only built when content/quiz.json has questions)
export function quizPage(ctx) {
    const {quiz, site} = ctx.data;
    const topics = [...new Set(quiz.map(item => item.topic).filter(Boolean))];
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Resources", url: "/resources"}, {name: "Quiz", url: "/quiz"}], eyebrow: "Quiz",
        title: "Test your *Rotaract* knowledge",
        lead: `${quiz.length} ${quiz.length === 1 ? "question" : "questions"} on Rotaract, Rotary and our district, in a new order every visit. Think of your answer, then tap "Reveal answer" to check it.`,
    })}
<section class="section section--paper section--tight-top">
  <div class="container">
    ${topics.length > 1 ? filterChips("topic", topics, "Show questions on one topic") : ""}
    <div class="grid grid--2 qgrid" data-filter-list="topic" data-quiz-shuffle>${quiz.map((item, i) => quizCard(item, i))}</div>
  </div>
</section>
`;
    return documentShell(ctx, {
        path: "/quiz", title: "Rotaract quiz",
        description: truncate(`Test your Rotaract knowledge with ${quiz.length} questions on Rotaract, Rotary and ${site.name}. Think of your answer, then reveal it.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Resources", url: "/resources"}, {name: "Quiz", url: "/quiz"}])],
        body,
    });
}

// ---------------------------------------------------------------- Stories
export function blogsPage(ctx) {
    const {posts, site} = ctx.data;
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Stories", url: "/blogs"}], eyebrow: "Stories",
        title: "Stories from *3142*",
        lead: "Written by our fellow Rotaractors: their experiences and insights from the projects and initiatives they are part of.",
    })}
<section class="section section--paper">
  <div class="container">
    <div class="grid grid--2">${posts.map(blogCard)}</div>
    ${site.contact.email ? html`<div class="helpbar helpbar--soft" data-reveal>
      <span class="helpbar__icon">${icon("quote", {size: 26})}</span>
      <div><h2 class="helpbar__title">Have a story to tell?</h2><p>Send us your article and we will feature it here.</p></div>
      <div class="helpbar__actions"><a class="btn btn--primary" href="mailto:${site.contact.email}?subject=${encodeURIComponent("A story for the 3142 website")}">Submit a story</a></div>
    </div>` : ""}
  </div>
</section>
`;
    return documentShell(ctx, {
        path: "/blogs", title: "Stories & blogs",
        description: truncate(`Stories and blogs by Rotaractors of ${site.name}: ${posts.map(p => p.title).join("; ")}.`),
        image: posts.find(p => p.image)?.image,
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Stories", url: "/blogs"}])],
        body,
    });
}

// ---------------------------------------------------------------- Contact
export function contactPage(ctx) {
    const {site, resources} = ctx.data;
    const help = resources.groups.flatMap(g => g.items).find(i => /help/i.test(i.title));
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Contact", url: "/contact"}], eyebrow: "Contact",
        title: "Let's *talk*",
        lead: "Want to join a club, partner on a project or invite us to your campus? We would love to hear from you.",
    })}
<section class="section section--paper">
  <div class="container contact">
    ${site.contact.email ? html`<div class="contact__mail" data-reveal>
      <p class="eyebrow">Write to us</p>
      <a class="contact__address" href="mailto:${site.contact.email}">${site.contact.email}</a>
      <div class="contact__actions">
        <a class="btn btn--primary btn--lg" href="mailto:${site.contact.email}" data-magnetic>${icon("mail", {size: 18})} Send an email</a>
        <button class="btn btn--ghost btn--lg" type="button" data-copy="${site.contact.email}">${icon("copy", {size: 18})} Copy address</button>
        ${site.contact.formUrl ? html`<a class="btn btn--ghost btn--lg" href="${safeUrl(site.contact.formUrl)}" target="_blank" rel="noopener">${icon("form", {size: 18})} Fill the contact form</a>` : ""}
      </div>
      ${site.contact.phone ? html`<p class="contact__phone">${icon("phone", {size: 16})} <a href="tel:${site.contact.phone.replace(/\s+/g, "")}">${site.contact.phone}</a></p>` : ""}
    </div>` : ""}
    <div class="grid grid--3 contact__cards">
      ${site.social.map((s, i) => html`<a class="rtile spot" href="${safeUrl(s.url)}" target="_blank" rel="noopener" data-reveal style="--i:${i}">
        <span class="rtile__icon">${icon(socialIcon(s.platform), {size: 22})}</span>
        <span class="rtile__title">${s.platform}</span><span class="rtile__text">${s.handle}</span>
        <span class="rtile__go" aria-hidden="true">${icon("arrow-up-right", {size: 18})}</span></a>`)}
      ${help ? resourceTile({...help, title: "Pranali support", text: "For club officers: questions and issues with Pranali."}, site.social.length) : ""}
      ${ctx.data.partners.length ? resourceTile({title: "Partner with us", text: "See the brands that have backed the district, and write to us to join them.", url: "/partners", icon: "handshake"}, site.social.length + 1) : ""}
    </div>
  </div>
</section>
${site.region.length ? html`<section class="section section--ink">
  <div class="container">
    ${sectionHead({eyebrow: "Where we are", title: "Across the *district*", lead: "Rotaract clubs in these cities and the areas around them.", dark: true})}
    <ul class="region region--dark" data-reveal>${site.region.map(r => html`<li>${icon("pin", {size: 16})}${r}</li>`)}</ul>
  </div>
</section>` : ""}
`;
    return documentShell(ctx, {
        path: "/contact", title: "Contact",
        description: truncate(`Contact ${site.name}: email ${site.contact.email} or find us on ${site.social.map(s => s.platform).join(", ")}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Contact", url: "/contact"}])],
        body,
    });
}

// ---------------------------------------------------------------- Join
export function joinPage(ctx) {
    const {site, faqs, clubs} = ctx.data;
    const joinUrl = site.links.joinForm || (site.contact.email ? `mailto:${site.contact.email}?subject=${encodeURIComponent("I'd like to join Rotaract")}` : "/contact");
    const steps = [
        {title: "Tell us about you", text: "Write to us with where you live or study. We will suggest clubs near you.", icon: "mail"},
        {title: "Meet the club", text: "Attend a meeting or a project as a guest and see how the club works.", icon: "users"},
        {title: "Become a Rotaractor", text: "Join as a member, take part in projects and grow with the district.", icon: "sparkle"},
    ];
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Join", url: "/join"}], eyebrow: "Join us",
        title: "Join *Rotaract*",
        lead: `Rotaract is for everyone aged 16 and above. Find a club near you and start serving with people who care.`,
        region: site.region,
        actions: html`<a class="btn btn--primary btn--lg" href="${safeUrl(joinUrl)}"${linkAttrs(joinUrl)} data-magnetic>I want to join ${icon("arrow", {size: 18})}</a>${clubs.length ? html`<a class="btn btn--ghost-dark btn--lg" href="/clubs">Find a club</a>` : ""}`,
    })}
<section class="section section--paper">
  <div class="container">
    ${sectionHead({eyebrow: "Who can join", title: "Is Rotaract *for me?*"})}
    <div class="grid grid--3">
      ${[
        {icon: "users", title: "16 and above", text: "Rotaract is open to everyone aged 16 and above."},
        {icon: "compass", title: "Community or college", text: "Join a community-based club near home or an institute-based club at your college."},
        {icon: "globe", title: "Part of something global", text: "Rotaract is part of Rotary International, with clubs in countries around the world."},
    ].map((c, i) => html`<article class="bento__card spot" data-reveal style="--i:${i}"><span class="bento__icon">${icon(c.icon, {size: 24})}</span><h3 class="bento__title">${c.title}</h3><p class="bento__text">${c.text}</p></article>`)}
    </div>
  </div>
</section>
<section class="section section--ink">
  <div class="container">
    ${sectionHead({eyebrow: "How to join", title: "Three steps to *Ekatra*", dark: true})}
    <ol class="steps">${steps.map((s, i) => html`<li class="step" data-reveal style="--i:${i}"><span class="step__num">${i + 1}</span><span class="step__icon">${icon(s.icon, {size: 22})}</span><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol>
    <div class="steps__cta" data-reveal><a class="btn btn--light btn--lg" href="${safeUrl(joinUrl)}"${linkAttrs(joinUrl)} data-magnetic>Start with step one ${icon("arrow", {size: 18})}</a></div>
  </div>
</section>
${faqs.length ? html`<section class="section section--paper" id="faq">
  <div class="container split">
    <div class="split__aside">${sectionHead({eyebrow: "FAQ", title: "Questions, *answered*", lead: "Still unsure? Write to us. A real Rotaractor will reply."})}</div>
    <div class="split__main">${faqList(faqs)}</div>
  </div>
</section>` : ""}
`;
    return documentShell(ctx, {
        path: "/join", title: "Join Rotaract",
        description: truncate(`How to join a Rotaract club in ${site.name}: open to everyone aged 16 and above, with clubs across ${site.region.join(", ")}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Join", url: "/join"}]), seo.faqPage(faqs)],
        body,
    });
}

// ---------------------------------------------------------------- Clubs (only built when content/clubs.json has clubs)
export function clubsPage(ctx) {
    const {clubs, clubZones = {}, site} = ctx.data;
    const zones = [...new Set(clubs.map(c => c.zone).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
    const groups = [...zones.map(z => ({zone: z, area: clubZones[z]?.name ?? "", places: clubZones[z]?.places ?? [], clubs: clubs.filter(c => c.zone === z)})),
        ...(clubs.some(c => !c.zone) ? [{zone: "", area: "Other clubs", places: [], clubs: clubs.filter(c => !c.zone)}] : [])];
    const areas = zones.map(z => clubZones[z]?.name).filter(Boolean);
    const about = n => n >= 20 ? `${Math.floor(n / 10) * 10}+` : String(n);   // "50+ clubs": the exact number changes every year
    const short = name => name.replace(/^Rotaract Club of\s+/i, "");
    const joinMail = c => `mailto:${site.contact?.email ?? ""}?subject=${encodeURIComponent(`I'd like to join the ${c.name}`)}`;
    const body = html`
${pageHero(ctx, {
        crumbs: [{name: "Clubs", url: "/clubs"}], eyebrow: "Club directory",
        title: "Find a *club*",
        lead: areas.length
            ? `${about(clubs.length)} Rotaract clubs in ${zones.length} zones, from ${areas.join(" to ").replace(/ to (?=[^]*? to )/g, ", ")}. Pick a zone to see the clubs near you.`
            : `${about(clubs.length)} Rotaract clubs across ${site.region.join(", ") || "the district"}.`,
    })}
<section class="section section--paper">
  <div class="container">
    <div class="finder">
      ${zones.length > 1 ? html`<div class="chips" role="toolbar" aria-label="Filter clubs by zone" data-club-zones>
        <button type="button" class="chipbtn" aria-pressed="true" data-value="">All zones</button>
        ${zones.map(z => html`<button type="button" class="chipbtn" aria-pressed="false" data-value="${z}"><span class="chipbtn__num">${z}</span>${clubZones[z]?.name || `Zone ${z}`}</button>`)}
      </div>` : ""}
    </div>
    <p class="finder__count" aria-live="polite" data-club-count data-all="${about(clubs.length)} clubs">${about(clubs.length)} clubs</p>
    <div class="czones" data-clubs>
      ${groups.map(g => html`<section class="czone" data-zone="${g.zone}" data-area="${g.area}" data-places="${g.places.join(" ").toLowerCase()}" aria-labelledby="zone-${g.zone || "other"}">
        <header class="czone__head">
          ${g.zone ? html`<span class="czone__num">Zone ${g.zone}</span>` : ""}
          <h2 class="czone__title" id="zone-${g.zone || "other"}">${g.area || `Zone ${g.zone}`}</h2>
          <span class="czone__count" data-zone-count>${g.clubs.length} ${g.clubs.length === 1 ? "club" : "clubs"}</span>
        </header>
        <div class="grid grid--3 czone__grid">
          ${g.clubs.map(c => html`<article class="club" data-search="${[c.name, c.area, c.type, c.type === "Institution" ? "college institution-based" : "community-based", g.area].join(" ").toLowerCase()}">
            <p class="club__pre">Rotaract Club of</p>
            <h3 class="club__name">${short(c.name)}</h3>
            <div class="club__top">
              ${c.area ? html`<span class="club__meta">${icon("pin", {size: 15})}${c.area}</span>` : ""}
              ${c.type ? html`<span class="chip chip--soft">${c.type === "Institution" ? "Institution-based" : c.type === "Community" ? "Community-based" : c.type}</span>` : ""}
            </div>
            ${c.meets ? html`<p class="club__meta">${icon("clock", {size: 15})}${c.meets}</p>` : ""}
            <div class="club__foot">
              ${site.contact?.email ? html`<a class="alink club__join" href="${joinMail(c)}" aria-label="Join the ${c.name}">Join ${icon("arrow", {size: 15})}</a>` : ""}
              <span class="club__links">
                ${c.instagram ? html`<a href="${safeUrl(c.instagram)}" target="_blank" rel="noopener" aria-label="${c.name} on Instagram">${icon("instagram", {size: 18})}</a>` : ""}
                ${c.website ? html`<a href="${safeUrl(c.website)}" target="_blank" rel="noopener" aria-label="${c.name} website">${icon("link", {size: 18})}</a>` : ""}
              </span>
            </div>
          </article>`)}
        </div>
      </section>`)}
    </div>
    <p class="finder__empty" data-club-empty hidden>No clubs match that search. Try an area, such as Vashi or Dombivli, or <a class="alink" href="${`mailto:${site.contact?.email ?? ""}`}">ask the district</a>.</p>
  </div>
</section>
${ctaPanel(ctx)}
`;
    return documentShell(ctx, {
        path: "/clubs", title: "Find a Rotaract club",
        description: truncate(`Directory of ${about(clubs.length)} Rotaract clubs in ${site.name}${areas.length ? `, across ${areas.join(", ")}` : ""}.`),
        jsonld: [seo.breadcrumbs(ctx.data, [{name: "Clubs", url: "/clubs"}])],
        body,
    });
}

// ---------------------------------------------------------------- 404
export function notFoundPage(ctx) {
    const body = html`
<section class="phero phero--404">
  <div class="phero__glow" aria-hidden="true"></div>
  <div class="phero__grid" aria-hidden="true"></div>
  <div class="container nf">
    <p class="nf__code" aria-hidden="true">404</p>
    <h1 class="phero__title">This page took a <em>detour</em></h1>
    <p class="phero__lead">The page you were looking for has moved or never existed. Try a search or head back home.</p>
    <div class="phero__actions">
      <a class="btn btn--primary btn--lg" href="/" data-magnetic>Back to home ${icon("arrow", {size: 18})}</a>
      <button class="btn btn--ghost-dark btn--lg" type="button" data-search-open>${icon("search", {size: 18})} Search the site</button>
    </div>
  </div>
</section>`;
    return documentShell(ctx, {path: "/404", title: "Page not found", description: "This page could not be found.", noindex: true, body});
}
