// Rotaract District 3142 — page behaviour. Everything here is an enhancement: the pages work without it.
window.__site = true;

const root = document.documentElement;
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const isTyping = el => el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));
const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* ---------------------------------------------------------------- quiz: a new order on every visit, numbered as shown
   Runs before the cards fade in, so the reorder is never seen. Without JavaScript the order of quiz.json is kept. */
const quizList = $("[data-quiz-shuffle]");
if (quizList) {
    const cards = [...quizList.children];
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    cards.forEach((card, i) => {
        card.style.setProperty("--i", i % 4);
        const num = $(".qcard__num", card);
        if (num) num.textContent = String(i + 1).padStart(2, "0");
        quizList.append(card);
    });
}

/* ---------------------------------------------------------------- reveal on scroll */
const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
    }
}, {rootMargin: "0px 0px -6% 0px", threshold: .06});
const observeReveals = (scope = document) => $$("[data-reveal]:not(.is-in), .footer__mega", scope).forEach(el => revealObserver.observe(el));
observeReveals();

/* ---------------------------------------------------------------- headline word reveal */
function splitWords(el) {
    let index = 0;
    const walk = node => {
        for (const child of [...node.childNodes]) {
            if (child.nodeType === Node.TEXT_NODE) {
                const frag = document.createDocumentFragment();
                for (const part of child.textContent.split(/(\s+)/)) {
                    if (!part) continue;
                    if (/^\s+$/.test(part)) { frag.append(" "); continue; }
                    const span = document.createElement("span");
                    span.className = "w";
                    span.style.setProperty("--w", index++);
                    span.textContent = part;
                    frag.append(span);
                }
                child.replaceWith(frag);
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                walk(child);
            }
        }
    };
    walk(el);
    el.classList.add("is-ready");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-in")));
}
$$("[data-split]").forEach(splitWords);

/* ---------------------------------------------------------------- count-up numbers */
const numberFormat = new Intl.NumberFormat("en-IN");
const compact = n => n >= 1000 ? `${numberFormat.format(Math.round(n / 100) / 10)}k` : numberFormat.format(n);
const countObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        countObserver.unobserve(entry.target);
        const el = entry.target;
        const target = Number(el.dataset.count);
        const {prefix = "", suffix = ""} = el.dataset;
        if (reduceMotion.matches || !Number.isFinite(target)) continue;
        const duration = 1700;
        let start;
        const step = time => {
            start ??= time;
            const t = Math.min((time - start) / duration, 1);
            const eased = 1 - Math.pow(1 - t, 4);
            el.textContent = `${prefix}${compact(Math.round(target * eased))}${suffix}`;
            if (t < 1) requestAnimationFrame(step);
        };
        el.textContent = `${prefix}0${suffix}`;
        requestAnimationFrame(step);
    }
}, {threshold: .6});
$$("[data-count]").forEach(el => countObserver.observe(el));

/* ---------------------------------------------------------------- navigation: hide on scroll down, show on scroll up */
const nav = $("[data-nav]");
const progressBar = $(".progress i");
const supportsScrollTimeline = CSS.supports("animation-timeline: scroll()");
let lastY = scrollY;
let ticking = false;
function onScroll() {
    const y = scrollY;
    if (nav && !root.classList.contains("menu-open")) {
        nav.classList.toggle("is-scrolled", y > 12);
        const goingDown = y > lastY + 4;
        const goingUp = y < lastY - 4;
        if (goingDown && y > 160) nav.classList.add("is-hidden");
        else if (goingUp || y < 160) nav.classList.remove("is-hidden");
    }
    if (progressBar && !supportsScrollTimeline) {
        const max = document.documentElement.scrollHeight - innerHeight;
        progressBar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
    }
    lastY = y;
    ticking = false;
}
addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, {passive: true});
onScroll();
// Keyboard users tabbing into the hidden nav bring it back
nav?.addEventListener("focusin", () => nav.classList.remove("is-hidden"));

/* ---------------------------------------------------------------- mobile menu */
const menu = $("[data-menu]");
const menuToggle = $("[data-menu-toggle]");
function setMenu(open) {
    if (!menu || !menuToggle) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    root.classList.toggle("menu-open", open);
    if (open) {
        nav?.classList.remove("is-hidden");
        menu.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
        setTimeout(() => $("a", menu)?.focus({preventScroll: true}), 350);
    } else {
        menu.classList.remove("is-open");
        setTimeout(() => { if (!menu.classList.contains("is-open")) menu.hidden = true; }, reduceMotion.matches ? 0 : 700);
    }
}
menuToggle?.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
menu?.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });
addEventListener("keydown", event => {
    if (event.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); menuToggle?.focus(); }
});
matchMedia("(min-width: 1141px)").addEventListener("change", e => { if (e.matches) setMenu(false); });

