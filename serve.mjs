#!/usr/bin/env node
// Local preview: builds the site, serves dist/ with the same clean URLs as Firebase (/about → about.html),
// and rebuilds + reloads the browser whenever something in content/ or src/ changes.
//   node serve.mjs            http://localhost:3142
//   PORT=8080 node serve.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawn} from "node:child_process";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT) || 3142;
const TYPES = {
    ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8",
    ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
    ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".pdf": "application/pdf",
};
const LIVE = `<script>new EventSource("/__live").onmessage=()=>location.reload()</script>`;
const clients = new Set();

function resolve(urlPath) {
    const clean = decodeURIComponent(urlPath.split("?")[0]).replace(/\/+$/, "") || "/";
    const candidates = clean === "/" ? ["index.html"] : [clean.slice(1), `${clean.slice(1)}.html`, `${clean.slice(1)}/index.html`];
    for (const rel of candidates) {
        const file = path.join(DIST, rel);
        if (!file.startsWith(DIST)) return null;
        if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
    }
    return null;
}

const server = http.createServer((req, res) => {
    if (req.url === "/__live") {
        res.writeHead(200, {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive"});
        res.write(": connected\n\n");
        clients.add(res);
        req.on("close", () => clients.delete(res));
        return;
    }
    try {
        const file = resolve(req.url);
        const status = file ? 200 : 404;
        const target = file ?? path.join(DIST, "404.html");
        const type = TYPES[path.extname(target).toLowerCase()] ?? "application/octet-stream";
        let body = fs.readFileSync(target);
        if (type.startsWith("text/html")) body = Buffer.from(body.toString().replace("</body>", `${LIVE}</body>`));
        res.writeHead(status, {"Content-Type": type, "Cache-Control": "no-store"});
        res.end(body);
    } catch {
        // dist/ is being rebuilt (or a build failed): ask the browser to try again shortly instead of crashing
        res.writeHead(503, {"Content-Type": "text/html; charset=utf-8", "Retry-After": "1", "Cache-Control": "no-store"});
        res.end(`<p style="font:16px system-ui;padding:40px">Rebuilding… this page reloads by itself.</p><script>setTimeout(()=>location.reload(),800)</script>`);
    }
});

// Each build runs in a fresh Node process, so changes to the templates and scripts in src/ are picked up too
// (a module imported once into this process would stay cached).
let timer, building = false, again = false;
function runBuild(done) {
    building = true;
    const child = spawn(process.execPath, [path.join(ROOT, "build.mjs")], {cwd: ROOT, stdio: "inherit"});
    child.on("error", error => console.log(`✗ Could not start the build: ${error.message}`));
    child.on("close", code => {
        building = false;
        if (code !== 0) console.log("  The preview keeps running with the last good build; save again to retry.");
        done?.(code === 0);
        if (again) { again = false; rebuild("more changes"); }
    });
}
function rebuild(reason) {
    clearTimeout(timer);
    timer = setTimeout(() => {
        if (building) { again = true; return; }
        console.log(`\n↻ ${reason}`);
        runBuild(ok => { if (ok) for (const client of clients) client.write("data: reload\n\n"); });
    }, 150);
}

runBuild(ok => { if (!ok) console.log("\nFix the problem above; the preview rebuilds as soon as you save."); });
for (const dir of ["content", "src"]) {
    fs.watch(path.join(ROOT, dir), {recursive: true}, (_, file) => rebuild(`${dir}/${file ?? ""} changed`));
}
server.on("error", error => {
    console.log(error.code === "EADDRINUSE" ? `Port ${PORT} is already in use. Stop the other preview or run with PORT=8080.` : error.message);
    process.exit(1);
});
server.listen(PORT, () => console.log(`\n  Preview: http://localhost:${PORT}\n  Edit anything in content/ and the page reloads by itself. Ctrl+C to stop.\n`));
