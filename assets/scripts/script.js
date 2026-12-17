/* Color Panther v2: theme, menu, scroll effects, tape ribbons, Calendly, contact form */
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

    /* ---- packing-tape ribbons (repeat text so the loop is seamless) ---- */
    $$(".rt").forEach(function (rt) {
        var words = (rt.getAttribute("data-t") || rt.textContent).split("|"), html = "";
        for (var r = 0; r < 8; r++) words.forEach(function (w) { html += "<span>" + w.trim() + "</span><i>///</i>" });
        rt.innerHTML = html;
        rt.parentNode.appendChild(rt.cloneNode(true));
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

    /* ---- scroll-driven: progress bar, dock, sliding type, process path ---- */
    var bar = $("#bar"), links = $$(".dock a[data-s]"), secs = links.map(function (a) { return d.getElementById(a.getAttribute("data-s")) });
    var slides = $$("[data-slide]"), path = $("#path"), pg = path && $(".p1", path), nodes = path ? $$(".pst li", path) : [];
    var tl = $$(".path__t li"), cards = $$(".sc"), ticking = false;
    function tick() {
        ticking = false;
        var y = window.scrollY, vh = window.innerHeight, h = de.scrollHeight - vh;
        if (bar) bar.style.transform = "scaleX(" + (h > 0 ? clamp(y / h, 0, 1) : 0) + ")";
        d.body.classList.toggle("dockon", y > 480);
        hdr();
        if (!reduce) cards.forEach(function (el, i) {
            var nx = cards[i + 1]; if (!nx) return;
            var dist = nx.getBoundingClientRect().top - (88 + (i + 1) * 18), p = clamp(1 - dist / (vh * .6), 0, 1);
            el.style.transform = "scale(" + (1 - .045 * p).toFixed(4) + ")";
            el.style.filter = "brightness(" + (1 - .12 * p).toFixed(3) + ")";
        });
        d.body.classList.toggle("scrolled", y > 40);

        var cur = "";
        links.forEach(function (a, i) { var s = secs[i]; if (s && s.getBoundingClientRect().top <= vh * .4) cur = a.getAttribute("data-s") });
        links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-s") === cur) });
        if (dcur) dcur.textContent = cur ? $("a[data-s=" + cur + "]", dk).textContent : "Sections";

        if (!reduce) slides.forEach(function (el) {
            var r = el.parentNode.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height), 0, 1);
            el.style.transform = "translate3d(" + Math.round(window.innerWidth * .06 - p * Math.max(0, el.scrollWidth - window.innerWidth * .55)) + "px,0,0)";
        });


        if (path && pg) {
            var pr = path.getBoundingClientRect(), p2 = clamp((vh * .65 - pr.top) / pr.height, 0, 1);
            pg.style.strokeDashoffset = (1 - p2).toFixed(4);
            nodes.forEach(function (li, i) { var on = li.getBoundingClientRect().top < vh * .65; li.classList.toggle("on", on); if (tl[i]) tl[i].classList.toggle("on", on) });
        }
    }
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

    /* ---- problem grid: flips from "You" to "Us" ---- */
    var mx = $("#mx");
    if (mx) {
        var cells = $$(".mx__grid i", mx), num = $("[data-n]", mx), touched = false, anim;
        cells.forEach(function (c, i) { c.style.setProperty("--d", ((Math.floor(i / 4) + i % 4) * .03).toFixed(3) + "s") });
        var setNum = function (to) {
            cancelAnimationFrame(anim);
            var from = parseInt(num.textContent, 10), t0 = performance.now();
            (function step(t) { var p = clamp((t - t0) / 550, 0, 1); num.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) anim = requestAnimationFrame(step) })(t0);
        };
        var setState = function (s) {
            mx.setAttribute("data-state", s);
            $$(".mx__tog button", mx).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-s") === s)) });
            if (reduce) num.textContent = s === "own" ? 32 : 0; else setNum(s === "own" ? 32 : 0);
        };
        $$(".mx__tog button", mx).forEach(function (b) { b.addEventListener("click", function () { touched = true; setState(b.getAttribute("data-s")) }) });
        if ("IntersectionObserver" in window && !reduce) {
            var mo = new IntersectionObserver(function (es) {
                if (es[0].isIntersecting) { mo.disconnect(); setTimeout(function () { if (!touched) setState("us") }, 900) }
            }, { threshold: .4 });
            mo.observe(mx);
        }
    }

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
        var span = function () { return tr.scrollWidth - tr.clientWidth };
        var upd = function () {
            vc.hidden = span() < 4;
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
        var play = function () { stop(); if (!reduce) vt = setInterval(function () { if (span() > 4) go(1) }, 5500) };
        pv.addEventListener("click", function () { go(-1); play() });
        nx.addEventListener("click", function () { go(1); play() });
        tr.addEventListener("scroll", upd, { passive: true });
        window.addEventListener("resize", upd);
        vs.addEventListener("mouseenter", stop); vs.addEventListener("mouseleave", play);
        vs.addEventListener("focusin", stop); vs.addEventListener("focusout", play);
        upd(); play();
    }

    /* ---- Calendly ---- */
    var CP = window.CP || {}, mount = $("#calendly-mount");
    if (mount && CP.calendly) {
        var s = d.createElement("script");
        s.src = "https://assets.calendly.com/assets/external/widget.js"; s.async = true;
        var cal = $("#cal");
        if (cal) cal.classList.add("busy");
        var shown = function () { if (cal) { cal.classList.remove("busy"); cal.classList.add("live") } };
        s.onerror = shown;
        s.onload = function () {
            if (!window.Calendly) return shown();
            window.Calendly.initInlineWidget({ url: CP.calendly + (CP.calendly.indexOf("?") > -1 ? "&" : "?") + "hide_gdpr_banner=1", parentElement: mount });
            var watch = function () { var fr = $("iframe", mount); if (fr) { fr.addEventListener("load", shown); return true } };
            if (!watch() && window.MutationObserver) { var mo2 = new MutationObserver(function () { if (watch()) mo2.disconnect() }); mo2.observe(mount, { childList: true, subtree: true }) }
            setTimeout(shown, 9000);
        };
        d.head.appendChild(s);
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
