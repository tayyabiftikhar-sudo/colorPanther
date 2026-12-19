/* Color Panther v2: theme, menu, scroll effects, Calendly, contact form */
(function () {
    "use strict";
    var d = document, de = d.documentElement;
    de.dataset.ready = "1";
    var $ = function (s, c) { return (c || d).querySelector(s) };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)) };
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)) };
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---- theme toggle ---- */
    var tg = $("#tg");
    function syncTheme() {
        var dark = de.getAttribute("data-theme") === "dark";
        if (tg) { tg.setAttribute("aria-pressed", String(dark)); tg.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme") }
    }
    if (tg) tg.addEventListener("click", function () {
        var dark = de.getAttribute("data-theme") === "dark";
        if (dark) de.removeAttribute("data-theme"); else de.setAttribute("data-theme", "dark");
        try { localStorage.setItem("cp-theme", dark ? "light" : "dark") } catch (e) { }
        syncTheme();
    });
    syncTheme();

    /* ---- mobile menu ---- */
    var mb = $("#mb"), mp = $("#mp");
    var hd = $("header");
    function hdr() { if (hd) hd.classList.toggle("solid", window.scrollY > 24 || (mp && mp.classList.contains("open"))) }
    function menu(open) { mp.classList.toggle("open", open); mb.setAttribute("aria-expanded", String(open)); mb.textContent = open ? "Close" : "Menu"; hdr() }
    if (mb && mp) {
        mb.addEventListener("click", function () { menu(!mp.classList.contains("open")) });
        $$("a", mp).forEach(function (a) { a.addEventListener("click", function () { menu(false) }) });
    }

    /* ---- split headlines into words ---- */
    function split(el) {
        var i = 0;
        (function walk(n) {
            Array.prototype.slice.call(n.childNodes).forEach(function (c) {
                if (c.nodeType === 3) {
                    var frag = d.createDocumentFragment();
                    c.textContent.split(/(\s+)/).forEach(function (t) {
                        if (!t) return;
                        if (/^\s+$/.test(t)) { frag.appendChild(d.createTextNode(" ")); return }
                        var w = d.createElement("span"), s = d.createElement("i");
                        w.className = "w"; s.textContent = t; s.style.setProperty("--i", i++);
                        w.appendChild(s); frag.appendChild(w);
                    });
                    n.replaceChild(frag, c);
                } else if (c.nodeType === 1 && !c.hasAttribute("data-keep")) walk(c);
            });
        })(el);
    }
    $$("[data-split]").forEach(split);

    /* ---- reveal on scroll ---- */
    var rvs = $$(".rv, [data-split]");
    if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target) } });
        }, { rootMargin: "0px 0px -8% 0px", threshold: .12 });
        setTimeout(function () { rvs.forEach(function (el) { io.observe(el) }) }, de.classList.contains("cp-in") ? 260 : 0);
    } else rvs.forEach(function (el) { el.classList.add("in") });

    /* ---- page curtain: drops when you leave, lifts when the next page is ready ---- */
    var lift = function () { de.classList.remove("cp-in") };
    if (de.classList.contains("cp-in")) setTimeout(lift, 80);
    window.addEventListener("pageshow", function (e) { if (e.persisted) de.classList.remove("cp-out", "cp-in") });
    var norm = function (p) { return p.replace(/index\.html$/, "") };
    d.addEventListener("click", function (e) {
        if (reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest("a[href]");
        if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
        var u; try { u = new URL(a.href, location.href) } catch (x) { return }
        if (u.protocol !== location.protocol || u.host !== location.host) return;
        if (norm(u.pathname) === norm(location.pathname) && u.search === location.search) return;
        e.preventDefault();
        try { sessionStorage.setItem("cp-go", "1") } catch (x) { }
        de.classList.add("cp-out");
        setTimeout(function () { location.href = a.href }, 420);
    });

    /* ---- dock on small screens: a "sections" button opens the page's section list ---- */
    var dk = $(".dock"), dcur = null;
    if (dk) {
        var ditems = $$("a[data-s]", dk);
        if (ditems.length > 1) {
            var more = d.createElement("button"), sheet = d.createElement("div"), dcta = $(".dock__cta", dk);
            more.type = "button"; more.className = "dock__more"; more.setAttribute("aria-expanded", "false"); more.setAttribute("aria-controls", "dock-sheet");
            more.innerHTML = '<span data-cur>Sections</span><i aria-hidden="true"></i>';
            sheet.className = "dock__sheet"; sheet.id = "dock-sheet"; sheet.hidden = true;
            ditems.forEach(function (a) { sheet.appendChild(a.cloneNode(true)) });
            dk.insertBefore(more, dcta); dk.appendChild(sheet);
            dcur = $("[data-cur]", more);
            var dopen = function (o) { sheet.hidden = !o; more.setAttribute("aria-expanded", String(o)) };
            more.addEventListener("click", function (e) { e.stopPropagation(); dopen(sheet.hidden) });
            sheet.addEventListener("click", function (e) { if (e.target.closest("a")) dopen(false) });
            d.addEventListener("click", function (e) { if (!sheet.hidden && !dk.contains(e.target)) dopen(false) });
            d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) { dopen(false); more.focus() } });
        }
    }

    
    /* ---- logo marquee: enough copies that the loop never shows a gap or snaps, at any screen width ---- */
    var lrow = $(".lrow");
    if (lrow) {
        var lbase = $(".lgrp", lrow), lorig = lbase.cloneNode(true), lw = 0;
        var lfit = function () {
            var gw = lbase.getBoundingClientRect().width;
            if (!gw) return;
            var half = Math.max(1, Math.ceil(window.innerWidth * 1.05 / gw));
            if (half === lw) return;
            lw = half;
            $$(".lgrp", lrow).forEach(function (g, i) { if (i > 0) g.remove() });
            for (var i = 1; i < half * 2; i++) {
                var c = lorig.cloneNode(true); c.setAttribute("aria-hidden", "true");
                $$("img", c).forEach(function (m) { m.alt = "" });
                lrow.appendChild(c);
            }
            lrow.style.animationDuration = Math.round(gw * half / 32) + "s";
        };
        lfit();
        var lt; window.addEventListener("resize", function () { clearTimeout(lt); lt = setTimeout(lfit, 200) });
    }

    /* ---- the loop: a product box travels each stop of the cycle ---- */
    var lp = $("#lp");
    if (lp) {
        var lbox = $("#lp-box"), lst = $$(".lp__stop", lp), llb = $$(".lp__l", lp), lln = $$(".lp__lines li", lp), lsg = $$(".lp__seg i", lp), lpp = $("#lp-pp");
        var NS = lst.length, LT = NS * 2500, lt = 0, llast = 0, lrun = false, lpaused = reduce, lvis = false, lraf, lcur = -1;
        var lease = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 };
        var lstep = function (a) {
            lcur = a; lp.setAttribute("data-step", a);
            [lst, llb, lln, lsg].forEach(function (g) { g.forEach(function (el, i) { el.classList.toggle("on", i === a) }) });
            llb.forEach(function (b, i) { b.setAttribute("aria-current", i === a ? "step" : "false") });
        };
        var ldraw = function () {
            var q = lt / LT * NS, sg = Math.floor(q) % NS, f = q - Math.floor(q), th = (sg + lease(f)) * 2 * Math.PI / NS;
            lbox.setAttribute("transform", "translate(" + (200 + 170 * Math.sin(th)).toFixed(2) + " " + (200 - 170 * Math.cos(th)).toFixed(2) + ")");
            var a = (f < .5 ? sg : sg + 1) % NS; if (a !== lcur) lstep(a);
        };
        var lframe = function (ts) { if (!lrun) return; if (llast) lt = (lt + Math.min(ts - llast, 100)) % LT; llast = ts; ldraw(); lraf = requestAnimationFrame(lframe) };
        var lplay = function () { if (lrun || lpaused || !lvis) return; lrun = true; llast = 0; lraf = requestAnimationFrame(lframe) };
        var lstop = function () { lrun = false; cancelAnimationFrame(lraf) };
        var lpset = function (p) {
            lpaused = p; lpp.setAttribute("aria-pressed", String(p)); lpp.setAttribute("aria-label", p ? "Play animation" : "Pause animation");
            if (p) lstop(); else lplay();
        };
        lpp.addEventListener("click", function () { lpset(!lpaused) });
        llb.forEach(function (b, i) { b.addEventListener("click", function () { lt = i * LT / NS; lpset(true); ldraw() }) });
        lpp.setAttribute("aria-pressed", String(lpaused)); if (lpaused) lpp.setAttribute("aria-label", "Play animation");
        ldraw();
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (es) { lvis = es[0].isIntersecting; if (lvis) lplay(); else lstop() }, { threshold: .35 }).observe(lp);
        } else { lvis = true; lplay() }
    }

    /* ---- service details: show or hide the short list under a card ---- */
    $$(".pd").forEach(function (b) {
        var t = $("span", b);
        b.addEventListener("click", function () {
            var open = b.getAttribute("aria-expanded") !== "true";
            b.setAttribute("aria-expanded", open ? "true" : "false");
            t.textContent = open ? "Hide details" : "Show details";
        });
    });

    /* ---- at a glance: the big type slides behind the cards ---- */
    var slides = $$("[data-slide]");
    var slTick = function (vh) {
        if (reduce) return;
        slides.forEach(function (el) {
            var r = el.parentNode.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height), 0, 1);
            el.style.transform = "translate3d(" + Math.round(window.innerWidth * .06 - p * Math.max(0, el.scrollWidth - window.innerWidth * .55)) + "px,0,0)";
        });
    };

    /* ---- faq: open and close with a gentle height animation ---- */
    $$(".faq details").forEach(function (dt) {
        var sm = $("summary", dt);
        sm.addEventListener("click", function (e) {
            if (reduce || !dt.animate) return;
            e.preventDefault();
            if (dt._a) dt._a.cancel();
            var open = dt._o === undefined ? !dt.open : !dt._o, from = dt.offsetHeight, to;
            dt._o = open;
            if (open) { dt.open = true; dt.style.height = "auto"; to = dt.offsetHeight }
            else to = sm.offsetHeight + (dt.offsetHeight - dt.clientHeight);
            dt.style.overflow = "hidden";
            var a = dt._a = dt.animate({ height: [from + "px", to + "px"] }, { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
            a.onfinish = a.oncancel = function () { if (dt._a !== a) return; dt._a = null; dt._o = undefined; dt.style.height = dt.style.overflow = ""; if (!open) dt.open = false };
        });
    });

    /* ---- scroll-driven: progress bar, dock, sliding type, process path ---- */
    var bar = $("#bar"), links = $$(".dock a[data-s]"), secs = links.map(function (a) { return d.getElementById(a.getAttribute("data-s")) });
    var path = $("#path"), pg = path && $(".p1", path), nodes = path ? $$(".path__t > li .n", path) : [], pts = [], cum = [];
    var tl = $$(".path__t > li"), ticking = false, hb = $(".hero__box"), ft = $("footer");
    function tick() {
        ticking = false;
        var y = window.scrollY, vh = window.innerHeight, h = de.scrollHeight - vh;
        if (bar) bar.style.transform = "scaleX(" + (h > 0 ? clamp(y / h, 0, 1) : 0) + ")";
        d.body.classList.toggle("dockon", y > (hb ? hb.offsetHeight - 90 : 480));
        d.body.classList.toggle("dockoff", !!ft && ft.getBoundingClientRect().top < vh - 70);
        hdr();
        d.body.classList.toggle("scrolled", y > 40);

        var cur = "";
        links.forEach(function (a, i) { var s = secs[i]; if (s && s.getBoundingClientRect().top <= vh * .4) cur = a.getAttribute("data-s") });
        links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-s") === cur) });
        if (dcur) dcur.textContent = cur ? $("a[data-s=" + cur + "]", dk).textContent : "Sections";

        slTick(vh);

        if (path && pg && pts.length) {
            var pr = path.getBoundingClientRect(), ry = vh * .65 - pr.top, k = 0;
            while (k < pts.length - 2 && ry > pts[k + 1][1]) k++;
            var sy = pts[k + 1][1] - pts[k][1], t = ry <= pts[0][1] ? 0 : clamp((ry - pts[k][1]) / (sy || 1), 0, 1);
            var tot = cum[cum.length - 1] || 1, p2 = ry <= pts[0][1] ? 0 : (cum[k] + t * (cum[k + 1] - cum[k])) / tot;
            pg.style.strokeDashoffset = (1 - clamp(p2, 0, 1)).toFixed(4);
            nodes.forEach(function (n) { var li = n.parentNode, on = n.getBoundingClientRect().top + n.offsetHeight / 2 < vh * .65; li.classList.toggle("on", on) });
        }
    }
    /* ---- services path: draw the snake through the real node positions, so it survives expanding cards and any width ---- */
    function build() {
        if (!path || !nodes.length) return;
        var pr = path.getBoundingClientRect(), dd = "";
        pts = nodes.map(function (n) { var r = n.getBoundingClientRect(); return [r.left + r.width / 2 - pr.left, r.top + r.height / 2 - pr.top] });
        cum = [0];
        pts.forEach(function (q, i) {
            if (!i) { dd = "M" + q[0].toFixed(1) + " " + q[1].toFixed(1); return }
            var a = pts[i - 1], m = ((a[1] + q[1]) / 2).toFixed(1);
            dd += " C" + a[0].toFixed(1) + " " + m + " " + q[0].toFixed(1) + " " + m + " " + q[0].toFixed(1) + " " + q[1].toFixed(1);
            cum.push(cum[i - 1] + Math.hypot(q[0] - a[0], q[1] - a[1]));
        });
        var sv = $(".path__svg", path);
        sv.setAttribute("viewBox", "0 0 " + pr.width.toFixed(1) + " " + pr.height.toFixed(1));
        $$("path", sv).forEach(function (el) { el.setAttribute("d", dd) });
        req();
    }
    if (path) {
        if (window.ResizeObserver) new ResizeObserver(build).observe(path); else window.addEventListener("resize", build);
        if (d.fonts && d.fonts.ready) d.fonts.ready.then(build);
        build();
    }

    /* ---- logos: two rows, opposite directions, cloned to always overfill the screen so the loop never shows a gap ---- */
    var lrows = $$(".lrow");
    function fillLogos() {
        lrows.forEach(function (row) {
            var g = $(".lgrp", row); if (!g) return;
            $$(".lgrp[data-c]", row).forEach(function (c) { c.remove() });
            var gw = g.offsetWidth; if (!gw) return;
            var n = Math.ceil(window.innerWidth / gw) + 1;
            for (var i = 1; i < n; i++) { var c = g.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.setAttribute("data-c", ""); $$("img", c).forEach(function (im) { im.alt = ""; im.loading = "eager" }); row.appendChild(c) }
            row.style.setProperty("--n", n);
            row.style.setProperty("--dur", (gw / 45).toFixed(1) + "s");
        });
    }
    var lt; fillLogos();
    window.addEventListener("resize", function () { clearTimeout(lt); lt = setTimeout(fillLogos, 200) });

    function req() { if (!ticking) { ticking = true; requestAnimationFrame(tick) } }
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    tick();


    /* ---- hero video: poster paints first, video loads after, skipped on mobile / data saver ---- */
    var hv = $(".hero__video");
    if (hv) {
        var cn = navigator.connection || {}, skip = window.matchMedia("(max-width: 720px)").matches || cn.saveData || /(^|-)2g/.test(cn.effectiveType || "") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!skip) {
            var startv = function () {
                $$("source", hv).forEach(function (s) { s.src = s.dataset.src });
                hv.load(); var pr = hv.play(); if (pr && pr.catch) pr.catch(function () { });
            };
            if (document.readyState === "complete") startv(); else window.addEventListener("load", startv, { once: true });
        }
    }

    var up = $("#up");
    if (up) up.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }) });

    /* ---- copy email ---- */
    $$("[data-copy]").forEach(function (b) {
        b.addEventListener("click", function () {
            var t = b.getAttribute("data-copy"), o = b.textContent;
            var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = o }, 1600) };
            if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done();
        });
    });

    /* ---- testimonials slider ---- */
    var vs = $("#vs");
    if (vs) {
        var tr = $(".vo", vs), pv = $("[data-dir=prev]", vs), nx = $("[data-dir=next]", vs), vb = $(".vs__bar i", vs), vc = $(".vs__ctl", vs), vt;
        var many = $$(".vq", tr).length > 3;
        var span = function () { return tr.scrollWidth - tr.clientWidth };
        var upd = function () {
            vc.hidden = !many || span() < 4;
            vb.style.width = (tr.clientWidth / tr.scrollWidth * 100) + "%";
            vb.style.left = (tr.scrollLeft / tr.scrollWidth * 100) + "%";
            pv.disabled = tr.scrollLeft < 4; nx.disabled = tr.scrollLeft > span() - 4;
        };
        var go = function (d) {
            var q = $(".vq", tr), w = q ? q.getBoundingClientRect().width : 0;
            var t = (d > 0 && tr.scrollLeft >= span() - 4) ? 0 : tr.scrollLeft + d * w;
            tr.scrollTo({ left: t, behavior: reduce ? "auto" : "smooth" });
        };
        var stop = function () { clearInterval(vt) };
        var play = function () { stop(); if (!reduce && many) vt = setInterval(function () { if (span() > 4) go(1) }, 5500) };
        pv.addEventListener("click", function () { go(-1); play() });
        nx.addEventListener("click", function () { go(1); play() });
        tr.addEventListener("scroll", upd, { passive: true });
        window.addEventListener("resize", upd);
        vs.addEventListener("mouseenter", stop); vs.addEventListener("mouseleave", play);
        vs.addEventListener("focusin", stop); vs.addEventListener("focusout", play);
        upd(); play();
    }

    /* ---- Calendly: Calendly's own script builds the widget from data-url; we only add the loading state and a fallback link ---- */
    var CP = window.CP || {}, mount = $("#calendly-mount"), calUrl = mount && (mount.getAttribute("data-url") || CP.calendly);
    if (mount && calUrl) {
        var cal = $("#cal"), done = false;
        if (cal) cal.classList.add("busy");
        var shown = function () { done = true; if (cal) { cal.classList.remove("busy"); cal.classList.add("live") } };
        var failed = function () {
            if (done) return; done = true;
            if (!cal) return;
            cal.classList.remove("busy");
            var ph = $(".cal-ph", cal);
            if (ph) ph.innerHTML = '<b>Book a 30-minute call</b><span><a class="ul" href="' + calUrl + '" target="_blank" rel="noopener">Open the booking page</a> or email <a class="ul" href="mailto:sales@colorpanther.com">sales@colorpanther.com</a>.</span>';
        };
        var watch = function () { var fr = $("iframe", mount); if (fr) { fr.addEventListener("load", shown); setTimeout(shown, 4000); return true } };
        if (window.MutationObserver) { var mo2 = new MutationObserver(function () { if (watch()) mo2.disconnect() }); mo2.observe(mount, { childList: true, subtree: true }) }
        var s = d.createElement("script");
        s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true;
        s.onerror = failed;
        s.onload = function () {
            if (!window.Calendly) return failed();
            if (!$("iframe", mount)) window.Calendly.initInlineWidget({ url: calUrl, parentElement: mount });
        };
        d.head.appendChild(s);
        setTimeout(function () { if (!$("iframe", mount)) failed() }, 8000);
    }

    /* ---- contact form ---- */
    var f = $("#contact-form");
    if (f) f.addEventListener("submit", function (e) {
        if (!f.checkValidity()) return;
        e.preventDefault();
        var btn = $("#send"), st = $("#stat"), ep = CP.endpoint || "/", local = ep.charAt(0) === "/";
        var fd = new FormData(f), opts;
        if (local) opts = { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() };
        else opts = { method: "POST", headers: { Accept: "application/json" }, body: fd };
        btn.disabled = true; st.className = "stat"; st.textContent = "";
        fetch(ep, opts).then(function (r) {
            if (!r.ok) throw new Error("bad status");
            return local ? { success: true } : r.json();
        }).then(function (j) {
            if (!j || j.success === false) throw new Error("rejected");
            st.className = "stat ok"; st.textContent = "Thanks, your message is in. We’ll reply within 1 business day."; f.reset();
        }).catch(function () {
            st.className = "stat err"; st.textContent = "Something went wrong. Please try again or email us directly.";
        }).then(function () { btn.disabled = false });
    });
})();


/* preloader: first visit of a session only; later page changes use the curtain */
(function () {
    var d = document, r = d.documentElement, pre = d.getElementById('pre');
    if (!pre) return;
    if (r.classList.contains('nopre')) { pre.remove(); return }
    var MIN = 700, MAX = 2500, t0 = performance.now(), done = false;
    r.classList.add('loading');
    function finish() {
        if (done) return; done = true;
        try { sessionStorage.setItem('cp-seen', '1') } catch (e) { }
        r.classList.remove('loading'); r.classList.add('loaded');
        d.dispatchEvent(new Event('preloader:done'));
        setTimeout(function () { pre.remove() }, 700);
    }
    function ready() { setTimeout(finish, Math.max(0, MIN - (performance.now() - t0))) }
    if (d.readyState === 'complete') ready(); else addEventListener('load', ready);
    setTimeout(finish, MAX);
})();
