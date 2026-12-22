import fs from "node:fs";
import path from "node:path";
import {esc, raw} from "./html.mjs";
import {dmy, parseDate} from "./dates.mjs";

// Reads width and height from the file header of a PNG, JPEG or WebP (a file path or the bytes), without any image library
export function imageSize(file) {
    let buf;
    try { buf = Buffer.isBuffer(file) ? file : fs.readFileSync(file); } catch { return null; }
    if (buf.length < 30) return null;
    // PNG
    if (buf.readUInt32BE(0) === 0x89504e47) return {width: buf.readUInt32BE(16), height: buf.readUInt32BE(20)};
    // WebP
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
        const chunk = buf.toString("ascii", 12, 16);
        if (chunk === "VP8 ") return {width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff};
        if (chunk === "VP8L") {
            const b = buf.subarray(21, 25);
            return {
                width: 1 + (((b[1] & 0x3f) << 8) | b[0]),
                height: 1 + (((b[3] & 0x0f) << 10) | (b[2] << 2) | ((b[1] & 0xc0) >> 6)),
            };
        }
        if (chunk === "VP8X") return {width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3)};
        return null;
    }
    // JPEG: walk the markers to the first start-of-frame
    if (buf[0] === 0xff && buf[1] === 0xd8) {
        let i = 2;
        while (i < buf.length - 9) {
            if (buf[i] !== 0xff) { i++; continue; }
            const marker = buf[i + 1];
            if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
                return {width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5)};
            }
            i += 2 + buf.readUInt16BE(i + 2);
        }
    }
    return null;
}

// Google Drive share links → the file id
export function driveFileId(url) {
    const text = String(url ?? "");
    if (!/drive\.google\.com|docs\.google\.com/.test(text)) return null;
    const match = /\/file\/d\/([\w-]{20,})/.exec(text) || /[?&]id=([\w-]{20,})/.exec(text);
    return match ? match[1] : null;
}
export const isDriveFolder = url => /drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(String(url ?? ""));

// The saved copy of a Drive photo (see drive.mjs), or null when it has not been downloaded yet
export function readDriveCopy(dir, id) {
    try { return JSON.parse(fs.readFileSync(path.join(dir, id, "copy.json"), "utf8")); } catch { return null; }
}
const DRIVE_REFRESH = 20 * 60 * 60 * 1000;

const srcsetOf = variants => variants.map(v => `${v.url} ${v.width}w`).join(", ");

/**
 * Turns an image value from content into something the templates can render.
 * Accepts a path inside content/ (media/team/name.webp), a Google Drive share link, or any https:// image URL.
 * For a local file, siblings named name-400.webp / name-600.webp / name-800.webp / name-1200.webp become a responsive
 * srcset automatically, so each screen downloads the smallest copy that still looks sharp.
 * Drive photos are served from the copies the build saved (drive = {dir, needed, failures, files}): an id with no
 * fresh copy goes into drive.needed, the build downloads those and reads the content again.
 */
export function createImageResolver(contentDir, report, drive = null) {
    const cache = new Map();
    return function resolveImage(value, where) {
        const src = String(value ?? "").trim();
        if (!src) return null;
        if (cache.has(src)) return cache.get(src);
        let result = null;

        const driveId = driveFileId(src);
        if (driveId && drive) {
            const copy = readDriveCopy(drive.dir, driveId);
            const failure = drive.failures.get(driveId);
            if (!copy || Date.now() - copy.savedAt > DRIVE_REFRESH) drive.needed.add(driveId);
            if (copy?.variants?.length) {
                if (failure) report.warn(where, `${failure} (The copy saved on ${dmy(parseDate(copy.savedOn))} was used.)`);
                if (copy.seeThrough && copy.variants.at(-1).bytes > 400 * 1024) {
                    report.warn(where, `is a PNG with a see-through background, which makes a heavy photo (${Math.round(copy.variants.at(-1).bytes / 1024)} KB). Upload it as a JPG instead.`);
                }
                const variants = copy.variants.map(v => ({...v, url: `/media/drive/${v.file}`}));
                for (const v of variants) drive.files.set(v.url, path.join(drive.dir, driveId, v.file));
                const main = variants.at(-1);
                result = {src: main.url, srcset: variants.length > 1 ? srcsetOf(variants) : "", width: main.width, height: main.height, remote: false};
            } else if (failure) {
                report.error(where, failure);
            }
        } else if (driveId) {
            const base = `https://lh3.googleusercontent.com/d/${driveId}`;
            result = {src: `${base}=w1200`, srcset: `${base}=w800 800w, ${base}=w1200 1200w`, remote: true};
        } else if (isDriveFolder(src)) {
            report.error(where, `is a Google Drive folder link. Use a link to a single image file instead (right-click the photo in Drive → Share → Copy link).`);
        } else if (/^https?:\/\//i.test(src)) {
            result = {src, remote: true};
        } else {
            const rel = src.replace(/^\/+/, "").replace(/^content\//, "");
            const file = path.join(contentDir, rel);
            if (!fs.existsSync(file)) {
                report.error(where, `points to "${rel}", but there is no such file in content/. Check the spelling and the folder.`);
            } else {
                const size = imageSize(file);
                const bytes = fs.statSync(file).size;
                if (bytes > 600 * 1024) {
                    report.warn(where, `"${rel}" is ${(bytes / 1024 / 1024).toFixed(1)} MB. Compress it to under 400 KB (for example at squoosh.app, as WebP) so pages stay fast.`);
                }
                const ext = path.extname(rel);
                const stem = rel.slice(0, -ext.length);
                const variants = [];
                for (const width of [400, 600, 800, 1200]) {
                    const variant = `${stem}-${width}${ext}`;
                    const variantSize = fs.existsSync(path.join(contentDir, variant)) && imageSize(path.join(contentDir, variant));
                    if (variantSize) variants.push({url: "/" + variant, width: variantSize.width});
                }
                if (size && variants.length) variants.push({url: "/" + rel, width: size.width});
                result = {
                    src: "/" + rel,
                    srcset: variants.length ? srcsetOf(variants.sort((a, b) => a.width - b.width)) : "",
                    width: size?.width, height: size?.height, remote: false,
                };
            }
        }
        cache.set(src, result);
        return result;
    };
}

// <img> markup. Images always sit inside a box with a fixed aspect ratio, so layout never shifts while they load.
// defer: the browser does not fetch it until the page script copies data-src across (used for carousel slides not yet shown)
export function img(image, {alt = "", sizes = "100vw", eager = false, defer = false, className = "", style = ""} = {}) {
    if (!image) return raw("");
    const p = defer ? "data-" : "";
    const parts = [
        `<img ${p}src="${esc(image.src)}"`,
        image.srcset ? ` ${p}srcset="${esc(image.srcset)}" sizes="${esc(sizes)}"` : "",
        image.width ? ` width="${image.width}" height="${image.height}"` : "",
        ` alt="${esc(alt)}"`,
        eager ? ` fetchpriority="high"` : ` loading="lazy"`,
        ` decoding="async"`,
        className ? ` class="${esc(className)}"` : "",
        style ? ` style="${esc(style)}"` : "",
        ">",
    ];
    return raw(parts.join(""));
}