/* ---------------------------------------------------------------- hero stage (initiative carousel) */
const stage = $("[data-stage]");
if (stage) {
    const frames = $$(".stage__frame", stage);
    const caption = $(".stage__caption", stage);
    const bar = $("[data-stage-progress]", stage);
    const ambient = $$("[data-ambient]");
    const DURATION = 6000;
    let index = 0;
    let visible = true;

    stage.style.setProperty("--stage-duration", `${DURATION}ms`);
    const loadFrame = frame => {
        const image = frame && $("img", frame);
        if (!image || !image.dataset.src) return;
        if (image.dataset.srcset) image.srcset = image.dataset.srcset;
        image.src = image.dataset.src;
        delete image.dataset.src;
        delete image.dataset.srcset;
    };
    const smallest = image => image.currentSrc || image.src || image.dataset.src;

    const restartProgress = () => {
        if (!bar) return;
        bar.classList.remove("is-running");
        void bar.offsetWidth;
        if (!reduceMotion.matches && frames.length > 1) bar.classList.add("is-running");
    };

    function go(next) {
        next = (next + frames.length) % frames.length;
        if (next === index) return;
        const current = frames[index];
        const incoming = frames[next];
        loadFrame(incoming);
        frames.forEach(f => f !== current && f.classList.remove("is-leaving"));
        current.classList.remove("is-active");
        current.classList.add("is-leaving");
        current.setAttribute("aria-hidden", "true");
        current.tabIndex = -1;
        incoming.classList.add("is-active");
        incoming.removeAttribute("aria-hidden");
        incoming.removeAttribute("tabindex");
        setTimeout(() => current.classList.remove("is-leaving"), 1250);
        index = next;

        caption?.classList.add("is-swapping");
        setTimeout(() => {
            $("[data-stage-index]", stage).textContent = String(index + 1).padStart(2, "0");
            $("[data-stage-title]", stage).textContent = incoming.dataset.title;
            $("[data-stage-label]", stage).textContent = incoming.dataset.label;
            $("[data-stage-sub]", stage).textContent = incoming.dataset.sub;
            caption?.classList.remove("is-swapping");
        }, 320);

        if (ambient.length === 2) {
            const [on, off] = ambient[0].classList.contains("is-on") ? ambient : [ambient[1], ambient[0]];
            const image = $("img", incoming);
            const url = image && smallest(image);
            if (url) {
                off.style.backgroundImage = `url("${url}")`;
                off.classList.add("is-on");
                on.classList.remove("is-on");
            }
        }
        // Warm up the photo after this one
        setTimeout(() => loadFrame(frames[(index + 1) % frames.length]), 1500);
        restartProgress();
    }

    bar?.addEventListener("animationend", () => go(index + 1));
    $("[data-stage-next]", stage)?.addEventListener("click", () => go(index + 1));
    $("[data-stage-prev]", stage)?.addEventListener("click", () => go(index - 1));
    stage.addEventListener("keydown", event => {
        if (event.key === "ArrowRight") { go(index + 1); event.preventDefault(); }
        if (event.key === "ArrowLeft") { go(index - 1); event.preventDefault(); }
    });

    // Swipe on touch screens
    let touchX = null;
    stage.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, {passive: true});
    stage.addEventListener("touchend", e => {
        if (touchX == null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX = null;
    });

    const setPaused = () => {
        const paused = !visible || document.hidden || stage.matches(":hover") || stage.contains(document.activeElement);
        stage.classList.toggle("is-paused", paused);
    };
    ["pointerenter", "pointerleave", "focusin", "focusout"].forEach(type => stage.addEventListener(type, () => setTimeout(setPaused)));
    document.addEventListener("visibilitychange", setPaused);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; setPaused(); }, {threshold: .2}).observe(stage);

    setTimeout(() => loadFrame(frames[1]), 1200);
    restartProgress();
}

/* ---------------------------------------------------------------- initiatives carousel: a loop that keeps moving
   The strip is moved with a transform (smooth at any speed). The cards are cloned once or more so the loop has no seam.
   It stops at once under the mouse and for keyboard focus; on touch screens a finger on it stops it, a swipe drags it,
   and it moves on again a few seconds after the finger lifts. A small "Paused" tag shows while it is held.
   Off screen, in a hidden tab or while held, the animation loop sleeps. */
