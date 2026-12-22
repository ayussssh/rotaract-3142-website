// Photos that content/ links from Google Drive are downloaded while the site is built, and the site serves its own
// small copies. Visitors never load anything from Drive, so the pages stay fast even if Drive is slow, and a team
// can keep its photos in Drive instead of adding files to the code.
//
// Google resizes the photo on its side (400, 600, 800 and 1200 px wide), so no image tools are needed here.
// The copies are kept in .cache/drive/<file id>/ and refreshed when they are older than a day.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {imageSize, readDriveCopy} from "./media.mjs";
import {isoDate, today} from "./dates.mjs";

const WIDTHS = [400, 600, 800, 1200];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function download(url) {
    for (let attempt = 0; ; attempt++) {
        let response;
        try {
            response = await fetch(url, {signal: AbortSignal.timeout(30_000)});
        } catch (error) {
            if (attempt < 2) { await sleep(1500 * (attempt + 1)); continue; }
            throw new Error(`could not be downloaded from Google Drive (${error.cause?.code ?? error.name}). Check the internet connection and build again.`);
        }
        const type = response.headers.get("content-type") ?? "";
        if (response.ok && type.startsWith("image/")) return Buffer.from(await response.arrayBuffer());
        if ((response.status === 429 || response.status >= 500) && attempt < 2) { await sleep(3000 * (attempt + 1)); continue; }
        if (response.status === 429 || response.status >= 500) {
            throw new Error(`could not be downloaded: Google Drive answered with error ${response.status}. Build again in a few minutes.`);
        }
        throw new Error(`links to a Google Drive file the website cannot open. In Drive, right-click the photo → Share → under "General access" choose "Anyone with the link", then copy the link again. It must be one photo (JPG, PNG or HEIC), not a folder or a document.`);
    }
}

// Lossless WebP (what Google sends for a PNG) is 4 to 6 times heavier than a JPEG of the same photo.
// It is kept only when the image really has see-through parts, such as a logo.
function lossless(buffer) {
    if (buffer.toString("ascii", 12, 16) !== "VP8L") return null;
    return {alpha: Boolean((buffer.readUInt32LE(21) >> 28) & 1)};
}

async function saveCopy(id, dir) {
    const base = `https://lh3.googleusercontent.com/d/${id}=`;
    const largest = await download(`${base}w${WIDTHS.at(-1)}-rw`);
    const size = imageSize(largest);
    if (!size) throw new Error(`links to a Google Drive file that is not a photo the website can read. Use a JPG, PNG or HEIC photo.`);

    const png = lossless(largest);
    const format = png && !png.alpha ? {suffix: "-rj-l80", ext: "jpg"} : {suffix: "-rw", ext: "webp"};
    // Google never enlarges a photo, so a small original simply gives fewer sizes
    const widths = [...WIDTHS.filter(w => w < size.width), Math.min(size.width, WIDTHS.at(-1))];

    const folder = path.join(dir, id);
    fs.mkdirSync(folder, {recursive: true});
    const variants = [];
    for (const width of widths) {
        const buffer = format.ext === "webp" && width === size.width ? largest : await download(`${base}w${width}${format.suffix}`);
        const actual = imageSize(buffer);
        if (!actual || variants.some(v => v.width === actual.width)) continue;
        const file = `${crypto.createHash("sha1").update(buffer).digest("hex").slice(0, 12)}-${actual.width}.${format.ext}`;
        fs.writeFileSync(path.join(folder, file), buffer);
        variants.push({file, width: actual.width, height: actual.height, bytes: buffer.length});
    }
    // copy.json is written last, so a download cut off halfway never leaves a half-saved photo behind
    const copy = {id, savedOn: isoDate(today()), savedAt: Date.now(), seeThrough: Boolean(png?.alpha), variants};
    fs.writeFileSync(path.join(folder, "copy.json"), JSON.stringify(copy, null, 2));
    for (const name of fs.readdirSync(folder)) {
        if (name !== "copy.json" && !variants.some(v => v.file === name)) fs.rmSync(path.join(folder, name), {force: true});
    }
}

/**
 * Downloads the given Drive file ids (four at a time). Problems are recorded in drive.failures as id → message,
 * and the content check turns them into readable errors (or warnings, when an older copy can still be used).
 */
export async function downloadDrivePhotos(ids, drive) {
    const queue = [...ids];
    const worker = async () => {
        for (let id = queue.shift(); id; id = queue.shift()) {
            try { await saveCopy(id, drive.dir); }
            catch (error) { drive.failures.set(id, error.message); }
        }
    };
    await Promise.all(Array.from({length: Math.min(4, queue.length)}, worker));
    return ids.filter(id => !drive.failures.has(id) && readDriveCopy(drive.dir, id)).length;
}
