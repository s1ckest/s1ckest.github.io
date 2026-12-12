// One scroll loop drives the whole site.
// Every [data-scene] gets --p (0-1 progress) and --e (eased); CSS turns those into motion.
//   pin:  progress across a tall section whose stage is sticky
//   pass: progress while the section crosses the viewport
// Also: theme toggle and word reveals.
(() => {
  const root = document.documentElement;
  const motion = root.classList.contains("motion");
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (p) => (1 - Math.cos(Math.PI * p)) / 2; // sine in-out: responsive early, soft ends

  // Theme
  const toggle = document.querySelector(".theme-toggle");
  if (toggle) {
    const sync = () => toggle.setAttribute("aria-pressed", root.dataset.theme === "dark");
    sync();
    const apply = (next) => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      sync();
      tick();
    };
    toggle.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      if (!motion || !document.startViewTransition) return apply(next);
      // The new theme grows out of the toggle as a circle until it covers the window.
      const r = toggle.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(() => apply(next)).ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 750, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
    });
  }

  // Split headings and the statement into words (screen readers still read the sentence).
  const split = (el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) => `<span class="w" style="--i:${i}">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`).join(" ");
    return [...el.querySelectorAll(".w")];
  };
  document.querySelectorAll("[data-split]").forEach(split);
  const statement = document.querySelector(".statement p");
  const words = statement ? split(statement) : [];

  // Case pages: reveal figures, headings and decisions as they arrive.
  if (motion) document.querySelectorAll(".case-body .shot, .case-body .prose h2, .case-body .key.decisions li, .case-body .stat, .case-body .note")
    .forEach((el) => el.setAttribute("data-reveal", ""));

  const reveal = [...document.querySelectorAll("[data-reveal], [data-split]")];
  if (motion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -4% 0px", threshold: 0 });
    reveal.forEach((el) => io.observe(el));
  } else reveal.forEach((el) => el.classList.add("in"));

  const scenes = [...document.querySelectorAll("[data-scene]")];
  const zoom = document.querySelector(".zoom .device");

  // How much larger the iPad must start so its screen fills the viewport.
  const measure = () => {
    if (!zoom) return;
    const s = zoom.querySelector(".screen");
    // Start a little larger than the frame, never more than 1.3x: a full-window start crops the app into an unreadable close-up.
    const z = Math.min(0.3, innerWidth / s.offsetWidth - 1);
    zoom.closest(".zoom").style.setProperty("--zoom", Math.max(0.08, z).toFixed(3));
  };

  function frame() {
    queued = false;
    const vh = innerHeight;
    if (motion) for (const s of scenes) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
      const p = s.dataset.scene === "pin" ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
      s.style.setProperty("--p", p.toFixed(4));
      s.style.setProperty("--e", ease(p).toFixed(4));
      // Once the hero copy has faded out, its links must stop catching clicks meant for the phones.
      if (s.classList.contains("hero")) s.classList.toggle("past", p > 0.38);
      const n = +s.dataset.steps;
      if (n) {
        const step = String(Math.min(n - 1, Math.floor(p * n * 0.999 + 0.0001)));
        if (s.dataset.step !== step) s.dataset.step = step;
        s.querySelector(".steps")?.style.setProperty("--p", clamp(p * 1.08).toFixed(4));
      }
    }
    if (words.length) {
      const r = statement.getBoundingClientRect();
      const p = motion ? clamp((vh * 0.85 - r.top) / (vh * 0.55 + r.height * 0.5)) : 1;
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
    }
  }
  let queued = false;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", () => { measure(); tick(); });
  addEventListener("load", () => { measure(); tick(); });
  measure();
  frame();
})();
