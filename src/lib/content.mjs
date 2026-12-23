import fs from "node:fs";
import path from "node:path";
import {slugify} from "./html.mjs";
import {compareDates, isoDate, normaliseRotaryYear, parseDate, prettyYear, rotaryYear, today} from "./dates.mjs";
import {createImageResolver} from "./media.mjs";
import {ICON_NAMES} from "../templates/icons.mjs";

// Collects every problem so the editor sees them all at once, each with the file and field it is in
export function createReporter() {
    const errors = [], warnings = [];
    return {
        errors, warnings,
        error: (where, message) => errors.push(`${where} ${message}`),
        warn: (where, message) => warnings.push(`${where} ${message}`),
    };
}

// JSON.parse with a readable message: the line, a pointer to the spot and the usual cause
function parseJson(file, text, report) {
    try {
        return JSON.parse(text);
    } catch (error) {
        const rel = path.relative(process.cwd(), file).replace(/\\/g, "/");
        let line, column;
        const lc = /line (\d+) column (\d+)/.exec(error.message);
        const pos = /position (\d+)/.exec(error.message);
        if (lc) { line = +lc[1]; column = +lc[2]; }
        else if (pos) {
            const before = text.slice(0, +pos[1]).split("\n");
            line = before.length; column = before.at(-1).length + 1;
        }
        let frame = "";
        if (line) {
            const lines = text.split("\n");
            for (let n = Math.max(1, line - 2); n <= Math.min(lines.length, line + 1); n++) {
                frame += `\n   ${String(n).padStart(4)} | ${lines[n - 1].replace(/\t/g, "  ")}`;
                if (n === line) frame += `\n        | ${" ".repeat(Math.max(0, column - 1))}^`;
            }
        }
        report.errors.push(`${rel}${line ? ` (line ${line})` : ""} is not valid JSON: ${error.message.split(" in JSON")[0]}.` +
            frame +
            `\n   Usual causes: a missing comma at the end of the line above, a comma after the last item before } or ],` +
            `\n   or quotes that are not plain double quotes (" "). Text must be in "double quotes".`);
        return null;
    }
}

function load(contentDir, name, report, fallback) {
    const file = path.join(contentDir, name);
    if (!fs.existsSync(file)) {
        if (fallback !== undefined) return fallback;
        report.errors.push(`content/${name} is missing.`);
        return null;
    }
    return parseJson(file, fs.readFileSync(file, "utf8"), report) ?? fallback ?? null;
}

const asList = value => Array.isArray(value) ? value : value == null || value === "" ? [] : [value];
const text = value => typeof value === "string" ? value.trim() : value == null ? "" : String(value);
// An initiative's one-sentence summary is a caption on cards and in heroes, so it drops its full stop ("Teaching and
// mentoring children in need"). A summary of two or more sentences keeps its punctuation and so does an ellipsis.
const caption = value => /[.!?]\s/.test(value) || value.endsWith("..") ? value : value.replace(/\.$/, "");

function requireText(obj, key, where, report) {
    const value = text(obj?.[key]);
    if (!value) report.error(where, `needs a "${key}".`);
    return value;
}

function checkIcon(icon, where, report) {
    if (!icon) return "sparkle";
    if (!ICON_NAMES.includes(icon)) {
        report.warn(where, `uses the icon "${icon}", which does not exist. Pick one of: ${ICON_NAMES.join(", ")}.`);
        return "sparkle";
    }
    return icon;
}