for (const rail of $$("[data-rail]")) {
    const viewport = $("[data-rail-viewport]", rail);
    const strip = $("[data-rail-strip]", rail);
    const originals = $$(".ecard", strip);
    const toggle = $("[data-rail-toggle]", rail);
    if (!originals.length) continue;

    const SPEED = 33;                         // px per second (slow enough to look at each photo)
    const HOLD = 2800;                        // ms to wait after a touch before moving again
    let loop = 0, x = 0, speed = 0, velocity = 0, last = 0;
    let playing = !reduceMotion.matches, hovering = false, focused = false, visible = false, running = false;
    let holdUntil = 0, holdTimer = 0, drag = null, tween = null;

    const measure = () => {
        // Clone whole sets until one set plus a screen fits, so the loop never shows a gap
        const setWidth = () => strip.children[originals.length].offsetLeft - originals[0].offsetLeft;
        while (strip.children.length < originals.length * 2 || strip.scrollWidth - (strip.children.length > originals.length ? setWidth() : 0) < viewport.clientWidth * 1.2) {
            for (const card of originals) {
                const copy = card.cloneNode(true);
                copy.removeAttribute("data-reveal");
                copy.classList.add("is-in");
                copy.setAttribute("aria-hidden", "true");
                copy.tabIndex = -1;
                copy.querySelectorAll("[style*=view-transition-name]").forEach(el => el.style.viewTransitionName = "none");
                strip.append(copy);
            }
            if (strip.children.length > originals.length * 6) break;
        }
        loop = setWidth();
    };
    measure();
    viewport.addEventListener("dragstart", e => e.preventDefault());

    const cruising = now => playing && !hovering && !focused && !drag && visible && !document.hidden && now >= holdUntil;
    const held = now => !reduceMotion.matches && (!playing || hovering || focused || !!drag || now < holdUntil);
    const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    const frame = now => {
        const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
        last = now;
        const cruise = cruising(now);
        // Ease up gently; stop quickly, so a hover halts it almost at once
        speed += ((cruise ? SPEED : 0) - speed) * Math.min(1, dt * (cruise ? 2.4 : 12));
        if (drag) { /* x follows the pointer */ }
        else if (tween) {
            const t = Math.min(1, (now - tween.start) / tween.duration);
            x = tween.from + (tween.to - tween.from) * ease(t);
            if (t === 1) tween = null;
        } else if (Math.abs(velocity) > 8) {
            x += velocity * dt;
            velocity *= Math.exp(-dt * 3.4);
        } else {
            velocity = 0;
            x += speed * dt;
        }
        if (loop > 0 && !tween && !drag) x = ((x % loop) + loop) % loop;
        const shown = loop > 0 ? ((x % loop) + loop) % loop : x;
        strip.style.transform = `translate3d(${(-shown).toFixed(2)}px, 0, 0)`;
        rail.classList.toggle("is-held", held(now));
        if (!cruise && !drag && !tween && velocity === 0 && speed < .5) { speed = 0; running = false; return; }
        requestAnimationFrame(frame);
    };
    const wake = () => {
        rail.classList.toggle("is-held", held(performance.now()));
        if (running) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    };
    const holdFor = ms => {
        holdUntil = performance.now() + ms;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(wake, ms + 20);
    };

    // A pause button for keyboard users (it shows only when focused); nothing moves with reduced motion, so it is not needed then
    if (toggle) {
        toggle.hidden = reduceMotion.matches;
        toggle.addEventListener("click", () => {
            playing = !playing;
            toggle.textContent = playing ? "Pause the moving carousel" : "Play the moving carousel";
            wake();
        });
    }

    viewport.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hovering = true; wake(); } });
    viewport.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hovering = false; wake(); } });
    rail.addEventListener("focusin", e => {
        focused = true;
        // Bring a card reached with the keyboard fully into view
        const card = e.target.closest?.(".ecard");
        if (card) {
            const box = card.getBoundingClientRect(), view = viewport.getBoundingClientRect();
            const pad = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
            if (box.left < view.left + pad || box.right > view.right - 20) {
                tween = {from: x, to: x + box.left - view.left - pad, start: performance.now(), duration: reduceMotion.matches ? 1 : 500};
            }
        }
        wake();
    });
    rail.addEventListener("focusout", e => { if (!rail.contains(e.relatedTarget)) { focused = false; wake(); } });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(rail);
    document.addEventListener("visibilitychange", wake);
    addEventListener("resize", () => { measure(); x = ((x % loop) + loop) % loop; wake(); });

    // Drag or swipe sideways; letting go flings it. A drag never counts as a click on a card.
    viewport.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        drag = {startX: e.clientX, startY: e.clientY, from: x, lastX: e.clientX, lastT: performance.now(), moved: false, id: e.pointerId};
        velocity = 0;
        tween = null;
        wake();
    });
    viewport.addEventListener("pointermove", e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.startX;
        if (!drag.moved) {
            if (Math.abs(dx) < 6) return;
            if (Math.abs(e.clientY - drag.startY) > Math.abs(dx)) { drag = null; wake(); return; }  // a vertical swipe scrolls the page
            drag.moved = true;
            rail.classList.add("is-dragging");
            viewport.setPointerCapture(e.pointerId);
        }
        const now = performance.now();
        velocity = -(e.clientX - drag.lastX) / Math.max(1, now - drag.lastT) * 1000 * .8 + velocity * .2;
        drag.lastX = e.clientX; drag.lastT = now;
        x = drag.from - dx;
    });
    const endDrag = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const moved = drag.moved;
        drag = null;
        rail.classList.remove("is-dragging");
        if (e.pointerType !== "mouse") holdFor(HOLD);
        if (moved) {
            velocity = Math.max(-2600, Math.min(2600, velocity));
            const block = ev => { ev.preventDefault(); ev.stopPropagation(); };
            viewport.addEventListener("click", block, {capture: true, once: true});
            setTimeout(() => viewport.removeEventListener("click", block, {capture: true}), 80);
        } else velocity = 0;
        wake();
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
}

/* ---------------------------------------------------------------- book: turn the page
   Clicking the right page (or the arrow, → key, a left swipe) turns it over the spine; the left page turns it back.
   At the last page, "next" riffles the pages back to the start one after another. Until the reader turns a page, the
   top page lifts a little when the book comes into view and its folded corner lifts now and then (see the CSS).
   On phones the pages are a row of cards instead (CSS); there the arrows scroll the row and the count follows it. */
