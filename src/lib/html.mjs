// Tiny HTML templating: every interpolated value is escaped unless it is itself a template (or raw()).
// That keeps text typed into content/*.json from ever breaking the page or injecting markup.

const ESCAPES = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"};
export const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ESCAPES[c]);

class Raw {
    constructor(text) { this.text = text; }
    toString() { return this.text; }
}
export const raw = text => new Raw(String(text ?? ""));

const render = value => {
    if (value == null || value === false || value === true) return "";
    if (value instanceof Raw) return value.text;
    if (Array.isArray(value)) return value.map(render).join("");
    return esc(value);
};

export const html = (strings, ...values) => {
    let out = strings[0];
    values.forEach((value, i) => { out += render(value) + strings[i + 1]; });
    return new Raw(out);
};

// Only web, mail, phone, on-site and in-page links survive; anything else (javascript: etc.) becomes "#"
export const safeUrl = url => {
    const value = String(url ?? "").trim();
    if (!value) return "";
    if (/^(https?:|mailto:|tel:)/i.test(value) || /^[/#?]/.test(value)) return value;
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "#";
    return "/" + value.replace(/^\.?\//, "");
};

export const isExternal = url => /^https?:/i.test(url ?? "");

// Attributes for a link that may leave the site
export const linkAttrs = url => isExternal(url) ? raw(' target="_blank" rel="noopener"') : raw("");

// A small Markdown subset for content: **bold**, *italic*, [text](url); blank lines start new paragraphs
export const mdInline = text => {
    let out = esc(text);
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
        const href = safeUrl(url.replace(/&amp;/g, "&"));
        const ext = isExternal(href) ? ' target="_blank" rel="noopener"' : "";
        return `<a href="${esc(href)}"${ext}>${label}</a>`;
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    return raw(out);
};

export const md = value => {
    const paragraphs = (Array.isArray(value) ? value : String(value ?? "").split(/\n\s*\n/))
        .map(p => String(p).trim()).filter(Boolean);
    return raw(paragraphs.map(p => `<p>${mdInline(p)}</p>`).join(""));
};

// Plain text version of the Markdown subset, for meta descriptions and search
export const mdText = value => (Array.isArray(value) ? value.join(" ") : String(value ?? ""))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*?([^*]+)\*\*?/g, "$1").replace(/\s+/g, " ").trim();

export const truncate = (text, max = 158) => {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim();
    if (clean.length <= max) return clean;
    return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
};

export const slugify = text => String(text ?? "").toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
