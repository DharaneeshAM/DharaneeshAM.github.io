// Dharaneesh A M — portfolio behaviour.
// Static reimplementation of the Claude Design canvas's componentDidMount
// logic (originally a DCLogic class evaluated by the dc-runtime).
(() => {
  "use strict";

  function initStars() {
    const starShadows = (n) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const x = Math.floor(Math.random() * 2400);
        const y = Math.floor(Math.random() * 2000);
        const c = i % 11 === 0 ? "#FF7A45" : i % 7 === 0 ? "#7CD4FF" : "#F5F2EB";
        out.push(x + "px " + y + "px " + c);
      }
      return out.join(", ");
    };
    [["stars-sm", 620], ["stars-md", 180], ["stars-lg", 90]].forEach(([id, n]) => {
      const el = document.getElementById(id);
      if (!el) return;
      const shadow = starShadows(n);
      el.style.boxShadow = shadow;
      if (el.firstElementChild) el.firstElementChild.style.boxShadow = shadow;
    });
  }

  function initRailFill() {
    const fill = document.querySelector("[data-rail-fill]");
    if (!fill) return;
    const next = document.getElementById("exp-next");
    if (next) {
      const stop = next.offsetTop - 28;
      fill.style.bottom = "auto";
      fill.style.height = Math.max(0, stop - 56) + "px";
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        fill.style.transform = "scaleY(1)";
        observer.disconnect();
      });
    }, { threshold: 0.15 });
    observer.observe(fill.parentElement || fill);
  }

  function initCounters() {
    const nodes = Array.from(document.querySelectorAll("[data-count]"));
    if (!nodes.length) return;
    const run = (el) => {
      const target = parseFloat(el.getAttribute("data-count")) || 0;
      const suffix = el.getAttribute("data-suffix") || "";
      const dur = 1700;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = "0" + suffix;
      requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting || e.target.dataset.counted) return;
        e.target.dataset.counted = "1";
        run(e.target);
        observer.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    nodes.forEach((n) => observer.observe(n));
  }

  function initStackScroll() {
    const row = document.getElementById("stack-row");
    if (!row) return;
    const sec = row.closest("section");
    if (!sec) return;
    const onScroll = () => {
      const rect = sec.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      if (window.matchMedia("(max-width: 900px)").matches) { row.style.transform = ""; return; }
      const view = row.parentElement ? row.parentElement.clientWidth : window.innerWidth;
      const travel = Math.max(0, row.scrollWidth - view);
      row.style.transform = "translate3d(" + (-p * travel).toFixed(1) + "px,0,0)";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }

  // Decorative WebGL cursor trail in the hero. Best-effort: hides the
  // canvas if the CDN module fails to load (offline, blocked, etc.).
  async function initTubes() {
    const canvas = document.getElementById("tubes-canvas");
    if (!canvas) return;
    const palettes = [
      { tubes: ["#FF7A45", "#7CD4FF", "#F5F2EB"], lights: ["#FF7A45", "#7CD4FF", "#FFB08A", "#3E6E8E"] },
      { tubes: ["#7CD4FF", "#F5F2EB", "#FF9E6B"], lights: ["#7CD4FF", "#FF7A45", "#BFE9FF", "#8A4A2E"] },
      { tubes: ["#F5F2EB", "#FF7A45", "#9AA7B8"], lights: ["#F5F2EB", "#FF7A45", "#7CD4FF", "#2E3E55"] },
    ];
    try {
      const mod = await import("https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js");
      const TubesCursor = mod.default;
      const p = palettes[0];
      const tubes = TubesCursor(canvas, { tubes: { colors: p.tubes, lights: { intensity: 180, colors: p.lights } } });
      let paletteIndex = 0;
      const hero = canvas.parentElement;
      if (hero) {
        hero.addEventListener("click", () => {
          paletteIndex = (paletteIndex + 1) % palettes.length;
          const next = palettes[paletteIndex];
          tubes.tubes.setColors(next.tubes);
          tubes.tubes.setLightsColors(next.lights);
        });
      }
    } catch (e) {
      canvas.style.display = "none";
    }
  }

  // "Selected work" filter — All / Unity XR / AI ML. Case studies opt in via
  // data-track="xr"|"ai"; a case with no data-track (Puberphonia) always shows.
  function initWorkFilter() {
    const buttons = Array.from(document.querySelectorAll(".tab-btn"));
    const cases = Array.from(document.querySelectorAll("[data-r=\"case\"]"));
    if (!buttons.length) return;
    const apply = (track) => {
      buttons.forEach((b) => b.classList.toggle("active", b.dataset.track === track));
      cases.forEach((c) => {
        const t = c.dataset.track;
        const visible = !t || track === "all" || t === track;
        c.classList.toggle("case-hidden", !visible);
      });
    };
    buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.track)));
    apply("all");
  }

  // Mobile hamburger menu — below 680px #nav-links becomes a fixed dropdown
  // (see styles.css). Closes on link click, outside click, Escape, or the
  // viewport growing back past the breakpoint (e.g. rotating to landscape).
  function initNavToggle() {
    const btn = document.getElementById("nav-toggle");
    const panel = document.getElementById("nav-links");
    if (!btn || !panel) return;
    const mq = window.matchMedia("(max-width: 680px)");
    const setOpen = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("nav-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    };
    btn.addEventListener("click", () => setOpen(btn.getAttribute("aria-expanded") !== "true"));
    panel.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", (e) => {
      if (btn.getAttribute("aria-expanded") !== "true") return;
      if (e.target === btn || btn.contains(e.target) || panel.contains(e.target)) return;
      setOpen(false);
    });
    mq.addEventListener("change", (e) => { if (!e.matches) setOpen(false); });
  }

  // Safety net for the scroll-linked reveal animations ([data-reveal],
  // [data-blur], .letter — all driven by CSS `animation-timeline: view()`).
  // Support for that feature is inconsistent on mobile browsers, and even
  // where it's nominally supported, an element already inside the viewport
  // on load can get stuck at its pre-animation opacity: 0 until a scroll
  // event happens to recompute it. Rather than feature-detecting (which
  // can't distinguish "unsupported" from "supported but not computing
  // reliably here"), this checks the actual rendered outcome: once an
  // element scrolls into view, give the CSS animation a moment to finish,
  // then force it visible if it's still sitting at opacity 0.
  function initRevealFallback() {
    const targets = document.querySelectorAll("[data-reveal], [data-blur], .letter");
    if (!targets.length) return;
    const reveal = (el) => { el.style.animation = "none"; el.style.opacity = "1"; el.style.transform = "none"; el.style.filter = "none"; };
    if (!("IntersectionObserver" in window)) { targets.forEach(reveal); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        observer.unobserve(el);
        setTimeout(() => {
          if (parseFloat(getComputedStyle(el).opacity) < 0.05) reveal(el);
        }, 1200);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -5% 0px" });
    targets.forEach((el) => observer.observe(el));
  }

  document.addEventListener("DOMContentLoaded", () => {
    initStars();
    initRailFill();
    initCounters();
    initStackScroll();
    initTubes();
    initWorkFilter();
    initNavToggle();
    initRevealFallback();
  });
})();
