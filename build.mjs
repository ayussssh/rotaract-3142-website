#!/usr/bin/env node
// Builds the site into dist/ from content/ (what the team edits) and src/ (code).
//   node build.mjs           build the site
//   node build.mjs --check   only check content/ for mistakes, write nothing
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
import {loadContent} from "./src/lib/content.mjs";
import {downloadDrivePhotos} from "./src/lib/drive.mjs";
import {mdText} from "./src/lib/html.mjs";
import {compareDates, dmy, isoDate, today} from "./src/lib/dates.mjs";
import * as pages from "./src/templates/pages.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.join(ROOT, "content");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "dist");

const color = (code, text) => process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text;
const red = t => color("31", t), yellow = t => color("33", t), green = t => color("32", t), dim = t => color("2", t);

function copyDir(from, to, skip = () => false) {
    if (!fs.existsSync(from)) return 0;
    let count = 0;
    fs.mkdirSync(to, {recursive: true});
    for (const entry of fs.readdirSync(from, {withFileTypes: true})) {
        if (entry.name.startsWith(".") || skip(entry.name)) continue;
        const source = path.join(from, entry.name), target = path.join(to, entry.name);
        if (entry.isDirectory()) count += copyDir(source, target, skip);
        else { fs.copyFileSync(source, target); count++; }
    }
    return count;
}

// BASE_PATH=/repo-name serves the site from a sub-folder (GitHub Pages project sites). Empty on the real domain.
const BASE = (process.env.BASE_PATH || "").replace(/\/+$/, "");