const cardsQuery = matchMedia("(max-width: 640px)");
for (const bookEl of $$("[data-book]")) {
    const spread = $("[data-book-spread]", bookEl);
    const sheets = $$("[data-book-sheet]", bookEl);
    const lastPage = $("[data-book-last]", bookEl);
    const pages = [...sheets, lastPage];                     // the right-hand pages; on phones, the cards
    const prev = $("[data-book-prev]", bookEl);
    const next = $("[data-book-next]", bookEl);
    const count = $("[data-book-current]", bookEl);
    const live = $("[data-book-live]", bookEl);
    const titles = $$(".book__title", bookEl).map(h => h.textContent.trim());
    const total = pages.length;
    const TURN = 950, RIFFLE_GAP = 150;                      // ms: one page turn (as in the CSS) and between riffled pages
    const cards = () => cardsQuery.matches;
    let current = 0, seq = 0, inFlight = 0, used = false, inView = false;
    const timers = new Map();

    const showCount = i => { if (count) count.textContent = String(i + 1).padStart(2, "0"); };
    const render = () => {
        if (prev) prev.disabled = current === 0;
        next?.setAttribute("aria-label", current === total - 1 ? "Back to the first page" : "Next page");
        sheets.forEach((s, k) => s.classList.toggle("is-top", k === current || k === current - 1));
        lastPage.classList.toggle("is-top", current === total - 1);
        if (live) live.textContent = `Page ${current + 1} of ${total}: ${titles[current] ?? ""}`;
    };
    const markUsed = () => { used = true; bookEl.classList.add("is-used"); };

    // While a page is on the side it started from, it lies above the pages that started turning after it; once past the
    // spine it lands on top of them. So in a riffle each page is seen flipping over in turn, in the right order.
    const turn = (sheet, forward) => {
        const k = sheets.indexOf(sheet);
        const quick = reduceMotion.matches;
        if (timers.has(sheet)) { timers.get(sheet).forEach(clearTimeout); inFlight--; }
        const n = ++seq;
        inFlight++;
        sheet.classList.remove("is-peek");
        sheet.classList.add("is-turning");
        sheet.classList.toggle("is-flipped", forward);
        sheet.style.zIndex = 500 - n;
        timers.set(sheet, [
            setTimeout(() => { sheet.style.zIndex = 500 + n; showCount(forward ? k + 1 : k); }, quick ? 0 : TURN / 2),
            setTimeout(() => {
                timers.delete(sheet);
                sheet.classList.remove("is-turning");
                sheet.style.zIndex = sheet.classList.contains("is-flipped") ? 10 + k : 50 - k;
                if (--inFlight === 0) seq = 0;
            }, quick ? 0 : TURN + 80),
        ]);
    };
    const scrollToCard = i => spread.scrollTo({left: pages[i].offsetLeft - pages[0].offsetLeft, behavior: reduceMotion.matches ? "instant" : "smooth"});
    const go = target => {
        target = Math.max(0, Math.min(total - 1, target));
        if (target === current) return;
        markUsed();
        if (cards()) { scrollToCard(target); return; }       // the scroll handler below updates the count
        const forward = target > current;
        const moving = forward ? sheets.slice(current, target) : sheets.slice(target, current).reverse();
        moving.forEach((sheet, i) => setTimeout(() => turn(sheet, forward), i * (reduceMotion.matches ? 0 : RIFFLE_GAP)));
        current = target;
        render();
    };
    const forward = () => go(current === total - 1 ? 0 : current + 1);
    const back = () => go(current - 1);

    next?.addEventListener("click", forward);
    prev?.addEventListener("click", back);
    sheets.forEach(sheet => sheet.addEventListener("click", () => {
        if (cards()) return;
        if (sheet.classList.contains("is-flipped")) back(); else forward();
    }));
    lastPage.addEventListener("click", () => { if (!cards() && current === total - 1) forward(); });
    bookEl.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") { e.preventDefault(); forward(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
    });

    // Swipe the book on touch screens (the cards on phones scroll natively)
    let swipe = null;
    spread.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" && !cards()) swipe = {x: e.clientX, y: e.clientY}; });
    spread.addEventListener("pointerup", e => {
        if (!swipe) return;
        const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            spread.addEventListener("click", ev => ev.stopPropagation(), {capture: true, once: true});
            if (dx < 0) forward(); else back();
        }
    });
    spread.addEventListener("pointercancel", () => { swipe = null; });

    // Cards: the count follows the scroll position
    let ticking = false;
    spread.addEventListener("scroll", () => {
        if (!cards() || ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            const step = pages[1] ? pages[1].offsetLeft - pages[0].offsetLeft : spread.clientWidth;
            const atEnd = spread.scrollLeft >= spread.scrollWidth - spread.clientWidth - 4;
            const i = atEnd ? total - 1 : Math.max(0, Math.min(total - 1, Math.round(spread.scrollLeft / step)));
            if (i === current) return;
            current = i;
            markUsed();
            showCount(i);
            render();
        });
    }, {passive: true});

    // Switching between book and cards (rotating a tablet, resizing): put the pages where the other view left them
    cardsQuery.addEventListener("change", () => {
        if (cards()) { spread.scrollLeft = pages[current].offsetLeft - pages[0].offsetLeft; return; }
        sheets.forEach((s, k) => {
            s.style.transition = "none";
            s.classList.toggle("is-flipped", k < current);
            s.style.zIndex = k < current ? 10 + k : 50 - k;
            s.offsetWidth;
            s.style.transition = "";
        });
    });

    // First time in view: the top page lifts a little and falls back and once more a few seconds later if still untouched
    const peek = () => {
        const top = sheets[current];
        if (used || !inView || cards() || reduceMotion.matches || !top || top.classList.contains("is-turning")) return;
        top.classList.remove("is-peek");
        top.offsetWidth;
        top.classList.add("is-peek");
        setTimeout(() => top.classList.remove("is-peek"), 1600);
    };
    let peeked = false;
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !peeked) { peeked = true; setTimeout(peek, 500); setTimeout(peek, 7000); }
    }, {threshold: .6}).observe(spread);
    render();
}

/* ---------------------------------------------------------------- thrust areas pie (About page)
   Pointing at a slice (after a short pause, so sweeping across does not flicker), focusing it or tapping it slides it out
   and shows its description; it stays chosen until another is. Arrow keys move between slices. */
