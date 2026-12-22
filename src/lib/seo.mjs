import {mdText} from "./html.mjs";

const abs = (site, url) => /^https?:/.test(url) ? url : site.url + (url.startsWith("/") ? url : "/" + url);

export function organization(data) {
    const {site} = data;
    return {
        "@context": "https://schema.org",
        "@type": "NGO",
        "@id": `${site.url}/#organization`,
        name: site.name,
        alternateName: [site.nickname, site.shortName].filter(Boolean),
        url: `${site.url}/`,
        logo: `${site.url}/icon-512.png`,
        image: site.defaultImage ? abs(site, site.defaultImage.src) : undefined,
        description: site.description,
        slogan: site.motto,
        email: site.contact.email || undefined,
        telephone: site.contact.phone || undefined,
        sameAs: site.social.map(s => s.url),
        parentOrganization: site.parentOrganization?.name ? {"@type": "Organization", name: site.parentOrganization.name, url: site.parentOrganization.url} : undefined,
        areaServed: site.region.map(name => ({"@type": "City", name})),
        numberOfEmployees: undefined,
    };
}

export function website(data) {
    const {site} = data;
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        url: `${site.url}/`,
        name: site.name,
        alternateName: site.nickname,
        inLanguage: "en-IN",
        publisher: {"@id": `${site.url}/#organization`},
    };
}

export function breadcrumbs(data, items) {
    const {site} = data;
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [{name: "Home", url: "/"}, ...items].map((item, i) => ({
            "@type": "ListItem", position: i + 1, name: item.name, item: abs(site, item.url),
        })),
    };
}

export function faqPage(faqs) {
    if (!faqs.length) return null;
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map(f => ({
            "@type": "Question", name: f.q,
            acceptedAnswer: {"@type": "Answer", text: mdText(f.a)},
        })),
    };
}

export function eventSchema(data, entry) {
    const {site} = data;
    return {
        "@context": "https://schema.org",
        "@type": "Event",
        name: entry.title,
        startDate: entry.startIso,
        endDate: entry.endIso || entry.startIso,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: entry.venue ? {"@type": "Place", name: entry.venue, address: entry.venue} : undefined,
        image: entry.image ? [abs(site, entry.image.src)] : undefined,
        description: entry.summary || entry.initiative?.summary || undefined,
        url: entry.initiative ? abs(site, entry.initiative.url) : `${site.url}/events`,
        organizer: {"@type": "Organization", name: site.name, url: `${site.url}/`},
        offers: entry.registerUrl ? {"@type": "Offer", url: entry.registerUrl, availability: "https://schema.org/InStock"} : undefined,
    };
}

export function personList(data, council) {
    const {site} = data;
    return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${site.name} core team ${council.yearLabel}`,
        itemListElement: council.members.map((m, i) => ({
            "@type": "ListItem", position: i + 1,
            item: {
                "@type": "Person", name: m.name, jobTitle: m.role,
                image: m.photo ? abs(site, m.photo.src) : undefined,
                sameAs: [m.linkedin, m.instagram].filter(Boolean),
                memberOf: {"@id": `${site.url}/#organization`},
            },
        })),
    };
}