// Prefixes root paths ("/about", "/media/...") with BASE. Full URLs ("https://", "//") are left alone.
function rebase(rel, text) {
    const root = /(^|[\s,])\/(?!\/)/g;
    const css = s => s.replace(/url\((["']?)\/(?!\/)/g, `url($1${BASE}/`);
    if (rel.endsWith(".html")) return css(text)
        .replace(/(\s(?:href|src|data-src|action|poster)=")\/(?!\/)/g, `$1${BASE}/`)
        .replace(/(\s(?:srcset|data-srcset|imagesrcset)=")([^"]*)"/g, (_, attr, list) => `${attr}${list.replace(root, `$1${BASE}/`)}"`);
    if (rel.endsWith(".css")) return css(text);
    if (rel.endsWith(".js")) return text.replace(/(fetch\(["']|href=")\/(?!\/)/g, `$1${BASE}/`);
    if (rel === "search-index.json") return text.replace(/"u":"\/(?!\/)/g, `"u":"${BASE}/`);
    if (rel === "site.webmanifest") return text.replace(/"\/(?!\/)/g, `"${BASE}/`);
    return text;
}

function write(rel, contents) {
    const file = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, BASE ? rebase(rel, String(contents)) : String(contents));
}

function searchIndex(data) {
    const {site, events, team, resources, posts, faqs, quiz, about, clubs, partners} = data;
    const upcoming = events.calendar.filter(e => compareDates(e.end ?? e.start, today()) >= 0);
    const entries = [
        {t: "Home", s: site.tagline, u: "/", y: "Page", g: "Pages", w: 1},
        {t: "About us", s: "Values, thrust areas, avenues and the district anthem", u: "/about", y: "Page", g: "Pages", q: false, k: "values principles ekatra anthem year theme avenues thrust areas"},
        {t: "Initiatives", s: "Flagship events of the district", u: "/events", y: "Page", g: "Pages", q: true, k: "events projects flagship calendar"},
        {t: "Core team", s: team.current ? `${team.current.name} · ${team.current.yearLabel}` : "District council", u: "/team", y: "Page", g: "Pages", q: true, k: "council drr board members leadership"},
        {t: "Resources", s: "Pranali, toolkit, Connect 3142, brand assets", u: "/resources", y: "Page", g: "Pages", k: "downloads drive links documents logo"},
        quiz.length ? {t: "Rotaract quiz", s: `Test your knowledge: ${quiz.length} questions`, u: "/quiz", y: "Page", g: "Pages", k: "quiz test questions trivia knowledge learn"} : null,
        partners.length ? {t: "Our partners", s: "Brands that have backed the district", u: "/partners", y: "Page", g: "Pages", k: "partners sponsors brands sponsorship " + partners.map(p => p.name).join(" ")} : null,
        posts.length ? {t: "Stories", s: "Blogs by our Rotaractors", u: "/blogs", y: "Page", g: "Pages", k: "blogs articles"} : null,
        {t: "Contact", s: site.contact.email, u: "/contact", y: "Page", g: "Pages", q: true, k: "email instagram linkedin reach"},
        {t: "Join Rotaract", s: "Who can join and how", u: "/join", y: "Page", g: "Pages", q: true, k: "membership become member age eligibility faq"},
        clubs.length ? {t: "Find a club", s: `${clubs.length >= 20 ? `${Math.floor(clubs.length / 10) * 10}+` : clubs.length} clubs`, u: "/clubs", y: "Page", g: "Pages", q: true, k: "club directory near me zone"} : null,
        site.links.pranali ? {t: "Log in to Pranali", s: "District reporting portal", u: site.links.pranali, x: true, y: "Resource", g: "Resources", q: true, k: "login report portal", w: 2} : null,
        ...events.flagships.map(e => ({t: e.title, s: [e.fullForm, e.category].filter(Boolean).join(" · "), u: e.url, y: "Initiative", g: "Initiatives", k: `${e.summary} ${mdText(e.description)}`, w: 2})),
        ...upcoming.map(e => ({t: e.title, s: `${dmy(e.start)}${e.venue ? ` · ${e.venue}` : ""}`, u: e.initiative ? e.initiative.url : "/events#calendar", y: "Event", g: "Upcoming", k: e.summary, w: 3})),
        ...(team.current?.members ?? []).map(m => ({t: `${m.prefix} ${m.name}`.trim(), s: m.role, u: "/team", y: "Person", g: "People", k: `${m.name} ${m.group}`})),
        ...team.drrs.map(d => ({t: `${d.prefix} ${d.name}`.trim(), s: `District Rotaract Representative${d.elect ? " Elect" : ""} ${d.yearLabel}`, u: "/team", y: "Person", g: "People", k: "drr"})),
        ...resources.groups.flatMap(g => g.items.map(r => ({
            t: r.title, s: r.text, u: /^https?:/.test(r.url) ? r.url : "/" + r.url.replace(/^\/+/, ""), x: /^https?:/.test(r.url),
            y: "Resource", g: "Resources", k: g.title, q: !!r.featured && /toolkit|connect/i.test(r.title),
        }))),
        ...posts.map(p => ({t: p.title, s: p.author, u: p.url, x: true, y: "Story", g: "Stories", k: p.excerpt})),
        ...faqs.map(f => ({t: f.q, s: mdText(f.a).slice(0, 90), u: "/join#faq", y: "Question", g: "Questions", k: mdText(f.a)})),
        ...about.thrustAreas.map(t => ({t: t.title, s: "Thrust area", u: "/about", y: "Topic", g: "Topics", k: t.text})),
        ...about.avenues.map(a => ({t: a.title, s: "Avenue of service", u: "/about", y: "Topic", g: "Topics", k: a.text})),
        ...clubs.map(c => ({t: c.name, s: [c.zone && `Zone ${c.zone}`, c.area].filter(Boolean).join(" · "), u: "/clubs", y: "Club", g: "Clubs", k: `${c.area ?? ""} ${c.type ?? ""} ${(data.clubZones?.[c.zone]?.places ?? []).join(" ")}`})),
    ];
    return entries.filter(Boolean).map(e => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined && v !== "" && v !== false)));
}

// Shrinks the stylesheet without changing what it means: comments go, runs of whitespace become one space,
// and the spaces around { } ; are dropped. (Spaces around : and , are kept, as some selectors need them.)
function minifyCss(css) {
    return css
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\s+/g, " ")
        .replace(/\s*([{};])\s*/g, "$1")
        .replace(/;}/g, "}")
        .trim() + "\n";
}

export async function build({check = false, quiet = false} = {}) {
    const started = performance.now();
    // Photos linked from Google Drive: the first read lists the ones with no fresh saved copy, those are downloaded,
    // and the content is read again with the copies in place
    const drive = {dir: path.join(ROOT, ".cache", "drive"), needed: new Set(), failures: new Map(), files: new Map()};
    let {report, data} = loadContent(CONTENT, {drive});
    if (drive.needed.size) {
        const count = drive.needed.size;
        if (!quiet) console.log(dim(`  ↓ Saving ${count} photo${count > 1 ? "s" : ""} from Google Drive…`));
        await downloadDrivePhotos([...drive.needed], drive);
        drive.needed.clear();
        drive.files.clear();
        ({report, data} = loadContent(CONTENT, {drive}));
    }

    if (!quiet || report.errors.length) {
        for (const w of report.warnings) console.log(yellow("  ! ") + w);
        for (const e of report.errors) console.log(red("  ✖ ") + e);
    }
    if (report.errors.length) {
        console.log(red(`\n${report.errors.length} problem${report.errors.length > 1 ? "s" : ""} in content/ — nothing was built. Fix ${report.errors.length > 1 ? "them" : "it"} and run again.`));
        return {ok: false};
    }
    if (check) {
        console.log(green(`✓ content/ looks good`) + (report.warnings.length ? yellow(` (${report.warnings.length} warning${report.warnings.length > 1 ? "s" : ""})`) : ""));
        return {ok: true};
    }

    fs.rmSync(OUT, {recursive: true, force: true});
    fs.mkdirSync(OUT, {recursive: true});

    // Assets: CSS and JS are versioned by content hash so browsers can cache them forever
    const css = fs.readFileSync(path.join(SRC, "assets/css/site.css"), "utf8");
    const js = fs.readFileSync(path.join(SRC, "assets/js/site.js"), "utf8");
    const version = crypto.createHash("sha1").update(css + js).digest("hex").slice(0, 10);
    write("assets/site.css", minifyCss(css));
    write("assets/site.js", js);
    copyDir(path.join(SRC, "assets/fonts"), path.join(OUT, "assets/fonts"));
    copyDir(path.join(SRC, "public"), OUT);
    let mediaCount = copyDir(path.join(CONTENT, "media"), path.join(OUT, "media"));
    if (drive.files.size) fs.mkdirSync(path.join(OUT, "media/drive"), {recursive: true});
    for (const [url, file] of drive.files) { fs.copyFileSync(file, path.join(OUT, url)); mediaCount++; }

    const ctx = {data, version};
    const routes = [
        ["/", "index.html", pages.homePage(ctx)],
        ["/about", "about.html", pages.aboutPage(ctx)],
        ["/events", "events.html", pages.eventsPage(ctx)],
        ...data.events.flagships.map(e => [e.url, `${e.url.slice(1)}.html`, pages.eventPage(ctx, e)]),
        ["/team", "team.html", pages.teamPage(ctx)],
        ["/resources", "resources.html", pages.resourcesPage(ctx)],
        data.quiz.length ? ["/quiz", "quiz.html", pages.quizPage(ctx)] : null,
        data.partners.length ? ["/partners", "partners.html", pages.partnersPage(ctx)] : null,
        data.posts.length ? ["/blogs", "blogs.html", pages.blogsPage(ctx)] : null,
        ["/contact", "contact.html", pages.contactPage(ctx)],
        ["/join", "join.html", pages.joinPage(ctx)],
        data.clubs.length ? ["/clubs", "clubs.html", pages.clubsPage(ctx)] : null,
    ].filter(Boolean);
    for (const [, file, html] of routes) write(file, html);
    write("404.html", pages.notFoundPage(ctx));

    // SEO files
    const {site} = data;
    const lastmod = isoDate(today());
    write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([url]) => `  <url><loc>${site.url}${url === "/" ? "/" : url}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}
</urlset>
`);
    write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
    write("site.webmanifest", JSON.stringify({
        name: site.name, short_name: site.shortName || site.name, description: site.tagline,
        start_url: "/", scope: "/", display: "standalone", background_color: "#0b0a12", theme_color: "#0b0a12",
        icons: [
            {src: "/icon-192.png", sizes: "192x192", type: "image/png"},
            {src: "/icon-512.png", sizes: "512x512", type: "image/png"},
            {src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable"},
        ],
    }, null, 2));
    write("search-index.json", JSON.stringify(searchIndex(data)));

    const ms = Math.round(performance.now() - started);
    if (!quiet) {
        console.log(green(`✓ Built ${routes.length + 1} pages`) + dim(` · ${mediaCount} media files · ${ms} ms → dist/`));
        if (report.warnings.length) console.log(yellow(`  ${report.warnings.length} warning${report.warnings.length > 1 ? "s" : ""} above: the site was built, but have a look.`));
    }
    return {ok: true, warnings: report.warnings.length, pages: routes.map(r => r[0])};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const result = await build({check: process.argv.includes("--check")});
    process.exitCode = result.ok ? 0 : 1;
}
