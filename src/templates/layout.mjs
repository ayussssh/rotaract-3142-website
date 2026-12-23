import {html, raw, safeUrl, linkAttrs} from "../lib/html.mjs";
import {icon, socialIcon} from "./icons.mjs";

// Main navigation. A page only appears once it has something to show (e.g. Clubs needs content/clubs.json).
export function navItems(data) {
    return [
        {label: "About", url: "/about"},
        {label: "Initiatives", url: "/events"},
        {label: "Team", url: "/team"},
        data.clubs.length ? {label: "Clubs", url: "/clubs"} : null,
        {label: "Resources", url: "/resources"},
        data.posts.length ? {label: "Stories", url: "/blogs"} : null,
        data.partners.length ? {label: "Partners", url: "/partners"} : null,
        {label: "Contact", url: "/contact"},
    ].filter(Boolean);
}

const absolute = (site, url) => /^https?:/.test(url) ? url : site.url + (url.startsWith("/") ? url : "/" + url);

export function documentShell(ctx, {path, title, description, image, imageAlt, type = "website", jsonld = [], body, noindex = false, preload = ""}) {
    const {site} = ctx.data;
    const canonical = site.url + (path === "/" ? "/" : path);
    const fullTitle = path === "/" ? `${site.name} | ${site.nickname} · ${site.motto}` : `${title} · ${site.name}`;
    const ogImage = image ?? site.defaultImage;
    const ogImageUrl = ogImage ? absolute(site, ogImage.src) : "";
    const v = ctx.version;
    const current = path === "/" ? "/" : "/" + path.split("/")[1];

    return html`<!doctype html>
<html lang="en-IN" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${fullTitle}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">
<meta name="theme-color" content="#0B0A12">
${site.seo.keywords?.length ? html`<meta name="keywords" content="${site.seo.keywords.join(", ")}">` : ""}
${site.seo.googleSiteVerification ? html`<meta name="google-site-verification" content="${site.seo.googleSiteVerification}">` : ""}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${path === "/" ? site.name : title}">
<meta property="og:description" content="${description}">
${ogImageUrl ? html`<meta property="og:image" content="${ogImageUrl}">
${ogImage.width ? html`<meta property="og:image:width" content="${ogImage.width}"><meta property="og:image:height" content="${ogImage.height}">` : ""}
<meta property="og:image:alt" content="${imageAlt || site.name}">` : ""}
<meta name="twitter:card" content="summary_large_image">
${site.seo.twitterHandle ? html`<meta name="twitter:site" content="${site.seo.twitterHandle}">` : ""}
<meta name="twitter:title" content="${path === "/" ? site.name : title}">
<meta name="twitter:description" content="${description}">
${ogImageUrl ? html`<meta name="twitter:image" content="${ogImageUrl}">` : ""}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/instrument-serif-italic.woff2" as="font" type="font/woff2" crossorigin>
${preload}
<link rel="stylesheet" href="/assets/site.css?v=${v}">
<script>document.documentElement.classList.replace("no-js","js");setTimeout(function(){if(!window.__site)document.documentElement.classList.remove("js")},4000)</script>
<script type="module" src="/assets/site.js?v=${v}"></script>
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/media/*"}},{"not":{"href_matches":"/*.*"}}]},"eagerness":"moderate"}]}</script>
${jsonld.filter(Boolean).map(obj => raw(`<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>\n`))}
${site.analytics.ga4MeasurementId ? html`<script async src="https://www.googletagmanager.com/gtag/js?id=${site.analytics.ga4MeasurementId}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config",${raw(JSON.stringify(site.analytics.ga4MeasurementId))});</script>` : ""}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><i></i></div>
${header(ctx, current)}
<main id="main">
${body}
</main>
${footer(ctx)}
${palette()}
${player(ctx)}
<div class="toast" role="status" aria-live="polite" data-toast></div>
</body>
</html>
`;
}

function header(ctx, current) {
    const {site} = ctx.data;
    const items = navItems(ctx.data);
    return html`<header class="nav" data-nav>
  <div class="nav__bar">
    <a class="nav__logo" href="/" aria-label="${site.name}, home"><span class="logo-mark" aria-hidden="true"></span></a>
    <nav class="nav__links" aria-label="Main">
      ${items.map(item => html`<a href="${item.url}"${item.url === current ? raw(' aria-current="page"') : ""}>${item.label}</a>`)}
    </nav>
    <div class="nav__actions">
      <button class="nav__search" type="button" data-search-open aria-label="Search the site">
        ${icon("search", {size: 18})}<kbd class="nav__kbd" data-kbd>Ctrl K</kbd>
      </button>
      ${site.links.pranali ? html`<a class="nav__pranali" href="${site.links.pranali}" target="_blank" rel="noopener">Pranali ${icon("arrow-up-right", {size: 14})}</a>` : ""}
      <a class="btn btn--primary btn--sm nav__join" href="/join" data-magnetic>Join</a>
      <button class="nav__toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="site-menu" aria-label="Open menu">
        <span></span><span></span>
      </button>
    </div>
  </div>
</header>
<div class="menu" id="site-menu" data-menu hidden>
  <nav class="menu__links" aria-label="Mobile">
    <a href="/" style="--i:0"${current === "/" ? raw(' aria-current="page"') : ""}>Home</a>
    ${items.map((item, i) => html`<a href="${item.url}" style="--i:${i + 1}"${item.url === current ? raw(' aria-current="page"') : ""}>${item.label}</a>`)}
    <a href="/join" style="--i:${items.length + 1}">Join Rotaract</a>
  </nav>
  <div class="menu__foot">
    ${site.links.pranali ? html`<a class="btn btn--light" href="${site.links.pranali}" target="_blank" rel="noopener">Log in to Pranali ${icon("arrow-up-right", {size: 16})}</a>` : ""}
    <div class="socials">${socialLinks(site)}</div>
  </div>
</div>`;
}

