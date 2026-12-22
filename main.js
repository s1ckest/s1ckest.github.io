// One scroll loop drives the whole site.
// Every [data-scene] gets --p (0-1 progress) and --e (eased); CSS turns those into motion.
//   pin:  progress across a tall section whose stage is sticky
//   pass: progress while the section crosses the viewport
// data-steps splits the scroll into steps; data-lead keeps that share of it for --e before the steps begin.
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
      // Named pictures would fly over the circle, so they sit this one out.
      root.classList.add("vt-off");
      const vt = document.startViewTransition(() => apply(next));
      vt.finished.finally(() => root.classList.remove("vt-off"));
      vt.ready.then(() => {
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

  // Home page: the pinned scenes and the filmstrip fade in as they arrive too.
  document.querySelectorAll(".story .stage > *, .zoom .stage, .film").forEach((el) => el.setAttribute("data-reveal", ""));

  // Case pages: text and screenshots reveal as they arrive; the cover, every screenshot and the
  // next-project link become scroll scenes so their masks and callouts follow the scroll.
  if (motion) {
    document.querySelectorAll(".case-body .prose > :not(ol), .case-body .key.decisions li, .case-body .stat, .case-body .shot")
      .forEach((el) => el.setAttribute("data-reveal", ""));
    document.querySelectorAll(".case-head .shot.lead, .case-head .lead-plate, .case-body .shot, .next")
      .forEach((el) => el.setAttribute("data-scene", "pass"));
    document.querySelectorAll(".case-head .meta > div").forEach((el, k) => el.style.setProperty("--k", k));
  }

  // More work: the bento becomes a coverflow. Without JS the bento stays as it is.
  const bento = document.querySelector(".bento");
  if (bento) {
    const items = [...bento.querySelectorAll(".tile")].map((t) => ({
      href: t.querySelector('a[href^="work/"]').getAttribute("href"),
      title: t.querySelector("h3").textContent,
      kind: t.querySelector(".kind").textContent,
      tags: t.querySelector(".tags"),
      tryBtn: t.querySelector(".try-btn"),
      art: t.querySelector(".media img") || t.querySelector(".type-stack"),
    }));
    const n = items.length;
    const cf = document.createElement("div");
    cf.className = "cf";
    cf.setAttribute("data-reveal", "");
    cf.setAttribute("role", "region");
    cf.setAttribute("aria-roledescription", "carousel");
    cf.setAttribute("aria-label", "More work");
    cf.innerHTML = `<div class="cf-stage"></div><div class="cf-info" aria-live="polite"></div>
      <div class="cf-nav"><button type="button" class="cf-btn" aria-label="Previous project"><svg viewBox="0 0 9 14" aria-hidden="true"><path d="M7.5 1.5 2 7l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      <span class="cf-count"></span>
      <button type="button" class="cf-btn" aria-label="Next project"><svg viewBox="0 0 9 14" aria-hidden="true"><path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>`;
    const stage = cf.querySelector(".cf-stage"), info = cf.querySelector(".cf-info"), count = cf.querySelector(".cf-count");
    const cards = items.map((it, i) => {
      const a = document.createElement("a");
      a.className = "cf-card" + (it.art.tagName === "IMG" ? "" : " ink");
      a.href = it.href;
      a.setAttribute("aria-label", it.title);
      const art = it.art.cloneNode(true);
      a.append(art);
      a.addEventListener("click", (e) => {
        if (dragged) return e.preventDefault();
        if (i !== cur) { e.preventDefault(); go(i); return; }
        if (art.tagName === "IMG") art.style.viewTransitionName = "vt-" + it.href.slice(5, -5);
      });
      stage.append(a);
      return a;
    });
    let cur = 0, dragged = false;
    const go = (i) => {
      cur = (i + n) % n;
      const w = cards[0].offsetWidth;
      cards.forEach((c, j) => {
        let o = j - cur;
        if (o > n / 2) o -= n;
        if (o < -n / 2) o += n;
        const d = Math.abs(o), s = Math.sign(o);
        const x = d ? s * w * (0.62 + (d - 1) * 0.36) : 0;
        c.style.transform = `translateX(${x}px) translateZ(${-d * 90}px) rotateY(${-s * 40}deg) scale(${d ? 0.88 : 1})`;
        c.style.zIndex = 50 - d;
        c.style.opacity = d > 3 ? 0 : 1;
        c.tabIndex = d ? -1 : 0;
        c.toggleAttribute("aria-current", !d);
      });
      const it = items[cur];
      info.innerHTML = `<h3><a href="${it.href}">${it.title}</a></h3><p class="kind"></p><div class="row"></div>`;
      info.querySelector(".kind").textContent = it.kind;
      const row = info.querySelector(".row");
      row.append(it.tags.cloneNode(true));
      row.insertAdjacentHTML("beforeend", `<a class="chev" href="${it.href}">Read more <svg viewBox="0 0 9 14" aria-hidden="true"><path d="M1.5 1.5 7 7l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></a>`);
      if (it.tryBtn) row.append(it.tryBtn.cloneNode(true));
      count.textContent = `${String(cur + 1).padStart(2, "0")} / ${n}`;
    };
    const [prev, next] = cf.querySelectorAll(".cf-btn");
    prev.addEventListener("click", () => go(cur - 1));
    next.addEventListener("click", () => go(cur + 1));
    cf.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        go(cur + (e.key === "ArrowRight" ? 1 : -1));
        if (stage.contains(document.activeElement)) cards[cur].focus();
      }
    });
    // Swipe, drag, or a sideways trackpad scroll moves one card at a time.
    let x0 = null;
    stage.addEventListener("pointerdown", (e) => { x0 = e.clientX; dragged = false; });
    stage.addEventListener("pointermove", (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 8) dragged = true; });
    stage.addEventListener("pointerup", (e) => {
      if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(cur + (e.clientX < x0 ? 1 : -1));
      x0 = null;
      setTimeout(() => (dragged = false));
    });
    stage.addEventListener("dragstart", (e) => e.preventDefault());
    let acc = 0, lock = 0;
    stage.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      acc += e.deltaX;
      if (Math.abs(acc) > 50 && Date.now() > lock) { go(cur + Math.sign(acc)); acc = 0; lock = Date.now() + 350; }
    }, { passive: false });
    bento.replaceWith(cf);
    go(0);
    // Cards sit off to the side, so lazy loading alone would leave them blank: load them all once the carousel is near
    const imgs = [...stage.querySelectorAll("img")];
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { imgs.forEach((im) => (im.loading = "eager")); near.disconnect(); }
      }, { rootMargin: "1200px 0px" });
      near.observe(cf);
    } else imgs.forEach((im) => (im.loading = "eager"));
    addEventListener("resize", () => go(cur));
    // Show all swaps the carousel back to the full grid, so no project is more than a scroll away
    const all = document.createElement("button");
    all.type = "button";
    all.className = "btn view-all";
    all.textContent = "Show all";
    let grid = false;
    all.addEventListener("click", () => {
      grid = !grid;
      if (grid) {
        cf.replaceWith(bento);
        bento.querySelectorAll("[data-reveal]").forEach((t) => t.classList.add("in"));
      } else {
        bento.replaceWith(cf);
        go(cur);
      }
      all.textContent = grid ? "Show as carousel" : "Show all";
    });
    document.getElementById("more-h").after(all);
  }
  const decisions = [...document.querySelectorAll(".key.decisions")];
  // Only the card that was clicked shares its picture with the case cover, so it alone travels.
  document.querySelectorAll('.tile a[href^="work/"]').forEach((a) => a.addEventListener("click", () => {
    const img = a.closest(".tile").querySelector(".media img");
    if (img) img.style.viewTransitionName = "vt-" + a.getAttribute("href").slice(5, -5);
  }));

  // Intro (home page, once per visit; the head script decides whether it plays).
  const intro = document.querySelector(".intro");
  if (intro && root.classList.contains("intro-on")) {
    root.classList.add("intro-js");
    let done = false;
    const finish = (skip) => {
      if (done) return;
      done = true;
      if (skip) intro.classList.add("skip");
      setTimeout(() => { root.classList.add("intro-done"); intro.remove(); tick(); }, skip ? 360 : 0);
      ["keydown", "wheel", "touchstart"].forEach((t) => removeEventListener(t, skipIt));
    };
    // The key that skips does nothing else, so Space or an arrow does not also scroll the page.
    const skipIt = (e) => { if (e?.type === "keydown" && !e.metaKey && !e.ctrlKey) e.preventDefault(); finish(true); };
    intro.addEventListener("animationstart", (e) => { if (e.target === intro && e.animationName === "intro-out") root.classList.add("intro-leaving"); });
    intro.addEventListener("animationend", (e) => { if (e.target === intro) finish(false); });
    intro.addEventListener("click", skipIt);
    addEventListener("keydown", skipIt);
    ["wheel", "touchstart"].forEach((t) => addEventListener(t, skipIt, { passive: true }));
  } else intro?.remove();

  const reveal = [...document.querySelectorAll("[data-reveal], [data-split]")];
  if (motion && "IntersectionObserver" in window) {
    root.classList.add("reveals");
    // Things that arrive together appear one after another. The tall top margin counts whatever a fast scroll skipped as arrived.
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const { isIntersecting, boundingClientRect, target } of entries) {
        if (!isIntersecting) continue;
        if (boundingClientRect.bottom > 0) target.style.setProperty("--d", Math.min(i++, 5) * 0.1 + "s");
        target.classList.add("in");
        io.unobserve(target);
      }
    }, { rootMargin: "99999px 0px -12% 0px" });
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
      const lead = +s.dataset.lead || 0;
      s.style.setProperty("--e", ease(lead ? clamp(p / lead) : p).toFixed(4));
      // Arrival: 0 with the top at the bottom of the window, 1 once it reaches the top quarter.
      const q = clamp((vh - r.top) / (vh * 0.75));
      s.style.setProperty("--q", q.toFixed(4));
      s.style.setProperty("--a", (1 - (1 - q) ** 3).toFixed(4));
      // Once the hero copy has faded out, its links must stop catching clicks meant for the phones.
      if (s.classList.contains("hero")) s.classList.toggle("past", p > 0.38);
      const n = +s.dataset.steps;
      if (n) {
        const step = String(Math.min(n - 1, Math.floor(clamp((p - lead) / (1 - lead)) * n * 0.999 + 0.0001)));
        if (s.dataset.step !== step) s.dataset.step = step;
        s.querySelector(".steps")?.style.setProperty("--p", clamp(p * 1.08).toFixed(4));
      }
    }
    // The decision at reading height stays lit while the list is on screen.
    if (motion) for (const list of decisions) {
      const r = list.getBoundingClientRect();
      const on = r.top < vh * 0.55 && r.bottom > vh * 0.45;
      list.classList.toggle("reading", on);
      if (!on) continue;
      let best = null, gap = Infinity;
      for (const li of list.children) {
        const b = li.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh * 0.5);
        if (d < gap) { gap = d; best = li; }
      }
      for (const li of list.children) li.classList.toggle("now", li === best);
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