for (const pie of $$("[data-tpie]")) {
    const slices = $$(".tpie__slice", pie), items = $$(".tpie__item", pie);
    let timer;
    const show = i => {
        clearTimeout(timer);
        slices.forEach((s, k) => { s.classList.toggle("is-active", k === i); s.setAttribute("aria-pressed", String(k === i)); });
        items.forEach((item, k) => item.classList.toggle("is-active", k === i));
    };
    slices.forEach((slice, i) => {
        slice.addEventListener("pointerenter", event => {
            if (event.pointerType !== "mouse") return;
            clearTimeout(timer);
            timer = setTimeout(() => show(i), 70);
        });
        slice.addEventListener("pointerleave", () => clearTimeout(timer));
        slice.addEventListener("focus", () => show(i));
        slice.addEventListener("click", () => show(i));
        slice.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(i); return; }
            const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
            if (!step) return;
            event.preventDefault();
            slices[(i + step + slices.length) % slices.length].focus();
        });
    });
}

/* ---------------------------------------------------------------- filters (initiatives, team, clubs) */
const withTransition = (items, update) => {
    if (!document.startViewTransition || reduceMotion.matches) { update(); return; }
    items.forEach((el, i) => { if (!el.hidden) el.style.viewTransitionName = `flt-${i}`; });
    const transition = document.startViewTransition(() => {
        update();
        items.forEach((el, i) => { el.style.viewTransitionName = el.hidden ? "" : `flt-${i}`; });
    });
    transition.finished.finally(() => items.forEach(el => { el.style.viewTransitionName = ""; }));
};