export function socialLinks(site, size = 18) {
    return site.social.map(s => html`<a class="social" href="${safeUrl(s.url)}" target="_blank" rel="noopener" aria-label="${site.name} on ${s.platform}">${icon(socialIcon(s.platform), {size})}</a>`);
}

function footer(ctx) {
    const {site, resources} = ctx.data;
    const findResource = word => resources.groups.flatMap(g => g.items).find(item => item.title.toLowerCase().includes(word));
    const toolkit = findResource("toolkit");
    const connect = findResource("connect");
    const help = findResource("help");
    const year = new Date().getFullYear();
    return html`<footer class="footer">
  <div class="container">
    <div class="footer__cta" data-reveal>
      <p class="footer__cta-title">Fellowship through service, <em>together.</em></p>
      <a class="btn btn--primary btn--lg" href="/join" data-magnetic>Join Rotaract ${icon("arrow", {size: 18})}</a>
    </div>
    <div class="footer__grid">
      <div class="footer__brand">
        <span class="logo-mark logo-mark--lg" aria-hidden="true"></span>
        <p>${site.tagline}</p>
        <div class="socials">${socialLinks(site)}</div>
      </div>
      <nav class="footer__col" aria-label="Explore">
        <h2>Explore</h2>
        ${navItems(ctx.data).filter(i => i.url !== "/contact").map(item => html`<a href="${item.url}">${item.label}</a>`)}
        <a href="/join">Join Rotaract</a>
      </nav>
      <nav class="footer__col" aria-label="For Rotaractors">
        <h2>For Rotaractors</h2>
        ${site.links.pranali ? html`<a href="${site.links.pranali}" target="_blank" rel="noopener">Pranali login</a>` : ""}
        ${toolkit ? html`<a href="${safeUrl(toolkit.url)}"${linkAttrs(toolkit.url)}>${toolkit.title}</a>` : ""}
        ${connect ? html`<a href="${safeUrl(connect.url)}"${linkAttrs(connect.url)}>${connect.title}</a>` : ""}
        ${help ? html`<a href="${safeUrl(help.url)}"${linkAttrs(help.url)}>${help.title}</a>` : ""}
        ${ctx.data.quiz.length ? html`<a href="/quiz">Rotaract quiz</a>` : ""}
        <a href="/resources">All resources</a>
      </nav>
      <div class="footer__col">
        <h2>Contact</h2>
        ${site.contact.email ? html`<a href="mailto:${site.contact.email}">${site.contact.email}</a>` : ""}
        ${site.contact.phone ? html`<a href="tel:${site.contact.phone.replace(/\s+/g, "")}">${site.contact.phone}</a>` : ""}
        <a href="/contact">Contact page</a>
        ${site.anthem.spotifyUrl ? html`<a href="${safeUrl(site.anthem.spotifyUrl)}" target="_blank" rel="noopener">Anthem on Spotify</a>` : ""}
        ${site.anthem.file ? html`<button class="footer__anthem" type="button" data-anthem-toggle>
          <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span data-anthem-label>Play the anthem</span>
        </button>` : ""}
      </div>
    </div>
    <div class="footer__mega" aria-hidden="true"><span>3142</span></div>
    <div class="footer__bottom">
      <p>© ${year} ${site.name}. ${site.parentOrganization?.name ? html`Part of <a href="${site.parentOrganization.url}" target="_blank" rel="noopener">${site.parentOrganization.name}</a>.` : ""}</p>
      <p>${site.footer?.credit ?? ""}</p>
    </div>
  </div>
</footer>`;
}

function palette() {
    return html`<dialog class="palette" data-palette aria-label="Search the site">
  <div class="palette__box">
    <div class="palette__field">
      ${icon("search", {size: 20})}
      <input type="search" placeholder="Search initiatives, people, resources…" aria-label="Search the site" aria-controls="palette-results" autocomplete="off" spellcheck="false" data-palette-input>
      <button type="button" class="palette__esc" data-palette-close aria-label="Close search">Esc</button>
    </div>
    <div class="palette__results" id="palette-results" role="listbox" aria-label="Results" data-palette-results></div>
    <div class="palette__foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
  </div>
</dialog>`;
}

function player(ctx) {
    const {anthem} = ctx.data.site;
    if (!anthem.file) return "";
    return html`<div class="player" data-player hidden>
  <button class="player__btn" type="button" data-anthem-toggle aria-label="Pause the anthem">
    <span class="player__icon player__icon--play">${icon("play", {size: 16})}</span>
    <span class="player__icon player__icon--pause">${icon("pause", {size: 16})}</span>
  </button>
  <div class="player__meta">
    <strong>${anthem.title}</strong>
    <span>${anthem.subtitle}</span>
    <div class="player__bar" aria-hidden="true"><i data-player-progress></i></div>
  </div>
  <button class="player__close" type="button" data-player-close aria-label="Stop and close the player">${icon("close", {size: 16})}</button>
  <audio data-anthem src="/${anthem.file}" preload="none"></audio>
</div>`;
}