// drive: where photos linked from Google Drive are saved (see drive.mjs); without it they load from Drive directly
export function loadContent(contentDir, {drive = null} = {}) {
    const report = createReporter();
    const resolveImage = createImageResolver(contentDir, report, drive);
    const currentYear = rotaryYear();

    const site = load(contentDir, "site.json", report) ?? {};
    const stats = load(contentDir, "stats.json", report, {items: []}) ?? {items: []};
    const events = load(contentDir, "events.json", report, {flagships: [], calendar: []}) ?? {};
    const team = load(contentDir, "team.json", report, {councils: [], drrs: []}) ?? {};
    const about = load(contentDir, "about.json", report, {}) ?? {};
    const resources = load(contentDir, "resources.json", report, {groups: []}) ?? {};
    const blogs = load(contentDir, "blogs.json", report, {posts: []}) ?? {};
    const faq = load(contentDir, "faq.json", report, {items: []}) ?? {};
    const quizFile = load(contentDir, "quiz.json", report, {items: []}) ?? {};
    const clubsFile = load(contentDir, "clubs.json", report, {clubs: []}) ?? {};
    const partnersFile = load(contentDir, "partners.json", report, {partners: []}) ?? {};
    if (report.errors.length) return {report};

    // ---------- site ----------
    requireText(site, "name", "content/site.json:", report);
    site.url = text(site.url).replace(/\/+$/, "");
    if (!/^https:\/\//.test(site.url)) report.error("content/site.json: \"url\"", "must be the full address starting with https://");
    site.social = asList(site.social).filter(s => s?.url);
    site.links ??= {};
    site.contact ??= {};
    site.seo ??= {};
    site.analytics ??= {};
    site.region = asList(site.region);
    site.marquee = asList(site.marquee).map(text).filter(Boolean);
    if (!site.marquee.length) site.marquee = [site.motto, site.nickname].filter(Boolean);
    site.anthem ??= {};
    if (site.anthem.file && !fs.existsSync(path.join(contentDir, site.anthem.file))) {
        report.error("content/site.json: anthem.file", `points to "${site.anthem.file}", which does not exist.`);
    }
    site.defaultImage = resolveImage(site.seo.defaultImage, "content/site.json: seo.defaultImage");

    const announcement = site.announcement ?? {};
    const until = parseDate(announcement.until);
    if (announcement.until && !until) report.error("content/site.json: announcement.until", `"${announcement.until}" is not a date. Use DD/MM/YYYY.`);
    site.announcement = announcement.show && announcement.text && (!until || compareDates(until, today()) >= 0)
        ? {...announcement, untilIso: until ? isoDate(until) : ""} : null;

    // ---------- stats ----------
    stats.items = asList(stats.items).map((item, i) => {
        const where = `content/stats.json: items[${i}]`;
        if (typeof item.value !== "number") report.error(where, `"value" must be a plain number without quotes, like 2000.`);
        requireText(item, "label", where, report);
        return {value: item.value, suffix: text(item.suffix), prefix: text(item.prefix), label: text(item.label)};
    });

    // ---------- events ----------
    const slugs = new Set();
    const flagships = asList(events.flagships).map((event, i) => {
        const where = `content/events.json: flagships[${i}]`;
        const title = requireText(event, "title", where, report);
        const slug = slugify(event.slug || title);
        if (slugs.has(slug)) report.error(where, `has the slug "${slug}", which another initiative already uses. Each needs its own.`);
        slugs.add(slug);
        const image = resolveImage(event.image, `${where} "image"`);
        if (image && !text(event.imageAlt)) report.warn(where, `has a photo but no "imageAlt" (a short description of the photo, read out by screen readers and used by Google).`);
        // The summary sits under the name on the carousel cards; on a phone those fit about 55 characters in three lines
        if (text(event.summary).length > 60) report.warn(where, `has a long "summary" (${text(event.summary).length} characters). It is the line under the name on the cards; keep it under about 55 characters so it is not cut off on phones.`);
        return {
            ...event, slug, title,
            url: `/events/${slug}`,
            category: text(event.category) || "Initiative",
            summary: caption(requireText(event, "summary", where, report)),
            description: asList(event.description).length ? asList(event.description) : [text(event.summary)],
            image, imageAlt: text(event.imageAlt) || title,
            albumUrl: text(event.albumUrl),
            highlightsUrl: text(event.highlightsUrl),
            websiteUrl: text(event.websiteUrl),
            whatsappUrl: text(event.whatsappUrl),
            whatsappNote: text(event.whatsappNote),
            facts: asList(event.facts).filter(f => f?.label && f?.value != null),
            showInHero: event.showInHero !== false && !!image,
        };
    });

    const calendar = asList(events.calendar).map((entry, i) => {
        const where = `content/events.json: calendar[${i}]`;
        const title = requireText(entry, "title", where, report);
        const start = parseDate(entry.date);
        if (!start) report.error(where, `needs a "date" like 18/01/2027 (DD/MM/YYYY). Got "${entry.date ?? ""}".`);
        const end = entry.endDate ? parseDate(entry.endDate) : null;
        if (entry.endDate && !end) report.error(where, `"endDate" "${entry.endDate}" is not a date. Use DD/MM/YYYY.`);
        const initiative = text(entry.initiative) ? flagships.find(f => f.slug === slugify(entry.initiative)) : null;
        if (text(entry.initiative) && !initiative) report.warn(where, `links to the initiative "${entry.initiative}", but no flagship has that slug.`);
        return {
            ...entry, title, start, end, initiative,
            startIso: start ? isoDate(start) : "", endIso: end ? isoDate(end) : "",
            image: resolveImage(entry.image, `${where} "image"`) ?? initiative?.image ?? null,
            summary: text(entry.summary), venue: text(entry.venue), time: text(entry.time),
            registerUrl: text(entry.registerUrl),
        };
    }).filter(e => e.start).sort((a, b) => compareDates(a.start, b.start));

    // ---------- team ----------
    const groups = asList(team.groups).map(text).filter(Boolean);
    // The story next to the photo fan; {count}, {year} and {council} are filled in for the current council
    const intro = {
        title: text(team.intro?.title) || "Led by Rotaractors, *for* Rotaractors",
        text: text(team.intro?.text) || "The {count} Rotaractors of the {year} core team lead the district's clubs, projects and communication.",
    };
    const councils = asList(team.councils).map((council, i) => {
        const where = `content/team.json: councils[${i}]`;
        const year = normaliseRotaryYear(council.year);
        if (!year) report.error(where, `needs a "year" like "2026-27".`);
        const members = asList(council.members).map((member, j) => {
            const mWhere = `${where}.members[${j}]`;
            const name = requireText(member, "name", mWhere, report);
            const group = text(member.group);
            if (group && groups.length && !groups.includes(group)) {
                report.warn(mWhere, `is in the group "${group}", which is not listed in "groups" at the top of team.json, so the filter will not show it.`);
            }
            return {
                ...member, name, group,
                prefix: text(member.prefix),
                role: requireText(member, "role", mWhere, report),
                photo: resolveImage(member.photo, `${mWhere} (${name || "no name"}) "photo"`),
                linkedin: text(member.linkedin), instagram: text(member.instagram), email: text(member.email),
            };
        });
        return {year, yearLabel: prettyYear(year), name: text(council.name), members};
    }).filter(c => c.year).sort((a, b) => b.year.localeCompare(a.year));
    if (councils.length && councils[0].year !== currentYear) {
        report.warn("content/team.json:", `the newest council is ${prettyYear(councils[0].year)}, but the current Rotary year is ${prettyYear(currentYear)}. Add the ${prettyYear(currentYear)} council at the top of "councils"; older councils stay as an archive.`);
    }
    const drrs = asList(team.drrs).map((drr, i) => {
        const year = normaliseRotaryYear(drr.year);
        if (!year) report.error(`content/team.json: drrs[${i}]`, `needs a "year" like "2026-27".`);
        // current: this Rotary year's DRR; elect: a DRR for a year that has not started yet
        return {...drr, year, yearLabel: prettyYear(year), name: text(drr.name), prefix: text(drr.prefix),
            current: year === currentYear, elect: Boolean(year) && year > currentYear};
    }).filter(d => d.year && d.name).sort((a, b) => b.year.localeCompare(a.year));
    if (drrs.length && !drrs.some(d => d.current)) {
        report.warn("content/team.json:", `"drrs" has no DRR for ${prettyYear(currentYear)}. Add one (newest years go at the top).`);
    }

    // ---------- about ----------
    // Pillars and thrust areas are pages of a book on the home page, so each text has to fit on one page
    const bookPage = (list, key) => asList(list).map((item, i) => {
        const where = `content/about.json: ${key}[${i}]`;
        if (text(item.text).split(/\s+/).length > 34) report.warn(where, `has a long "text" (${text(item.text).split(/\s+/).length} words). It is a page of the book on the home page; keep it under about 30 words so it fits.`);
        return {...item, icon: checkIcon(item.icon, where, report)};
    });
    about.pillars = bookPage(about.pillars, "pillars");
    about.thrustAreas = bookPage(about.thrustAreas, "thrustAreas");
    about.avenues = asList(about.avenues).map((item, i) => {
        const where = `content/about.json: avenues[${i}]`;
        return {
            ...item, title: requireText(item, "title", where, report), text: text(item.text),
            icon: checkIcon(item.icon, where, report),
            image: resolveImage(item.image, `${where} "image"`),
        };
    });
    about.values = asList(about.values);
    about.valuesImageResolved = resolveImage(about.valuesImage, "content/about.json: valuesImage");
    about.yearThemes = asList(about.yearThemes).map((theme, i) => ({
        ...theme, year: normaliseRotaryYear(theme.year),
        yearLabel: prettyYear(normaliseRotaryYear(theme.year)),
        imageResolved: resolveImage(theme.image, `content/about.json: yearThemes[${i}] "image"`),
    })).filter(t => t.year && t.title).sort((a, b) => b.year.localeCompare(a.year));
    if (about.yearThemes.length && about.yearThemes[0].year !== currentYear) {
        report.warn("content/about.json:", `the newest year theme is for ${about.yearThemes[0].yearLabel}. Add the ${prettyYear(currentYear)} theme at the top of "yearThemes".`);
    }

    // ---------- resources ----------
    resources.groups = asList(resources.groups).map((group, i) => ({
        ...group,
        items: asList(group.items).map((item, j) => {
            const where = `content/resources.json: groups[${i}].items[${j}]`;
            requireText(item, "title", where, report);
            requireText(item, "url", where, report);
            return {...item, icon: checkIcon(item.icon, where, report)};
        }),
    }));

    // ---------- blogs ----------
    const posts = asList(blogs.posts).map((post, i) => {
        const where = `content/blogs.json: posts[${i}]`;
        const date = post.date ? parseDate(post.date) : null;
        if (post.date && !date) report.error(where, `"date" "${post.date}" is not a date. Use DD/MM/YYYY.`);
        return {
            ...post, title: requireText(post, "title", where, report), url: requireText(post, "url", where, report),
            image: resolveImage(post.image, `${where} "image"`), date,
            dateIso: date ? isoDate(date) : "",
        };
    });

    // ---------- faq, quiz, clubs, partners ----------
    const faqs = asList(faq.items).filter(item => item?.q && item?.a);
    const quiz = asList(quizFile.items).map((item, i) => {
        const where = `content/quiz.json: items[${i}]`;
        return {q: requireText(item, "q", where, report), a: requireText(item, "a", where, report), fact: text(item?.fact), topic: text(item?.topic)};
    });
    if (!quiz.length && resources.groups.some(g => g.items.some(item => /^\/?quiz\/?$/.test(text(item.url))))) {
        report.warn("content/resources.json:", "links to /quiz, but content/quiz.json has no questions, so that page is not built.");
    }
    const clubs = asList(clubsFile.clubs).map((club, i) => ({
        ...club,
        name: requireText(club, "name", `content/clubs.json: clubs[${i}]`, report),
        zone: club.zone == null ? "" : String(club.zone),
    })).sort((a, b) => a.name.localeCompare(b.name));
    const clubZones = Object.fromEntries(Object.entries(clubsFile.zones && typeof clubsFile.zones === "object" ? clubsFile.zones : {})
        .map(([zone, value]) => [String(zone), typeof value === "string" ? {name: value, places: []} : {name: text(value?.name), places: asList(value?.places).map(text).filter(Boolean)}]));
    const partners = asList(partnersFile.partners).map((partner, i) => ({
        ...partner,
        name: requireText(partner, "name", `content/partners.json: partners[${i}]`, report),
        logo: resolveImage(partner.logo, `content/partners.json: partners[${i}] "logo"`),
    }));

    return {
        report,
        data: {
            site, stats, about, resources, faqs, quiz, clubs, clubZones, partners, posts,
            events: {flagships, calendar},
            team: {groups, intro, councils, drrs, current: councils[0] ?? null},
            currentYear,
        },
    };
}