const clubSearch = $("[data-club-search]");
for (const toolbar of $$("[data-filter]")) {
    const name = toolbar.dataset.filter;
    const list = $(`[data-filter-list="${name}"]`);
    if (!list) continue;
    const items = [...list.children];
    const apply = () => {
        const value = $("[aria-pressed='true']", toolbar)?.dataset.value ?? "";
        const query = clubSearch && name === "zone" ? clubSearch.value.trim().toLowerCase() : "";
        let shown = 0;
        for (const item of items) {
            const match = (!value || item.dataset[name] === value) && (!query || (item.dataset.search ?? "").includes(query));
            item.hidden = !match;
            if (match) { shown++; item.classList.add("is-in"); }
        }
        if (clubSearch) {
            const count = $("[data-club-count]");
            if (count) count.textContent = `${shown} ${shown === 1 ? "club" : "clubs"}`;
            $("[data-club-empty]").hidden = shown > 0;
        }
    };
    toolbar.addEventListener("click", event => {
        const button = event.target.closest("button[data-value]");
        if (!button || button.getAttribute("aria-pressed") === "true") return;
        $$("button", toolbar).forEach(b => b.setAttribute("aria-pressed", String(b === button)));
        withTransition(items, apply);
    });
    if (clubSearch && name === "zone") clubSearch.addEventListener("input", apply);
}
// Club directory: clubs grouped by zone; the zone chips and the search box work together
const clubList = $("[data-clubs]");
if (clubList) {
    const toolbar = $("[data-club-zones]");
    const groups = $$(".czone", clubList).map(group => ({group, cards: $$(".club", group), count: $("[data-zone-count]", group), places: group.dataset.places ?? ""}));
    const hint = $("[data-club-hint]");
    const countEl = $("[data-club-count]");
    const apply = () => {
        const zone = toolbar ? ($("[aria-pressed='true']", toolbar)?.dataset.value ?? "") : "";
        const words = (clubSearch?.value ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
        // A word no club mentions, but a zone covers (e.g. "vashi"), shows that zone's clubs
        const placeWords = words.filter(w => !groups.some(g => g.cards.some(c => (c.dataset.search ?? "").includes(w))) && groups.some(g => g.places.includes(w)));
        const placeZones = groups.filter(g => placeWords.length && placeWords.every(w => g.places.includes(w)));
        let total = 0;
        for (const {group, cards, count, places} of groups) {
            let shown = 0;
            const zoneOk = !zone || group.dataset.zone === zone;
            for (const card of cards) {
                const match = zoneOk && words.every(w => (card.dataset.search ?? "").includes(w) || (placeWords.includes(w) && places.includes(w)));
                card.hidden = !match;
                if (match) shown++;
            }
            group.hidden = shown === 0;
            if (count) count.textContent = `${shown} ${shown === 1 ? "club" : "clubs"}`;
            total += shown;
        }
        countEl.textContent = !zone && !words.length ? countEl.dataset.all : `${total} ${total === 1 ? "club" : "clubs"}`;
        $("[data-club-empty]").hidden = total > 0;
        if (hint) {
            const shownZones = placeZones.filter(g => !g.group.hidden);
            hint.hidden = !shownZones.length;
            if (shownZones.length) {
                const full = words.join(" ");
                const place = (groups.some(g => g.places.includes(full)) ? words : placeWords).map(w => w.replace(/^./, ch => ch.toUpperCase())).join(" ");
                hint.textContent = `No club is named after "${place}", so here are the clubs that cover it: ${shownZones.map(g => `${g.group.dataset.area} (Zone ${g.group.dataset.zone})`).join(" and ")}.`;
            }
        }
    };
    toolbar?.addEventListener("click", event => {
        const button = event.target.closest("button[data-value]");
        if (!button || button.getAttribute("aria-pressed") === "true") return;
        $$("button", toolbar).forEach(b => b.setAttribute("aria-pressed", String(b === button)));
        withTransition(groups.map(g => g.group), apply);
    });
    clubSearch?.addEventListener("input", apply);
}

/* ---------------------------------------------------------------- dates: past events and expired notices disappear on their own */
const today = todayIso();
for (const item of $$("[data-end]")) {
    if (item.dataset.end && item.dataset.end < today) item.remove();
}
for (const list of $$(".cal-list")) {
    if (!list.children.length) list.closest("section")?.remove();
}
for (const notice of $$("[data-announcement]")) {
    if (notice.dataset.until && notice.dataset.until < today) notice.remove();
}

/* ---------------------------------------------------------------- cursor spotlight & magnetic buttons */
if (finePointer.matches && !reduceMotion.matches) {
    document.addEventListener("pointermove", event => {
        const card = event.target.closest?.(".spot");
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }, {passive: true});

    for (const el of $$("[data-magnetic]")) {
        el.addEventListener("pointermove", event => {
            const rect = el.getBoundingClientRect();
            const x = (event.clientX - rect.left - rect.width / 2) * .22;
            const y = (event.clientY - rect.top - rect.height / 2) * .32;
            el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        });
        el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    }
}

/* ---------------------------------------------------------------- team fan: prints that spread out on scroll and can be dragged */
for (const fan of $$("[data-fan]")) {
    const cards = $$(".fan__card", fan);
    const reset = $(".fan__reset", fan);
    const offsets = new Map(cards.map(card => [card, {x: 0, y: 0}]));
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    let top = 200, touched = false;

    // Stacked as the deck comes up the screen, fully fanned out by the time its top reaches the middle.
    // Once someone drags a card the fan stays open, so their arrangement does not shift under them.
    const spread = () => {
        if (touched) return;
        const {top: y} = fan.getBoundingClientRect();
        const start = innerHeight * .98, end = innerHeight * .45;
        const p = clamp((start - y) / (start - end), 0, 1);
        fan.style.setProperty("--p", (1 - (1 - p) ** 3).toFixed(3));
    };
    if (reduceMotion.matches) fan.style.setProperty("--p", "1");
    else {
        let frame = 0;
        const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; spread(); }); };
        new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { addEventListener("scroll", onScroll, {passive: true}); onScroll(); }
            else removeEventListener("scroll", onScroll);
        }).observe(fan);
        // Two frames so the stacked start is painted first and a fan already on screen opens with a transition
        requestAnimationFrame(() => requestAnimationFrame(spread));
    }

    for (const card of cards) {
        card.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;
            const offset = offsets.get(card);
            const startX = event.clientX - offset.x, startY = event.clientY - offset.y;
            // Keep the card inside the deck (with a little give) so it cannot cover the text beside it
            const deck = fan.getBoundingClientRect(), rect = card.getBoundingClientRect();
            const minX = offset.x + deck.left - rect.left - 24, maxX = offset.x + deck.right - rect.right + 24;
            const minY = offset.y + deck.top - rect.top - 24, maxY = offset.y + deck.bottom - rect.bottom + 24;
            let lastX = event.clientX, tilt = 0;

            card.setPointerCapture(event.pointerId);
            card.style.zIndex = ++top;
            card.classList.add("is-dragging");
            fan.classList.remove("is-tidying");
            if (!touched) { touched = true; fan.style.setProperty("--p", "1"); }

            const move = e => {
                offset.x = clamp(e.clientX - startX, minX, maxX);
                offset.y = clamp(e.clientY - startY, minY, maxY);
                tilt = clamp(tilt * .7 + (e.clientX - lastX) * .6, -9, 9);
                lastX = e.clientX;
                card.style.setProperty("--dx", `${offset.x}px`);
                card.style.setProperty("--dy", `${offset.y}px`);
                card.style.setProperty("--tilt", `${tilt.toFixed(1)}deg`);
            };
            const end = () => {
                card.classList.remove("is-dragging");
                card.style.setProperty("--tilt", "0deg");
                card.removeEventListener("pointermove", move);
                card.removeEventListener("pointerup", end);
                card.removeEventListener("pointercancel", end);
                if (offset.x || offset.y) { fan.classList.add("is-moved"); if (reset) reset.hidden = false; }
            };
            card.addEventListener("pointermove", move);
            card.addEventListener("pointerup", end);
            card.addEventListener("pointercancel", end);
        });
    }

    reset?.addEventListener("click", () => {
        fan.classList.add("is-tidying");
        for (const card of cards) {
            offsets.set(card, {x: 0, y: 0});
            card.style.removeProperty("--dx");
            card.style.removeProperty("--dy");
            card.style.zIndex = "";
        }
        reset.hidden = true;
        fan.classList.remove("is-moved");
    });
}

/* ---------------------------------------------------------------- partners: drifting logo strip and the lit logo
   The home strip drifts left on its own (not with reduced motion) and can be swiped or dragged: the push carries on,
   then eases back to the drift. On touch screens the logo nearest the middle is lit up (.is-lit) in full colour. */
const touchScreen = matchMedia("(hover: none)");
// The strip lights the one logo nearest the middle; a grid lights the whole row nearest the middle of the screen,
// since on a two-column phone grid no single tile is in the middle (it would always pick the same column)
const lightNearest = (tiles, axis) => {
    if (!touchScreen.matches) return;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    let best = null, bestD = Infinity;
    const boxes = tiles.map(t => [t, t.getBoundingClientRect()]);
    for (const [, r] of boxes) {
        if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
        const d = axis === "x" ? Math.abs(r.left + r.width / 2 - cx) : Math.abs(r.top + r.height / 2 - cy);
        if (d < bestD) { bestD = d; best = r; }
    }
    for (const [t, r] of boxes) t.classList.toggle("is-lit", !!best && (axis === "x" ? r === best : Math.abs(r.top - best.top) < 4));
};

