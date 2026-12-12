// Home page behavior: the exploded drawing, the parts-list preview, and number-key shortcuts.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // 1. Exploded view: layers spread by depth (--p), and the callout leaders follow them.
  const stack = document.querySelector(".stack");
  if (stack) {
    const layers = [...stack.querySelectorAll(".layer")];
    const balls = [...stack.querySelectorAll(".callout")];
    const svg = stack.querySelector(".overlay");
    const NS = "http://www.w3.org/2000/svg";
    const leaders = layers.map(() => {
      const g = document.createElementNS(NS, "g");
      const path = document.createElementNS(NS, "polyline");
      path.setAttribute("class", "leader");
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("class", "dot");
      dot.setAttribute("r", "3");
      path.setAttribute("pathLength", "1");
      g.append(path, dot);
      svg.append(g);
      return { path, dot };
    });

    const dimline = document.createElementNS(NS, "path");
    dimline.setAttribute("class", "dimline");
    const dimtext = document.createElementNS(NS, "text");
    dimtext.setAttribute("class", "dimtext");
    dimtext.textContent = "3 of 29 screens";
    svg.append(dimline, dimtext);

    // Each callout lists spots it may point at, best first; use the first one no upper screen covers.
    const pts = layers.map((l) => l.querySelector(".pt-a"));
    const tries = pts.map((pt) => pt.dataset.try.split(" ").map((v) => v.split(",")));
    const choose = () => {
      const keep = p;
      setP(Math.max(1, scrollP()));
      draw(); // sets --gap for this size before testing what is covered
      pts.forEach((pt, i) => {
        const img = layers[i].querySelector("img");
        // Score a spot by how many points around it are this screen's own pixels (7 = fully clear).
        const clear = ([x, y]) => {
          pt.style.left = x + "%"; pt.style.top = y + "%";
          const r = pt.getBoundingClientRect();
          return [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, -10]].filter(([dx, dy]) => document.elementFromPoint(r.left + dx, r.top + dy) === img).length;
        };
        let t = tries[i][0], best = -1;
        for (const c of tries[i]) { const n = clear(c); if (n > best) { best = n; t = c; } if (n === 7) break; }
        pt.style.left = t[0] + "%"; pt.style.top = t[1] + "%";
      });
      setP(keep);
    };

    let p = reduce ? 1 : 0;
    const setP = (v) => { p = v; stack.style.setProperty("--p", v.toFixed(4)); };

    const legend = document.querySelector(".legend");
    const draw = () => {
      if (legend) stack.parentElement.style.setProperty("--legend-h", legend.offsetHeight + "px");
      const box = stack.getBoundingClientRect();
      const narrow = box.width < 520;
      stack.style.setProperty("--gap", (narrow ? 64 : Math.min(150, box.height * 0.24)) + "px");
      // Points inside each layer ride its 3D transform, so their boxes give true projected positions.
      const at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; };
      const anchors = layers.map((l) => at(l.querySelector(".pt-a")));
      const corners = layers.map((l) => [...l.querySelectorAll(".pt-c")].map(at));
      const right = Math.max(...corners.flat().map((c) => c[0]));
      const bx = Math.min(box.width - 34, right + (narrow ? 18 : 40));
      // Balloons sit on an even vertical rhythm, centered on their anchors, 1 lowest.
      const ys = anchors.map((a) => a[1]);
      const step = Math.max(narrow ? 44 : 64, (ys[0] - ys[2]) / 2);
      const mid = Math.max(28 + step, Math.min(box.height - 28 - step, (ys[0] + ys[2]) / 2));
      anchors.forEach(([ax, ay], i) => {
        const by = mid + (1 - i) * step;
        leaders[i].path.setAttribute("points", `${ax},${ay} ${bx - 40},${by} ${bx - 17},${by}`);
        leaders[i].dot.setAttribute("cx", ax);
        leaders[i].dot.setAttribute("cy", ay);
        balls[i].style.transform = `translate(${bx}px, ${by}px)`;
      });
      // Gray dimension line spanning the exploded stack, left of the parts.
      const rs = layers.map((l) => l.querySelector("img").getBoundingClientRect());
      const top = Math.min(...rs.map((r) => r.top)) - box.top, bot = Math.max(...rs.map((r) => r.bottom)) - box.top;
      const dx = Math.max(16, Math.min(...rs.map((r) => r.left)) - box.left - 26);
      dimline.setAttribute("d", `M${dx - 6},${top}H${dx + 6}M${dx},${top}V${bot}M${dx - 6},${bot}H${dx + 6}`);
      dimtext.setAttribute("transform", `translate(${dx - 8},${(top + bot) / 2}) rotate(-90)`);
      dimtext.setAttribute("text-anchor", "middle");
      root.classList.add("placed");
    };

    const scrollP = () => {
      const h = stack.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, -h.top / (h.height * 0.9)));
      return 1 + t * 0.55;
    };

    let ticking = false;
    const frame = () => { ticking = false; setP(scrollP()); draw(); };
    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

    const ready = () => {
      addEventListener("resize", () => { choose(); draw(); });
      choose();
      if (reduce) { setP(1); draw(); root.classList.add("drawn"); return; }
      // Assemble once: collapsed stack separates along its axis, exponential ease-out.
      const start = performance.now(), dur = 1300;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const e = 1 - Math.pow(2, -10 * t);
        setP(e * scrollP()); draw();
        if (t > 0.45) root.classList.add("drawn");
        if (t < 1) requestAnimationFrame(step);
        else { root.classList.add("drawn"); addEventListener("scroll", request, { passive: true }); }
      };
      setP(0); draw();
      requestAnimationFrame(step);
    };
    const imgs = layers.map((l) => l.querySelector("img"));
    // Never wait on images for more than 2.5s; the drawing must not stay unlabeled.
    let started = false;
    const go = () => { if (!started) { started = true; ready(); } };
    Promise.all(imgs.map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))).then(go);
    setTimeout(go, 2500);
  }

  // 2. Parts list: a framed preview follows the pointer on devices that hover.
  const peek = document.querySelector(".peek");
  if (peek && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const pimg = peek.querySelector("img"), plabel = peek.querySelector("span");
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
    const loop = () => {
      x += (tx - x) * (reduce ? 1 : 0.2); y += (ty - y) * (reduce ? 1 : 0.2);
      peek.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = on && (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) ? requestAnimationFrame(loop) : 0;
    };
    const place = (e) => {
      const w = peek.offsetWidth, h = peek.offsetHeight;
      tx = e.clientX + 28 + w > innerWidth ? e.clientX - w - 28 : e.clientX + 28;
      ty = Math.min(innerHeight - h - 12, Math.max(12, e.clientY - h / 2));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll(".part").forEach((row) => {
      const thumb = row.querySelector(".thumb");
      if (thumb.tagName !== "IMG") return;
      row.addEventListener("pointerenter", (e) => {
        pimg.src = thumb.currentSrc || thumb.src;
        pimg.style.objectPosition = thumb.style.objectPosition || "";
        plabel.textContent = `Item ${row.querySelector(".item").textContent}: ${row.querySelector("h3").textContent}`;
        if (!on) { x = tx = e.clientX + 28; y = ty = e.clientY; }
        on = true; peek.classList.add("on"); place(e);
      });
      row.addEventListener("pointermove", place);
      row.addEventListener("pointerleave", () => { on = false; peek.classList.remove("on"); });
    });
    addEventListener("scroll", () => { if (on) { on = false; peek.classList.remove("on"); } }, { passive: true });
  }

  // 3. Number keys 1-8 open the matching part, like a parts list's item numbers.
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    const row = document.querySelector(`.part[data-key="${e.key}"] h3 a`);
    if (row) location.href = row.href;
  });
})();
