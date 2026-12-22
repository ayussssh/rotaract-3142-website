// Dates in content may be typed as DD/MM/YYYY (how the district writes them) or YYYY-MM-DD.
// They are always shown as DD/MM/YYYY.

const pad = n => String(n).padStart(2, "0");
export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const make = (y, m, d) => {
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
    return {y, m, d};
};

export function parseDate(text) {
    const value = String(text ?? "").trim();
    if (!value) return null;
    let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
    if (match) return make(+match[1], +match[2], +match[3]);
    match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
    if (match) return make(+match[3], +match[2], +match[1]);
    return null;
}

export const isoDate = ({y, m, d}) => `${y}-${pad(m)}-${pad(d)}`;
export const dmy = ({y, m, d}) => `${pad(d)}/${pad(m)}/${y}`;
export const dayMonth = ({m, d}) => ({day: pad(d), month: MONTHS_SHORT[m - 1]});

// Always the date in India, also on build servers that run on UTC (en-CA formats as YYYY-MM-DD)
const indiaDate = new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"});
export const today = () => {
    const [y, m, d] = indiaDate.format(new Date()).split("-").map(Number);
    return {y, m, d};
};
export const compareDates = (a, b) => isoDate(a).localeCompare(isoDate(b));

// The Rotary year runs 1 July to 30 June: "2026-27"
export function rotaryYear(date = today()) {
    const start = date.m >= 7 ? date.y : date.y - 1;
    return `${start}-${pad((start + 1) % 100)}`;
}

// "2024-25" → "2024–25" for display; accepts "2024-2025" too
export function normaliseRotaryYear(text) {
    const match = /^(\d{4})\s*[-–/]\s*(\d{2}|\d{4})$/.exec(String(text ?? "").trim());
    if (!match) return null;
    return `${match[1]}-${match[2].slice(-2)}`;
}
export const prettyYear = year => String(year ?? "").replace("-", "–");