for (const strip of $$(".pstrip")) {
    const tracks = $$(".pstrip__track", strip);
    const tiles = $$(".plogo", strip);
    const drift = reduceMotion.matches ? 0 : -30;   // px per second: a calm logo wall
    let x = 0, v = drift, width = tracks[0].offsetWidth, last = 0, visible = false, hovering = false, drag = null;
    new ResizeObserver(() => { width = tracks[0].offsetWidth; }).observe(tracks[0]);
    const place = () => {
        if (width) { x %= width; if (x > 0) x -= width; }
        for (const t of tracks) t.style.transform = `translate3d(${x}px,0,0)`;
        lightNearest(tiles, "x");
    };
    const frame = now => {
        const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
        if (!drag) {
            const target = hovering ? 0 : drift;
            v += (target - v) * Math.min(1, dt * 2.2);    // a push slows back down to the drift
            x += v * dt;
        }
        place();
        if (visible) requestAnimationFrame(frame); else last = 0;
    };
    new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(strip);
    if (finePointer.matches) { strip.addEventListener("pointerenter", () => { hovering = true; }); strip.addEventListener("pointerleave", () => { hovering = false; }); }

    strip.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        drag = {x0: e.clientX, y0: e.clientY, start: x, lastX: e.clientX, lastT: e.timeStamp, vel: 0, horizontal: e.pointerType === "mouse"};
        if (drag.horizontal) strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener("pointermove", e => {
        if (!drag) return;
        if (!drag.horizontal) {
            // a mostly sideways move is a swipe of the strip; a mostly up-and-down one scrolls the page
            const dx = Math.abs(e.clientX - drag.x0), dy = Math.abs(e.clientY - drag.y0);
            if (dx < 6 && dy < 6) return;
            if (dy > dx) { drag = null; return; }
            drag.horizontal = true; strip.setPointerCapture(e.pointerId);
        }
        const dt = Math.max(1, e.timeStamp - drag.lastT) / 1000;
        drag.vel = drag.vel * .5 + ((e.clientX - drag.lastX) / dt) * .5;
        drag.lastX = e.clientX; drag.lastT = e.timeStamp;
        x = drag.start + (e.clientX - drag.x0);
    });
    const release = () => { if (drag?.horizontal) v = Math.max(-2400, Math.min(2400, drag.vel)); drag = null; };
    strip.addEventListener("pointerup", release);
    strip.addEventListener("pointercancel", release);
    place();
}

// Partners page: light the tile nearest the middle of the screen as the page scrolls
const logoGrid = $(".plogos");
if (logoGrid) {
    const tiles = $$(".plogo", logoGrid);
    let queued = 0;
    const update = () => { queued = 0; lightNearest(tiles, "xy"); };
    addEventListener("scroll", () => { queued ||= requestAnimationFrame(update); }, {passive: true});
    addEventListener("resize", () => { queued ||= requestAnimationFrame(update); });
    update();
}

/* ---------------------------------------------------------------- toast & copy */
const toastEl = $("[data-toast]");
let toastTimer;
function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2400);
}
document.addEventListener("click", async event => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    try {
        await navigator.clipboard.writeText(button.dataset.copy);
        toast("Copied to clipboard");
    } catch {
        toast(button.dataset.copy);
    }
});

/* ---------------------------------------------------------------- anthem */
const player = $("[data-player]");
const audio = $("[data-anthem]");
if (player && audio) {
    const progress = $("[data-player-progress]", player);
    const sync = () => {
        const playing = !audio.paused && !audio.ended;
        root.classList.toggle("anthem-playing", playing);
        $$("[data-anthem-label]").forEach(label => { label.textContent = playing ? "Pause the anthem" : "Play the anthem"; });
        $$("[data-anthem-toggle]").forEach(button => button.setAttribute("aria-pressed", String(playing)));
        $(".player__btn", player)?.setAttribute("aria-label", playing ? "Pause the anthem" : "Play the anthem");
    };
    const show = () => {
        if (!player.hidden) return;
        player.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => player.classList.add("is-visible")));
    };
    document.addEventListener("click", event => {
        if (!event.target.closest("[data-anthem-toggle]")) return;
        if (audio.paused) {
            show();
            audio.play().catch(() => toast("Could not play the anthem"));
        } else {
            audio.pause();
        }
    });
    $("[data-player-close]", player)?.addEventListener("click", () => {
        audio.pause();
        audio.currentTime = 0;
        player.classList.remove("is-visible");
        setTimeout(() => { player.hidden = true; }, 700);
    });
    ["play", "pause", "ended"].forEach(type => audio.addEventListener(type, sync));
    audio.addEventListener("timeupdate", () => {
        if (progress && audio.duration) progress.style.transform = `scaleX(${(audio.currentTime / audio.duration).toFixed(4)})`;
    });
}

/* ---------------------------------------------------------------- search palette (Ctrl/⌘ K or /) */
const palette = $("[data-palette]");
if (palette) {
    const input = $("[data-palette-input]", palette);
    const results = $("[data-palette-results]", palette);
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    $$("[data-kbd]").forEach(k => { k.textContent = isMac ? "⌘K" : "Ctrl K"; });

    let index = null;
    let matches = [];
    let selected = 0;
    const ICONS = {
        Page: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
        Initiative: '<path d="M12 3c.7 5.2 3.8 8.3 9 9-5.2.7-8.3 3.8-9 9-.7-5.2-3.8-8.3-9-9 5.2-.7 8.3-3.8 9-9z"/>',
        Event: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
        Person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        Resource: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',
        Story: '<path d="M3 5.5c3-1.3 6-1.3 9 .5 3-1.8 6-1.8 9-.5V19c-3-1.3-6-1.3-9 .5-3-1.8-6-1.8-9-.5z"/><path d="M12 6v13.5"/>',
        Question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.3v.1"/>',
        Club: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
        Topic: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    };
    const svg = paths => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const norm = text => String(text ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}\s]/gu, "");
    const escapeHtml = text => String(text ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

    async function loadIndex() {
        if (index) return index;
        try {
            const response = await fetch("/search-index.json");
            index = (await response.json()).map(item => ({...item, nt: norm(item.t), nh: norm(`${item.t} ${item.s ?? ""} ${item.k ?? ""}`)}));
        } catch {
            index = [];
        }
        return index;
    }

    function score(item, terms) {
        let total = item.w ?? 0;
        for (const term of terms) {
            if (item.nt.startsWith(term)) total += 8;
            else if (item.nt.includes(` ${term}`)) total += 5;
            else if (item.nt.includes(term)) total += 3;
            else if (item.nh.includes(term)) total += 1;
            else return 0;
        }
        return total;
    }

    function highlight(title, terms) {
        let html = escapeHtml(title);
        const term = terms.find(t => t.length > 1 && norm(title).includes(t));
        if (!term) return html;
        const at = title.toLowerCase().indexOf(term);
        if (at < 0) return html;
        return escapeHtml(title.slice(0, at)) + "<mark>" + escapeHtml(title.slice(at, at + term.length)) + "</mark>" + escapeHtml(title.slice(at + term.length));
    }

    function render() {
        const query = norm(input.value).trim();
        const terms = query.split(/\s+/).filter(Boolean);
        if (!terms.length) {
            matches = index.filter(item => item.q).map(item => ({...item, g: "Quick links"}));
        } else {
            matches = index.map(item => ({item, s: score(item, terms)})).filter(r => r.s > 0)
                .sort((a, b) => b.s - a.s).slice(0, 12).map(r => r.item);
        }
        selected = 0;
        if (!matches.length) {
            results.innerHTML = `<p class="palette__empty">Nothing found for “${escapeHtml(input.value)}”. Try another word or <a href="/contact">ask us</a>.</p>`;
            input.removeAttribute("aria-activedescendant");
            return;
        }
        let html = "";
        let group = null;
        matches.forEach((item, i) => {
            if (item.g !== group) { group = item.g; html += `<div class="palette__group" role="presentation">${escapeHtml(group)}</div>`; }
            html += `<div class="palette__item" role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === 0}">
              <span class="palette__ic">${svg(ICONS[item.y] ?? ICONS.Page)}</span>
              <span class="palette__text"><span class="palette__title">${highlight(item.t, terms)}</span>${item.s ? `<span class="palette__sub">${escapeHtml(item.s)}</span>` : ""}</span>
              ${item.x ? `<span class="palette__ext">${svg('<path d="M7 17 17 7M8 7h9v9"/>')}</span>` : ""}
            </div>`;
        });
        results.innerHTML = html;
        input.setAttribute("aria-activedescendant", "pal-0");
    }

    function select(i) {
        if (!matches.length) return;
        selected = (i + matches.length) % matches.length;
        $$(".palette__item", results).forEach(el => el.setAttribute("aria-selected", String(Number(el.dataset.i) === selected)));
        const el = $(`#pal-${selected}`, results);
        el?.scrollIntoView({block: "nearest"});
        input.setAttribute("aria-activedescendant", `pal-${selected}`);
    }

    function openResult(i) {
        const item = matches[i];
        if (!item) return;
        palette.close();
        if (item.x) window.open(item.u, "_blank", "noopener");
        else location.href = item.u;
    }

    async function open() {
        if (palette.open) return;
        if (root.classList.contains("menu-open")) setMenu(false);
        palette.showModal();
        input.value = "";
        results.innerHTML = `<p class="palette__empty">Loading…</p>`;
        await loadIndex();
        render();
        input.focus();
    }

    $$("[data-search-open]").forEach(b => b.addEventListener("click", open));
    $("[data-palette-close]", palette)?.addEventListener("click", () => palette.close());
    palette.addEventListener("click", event => { if (event.target === palette) palette.close(); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", event => {
        if (event.key === "ArrowDown") { select(selected + 1); event.preventDefault(); }
        else if (event.key === "ArrowUp") { select(selected - 1); event.preventDefault(); }
        else if (event.key === "Enter") { openResult(selected); event.preventDefault(); }
    });
    results.addEventListener("click", event => {
        const item = event.target.closest(".palette__item");
        if (item) openResult(Number(item.dataset.i));
    });
    results.addEventListener("pointermove", event => {
        const item = event.target.closest(".palette__item");
        if (item && Number(item.dataset.i) !== selected) select(Number(item.dataset.i));
    });
    addEventListener("keydown", event => {
        if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) { event.preventDefault(); open(); }
        else if (event.key === "/" && !isTyping(document.activeElement) && !palette.open) { event.preventDefault(); open(); }
    });
}
