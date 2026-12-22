// The 3D airplane on the home page: drag to turn it, choose a part, take it apart.
// As its section scrolls, it moves to the exact place of the airplane in the app's own screenshot,
// so the picture in the phone can fade in over it. Plain WebGL, reading the same model file as the app.
(() => {
  const flight = document.querySelector(".flight");
  const plane = flight?.querySelector(".plane"), canvas = plane?.querySelector("canvas");
  const gl = canvas?.getContext("webgl", { antialias: true });
  if (!gl) return; // the phones are still there without it
  const motion = document.documentElement.classList.contains("motion");
  const screen = flight.querySelector(".mid .screen");
  const buttons = [...plane.querySelectorAll("[data-part]")], apartButton = plane.querySelector(".take");
  const drop = () => flight.classList.remove("ready");
  flight.classList.add("ready");

  // The camera of img/tailplane/explorer.jpg (506x1100), found from the six dots in it.
  const SHOT = { w: 506, h: 1100, x: 252.2, y: 567.1, focal: 952.6 }, FAR = 20.4;
  const HOME = { yaw: 35, pitch: 18 }, SPAN = 0.41; // SPAN: width of the airplane as a share of the focal length
  const rad = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const axes = (yaw, pitch) => {
    const [sy, cy, sp, cp] = [Math.sin(yaw * rad), Math.cos(yaw * rad), Math.sin(pitch * rad), Math.cos(pitch * rad)];
    return { right: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp], back: [sy * cp, sp, cy * cp] };
  };

  const VERTEX = `attribute vec3 position, normal; uniform vec3 move, pivot, right, up, back; uniform vec4 lens; varying vec3 n, eye;
    void main() {
      vec3 p = position + move - pivot; float z = ${FAR} - dot(p, back);
      n = normal; eye = back * ${FAR} - p;
      gl_Position = vec4(dot(p, right) * lens.x + z * lens.z, dot(p, up) * lens.y + z * lens.w, z * 1.2857 - 11.4286, z);
    }`;
  // The studio is the one in the app: light from above, one main light, and a wide lamp for shiny surfaces to reflect.
  const FRAGMENT = `precision highp float; varying vec3 n, eye; uniform vec3 color; uniform float rough, metal;
    vec3 studio(vec3 d) {
      float b = rough * 0.5, l = mix(0.1, 0.3, clamp((d.y + 0.4) / 1.2, 0.0, 1.0));
      l += 1.7 * smoothstep(0.55 - b, 0.8 + b, d.y) * (1.0 - smoothstep(0.55 - b, 0.9 + b, abs(d.x)));
      float side = abs(degrees(atan(d.x, d.z)) - 70.0);
      l += 1.1 * (1.0 - smoothstep(10.0, 26.0 + b * 60.0, side)) * smoothstep(-0.1, 0.1, d.y) * (1.0 - smoothstep(0.4, 0.6, d.y));
      return vec3(l, l, l * 1.02);
    }
    void main() {
      vec3 N = normalize(n), V = normalize(eye), L = normalize(vec3(0.5, 0.95, 0.45)), H = normalize(L + V);
      if (dot(N, V) < 0.0) N = -N;
      float nl = max(dot(N, L), 0.0), nv = max(dot(N, V), 0.001), nh = max(dot(N, H), 0.0), a = rough * rough, a2 = a * a;
      vec3 sky = vec3(0.393, 0.407, 0.434), middle = vec3(0.214, 0.224, 0.243), ground = vec3(0.084, 0.084, 0.089);
      vec3 ambient = N.y > 0.0 ? mix(middle, sky, N.y) : mix(middle, ground, -N.y);
      vec3 f0 = mix(vec3(0.04), color, metal), base = color * (1.0 - metal) * 0.96;
      float q = nh * nh * (a2 - 1.0) + 1.0;
      float shine = a2 / (q * q) / max(0.1, dot(L, H) * dot(L, H)) / (a * 4.0 + 2.0);
      vec3 sun = vec3(0.84, 0.8, 0.75) * nl, lit = base * (ambient * vec3(1.0, 0.98, 0.93) + sun) + f0 * shine * sun;
      lit += studio(reflect(-V, N)) / (a2 + 1.0) * mix(f0, max(f0, vec3(1.0 - rough)), pow(1.0 - nv, 5.0));
      gl_FragColor = vec4(pow(min(lit, 1.0), vec3(1.0 / 2.2)), 1.0);
    }`;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return drop();
  gl.useProgram(program);
  const at = Object.fromEntries(["move", "pivot", "right", "up", "back", "lens", "color", "rough", "metal"].map((k) => [k, gl.getUniformLocation(program, k)]));
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "position"));
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "normal"));
  gl.enable(gl.DEPTH_TEST);

  // Parts explain themselves through names in the file: HS_ is a point on a part, EX_ is how far a part moves apart.
  let parts = [], points = {}, whole = [0, 0, 0], spread = [0, 0, 0];
  const read = (buffer) => {
    const length = new DataView(buffer).getUint32(12, true);
    const file = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
    const list = (k) => {
      const a = file.accessors[k], v = file.bufferViews[a.bufferView];
      const Kind = a.componentType === 5126 ? Float32Array : Uint16Array;
      return new Kind(buffer, 28 + length + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * (a.type === "VEC3" ? 3 : 1));
    };
    const upload = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    const nodes = file.nodes, named = (name) => nodes.find((n) => n.name === name);
    for (const node of nodes[0].children.map((k) => nodes[k])) {
      if (node.name.startsWith("EX_")) continue;
      const inside = [node, ...(node.children || []).map((k) => nodes[k])];
      const part = { name: node.name, away: named("EX_" + node.name)?.translation || [0, 0, 0], glow: 0, move: [0, 0, 0] };
      part.surfaces = inside.filter((n) => n.mesh !== undefined).flatMap((n) => file.meshes[n.mesh].primitives).map((p) => {
        const m = file.materials[p.material].pbrMetallicRoughness, position = list(p.attributes.POSITION), index = list(p.indices);
        return { position, index, color: m.baseColorFactor.slice(0, 3), rough: m.roughnessFactor, metal: m.metallicFactor,
          buffers: [upload(gl.ARRAY_BUFFER, position), upload(gl.ARRAY_BUFFER, list(p.attributes.NORMAL)), upload(gl.ELEMENT_ARRAY_BUFFER, index)] };
      });
      for (const n of inside) if (n.name.startsWith("HS_")) {
        const [x, y, z, w] = n.rotation; // its forward axis is the best side to look from
        points[n.name.slice(3)] = { part, spot: n.translation, yaw: Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / rad, pitch: Math.asin(2 * (y * z - w * x)) / rad };
      }
      parts.push(part);
    }
    const middle = (apart) => {
      const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
      for (const p of parts) for (const s of p.surfaces) s.position.forEach((v, i) => { v += p.away[i % 3] * apart; low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
      return mix3(low, high, 0.5);
    };
    whole = middle(0); spread = middle(1);
  };

  // The nearest part along a line, for taps and for hiding dots that are behind something.
  const hit = (from, way, start = 0) => {
    let best = null, near = Infinity;
    for (const part of parts) {
      const [ox, oy, oz] = from.map((v, i) => v - part.move[i]), [dx, dy, dz] = way;
      for (const { position: v, index } of part.surfaces) for (let i = 0; i < index.length; i += 3) {
        const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
        const e1x = v[b] - v[a], e1y = v[b + 1] - v[a + 1], e1z = v[b + 2] - v[a + 2], e2x = v[c] - v[a], e2y = v[c + 1] - v[a + 1], e2z = v[c + 2] - v[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, scale = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(scale) < 1e-9) continue;
        const tx = ox - v[a], ty = oy - v[a + 1], tz = oz - v[a + 2], u = (tx * px + ty * py + tz * pz) / scale;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) / scale;
        if (w < 0 || u + w > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / scale;
        if (t > start && t < near) { near = t; best = part; }
      }
    }
    return best;
  };

  let chosen = null, exploded = false, view = null, running = false, last = 0, turn = 0, shown = "";
  const goal = { ...HOME }, now = { ...HOME, zoom: 1, apart: 0, pivot: null };
  const dots = {};

  function draw(time) {
    running = false;
    const box = flight.getBoundingClientRect(), high = innerHeight, [w, h] = [plane.clientWidth, plane.clientHeight];
    if (!parts.length || box.bottom < 0 || box.top > high) { last = 0; return; }
    const step = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
    last = time;
    const k = motion ? 1 - Math.exp(-step * 7) : 1;

    const point = points[chosen];
    const goals = { yaw: goal.yaw, pitch: goal.pitch, zoom: point ? 1.8 : exploded ? 0.85 : 1, apart: exploded ? 1 : 0 };
    let left = 0;
    for (const name in goals) { const gap = goals[name] - now[name]; left = Math.max(left, Math.abs(gap)); now[name] = Math.abs(gap) < 0.002 ? goals[name] : now[name] + gap * k; }
    for (const p of parts) { const gap = (p === point?.part ? 1 : 0) - p.glow; left = Math.max(left, Math.abs(gap)); p.glow = Math.abs(gap) < 0.004 ? p.glow + gap : p.glow + gap * k; }

    // Scrolling: 0 fills the panel, 1 is the airplane in the phone's screenshot. The panel's edge uses the same number.
    const p = motion ? clamp((-box.top / Math.max(1, box.height - high) - 0.34) / 0.26) : 0, s = p * p * (3 - 2 * p);
    flight.style.setProperty("--s", s.toFixed(4));
    plane.inert = s > 0.05;
    const away = now.apart * (1 - s);
    for (const part of parts) part.move = part.away.map((v) => v * away);
    const center = mix3(whole, spread, away);
    const aim = point ? point.spot.map((v, i) => v + point.part.move[i]) : center;
    now.pivot = now.pivot ? mix3(now.pivot, aim, k) : aim;
    left = Math.max(left, Math.hypot(...aim.map((v, i) => v - now.pivot[i])));
    const pivot = mix3(now.pivot, whole, s);

    const wide = matchMedia("(min-width: 1069px)").matches, arrive = motion ? (1 - clamp((high - box.top) / high)) ** 2 * 60 : 0;
    const home = HOME.yaw + 360 * Math.round((now.yaw - HOME.yaw) / 360);
    const { right, up, back } = axes(mix(now.yaw + arrive, home, s), mix(now.pitch, HOME.pitch, s));
    const [sw, sh] = [screen.offsetWidth, screen.offsetHeight];
    const focal = Math.exp(mix(Math.log(Math.min(w * (wide ? 0.56 : 0.92), h * (wide ? 0.85 : 0.75)) / SPAN * now.zoom), Math.log(SHOT.focal * sh / SHOT.h), s));
    const x = mix(w * (wide ? 0.65 : 0.5), w / 2 + (SHOT.x / SHOT.w - 0.5) * sw, s);
    const y = mix(h * (wide ? 0.5 : 0.35), h / 2 + (SHOT.y / SHOT.h - 0.5) * sh, s);
    view = { right, up, back, pivot, focal, x, y };

    const dpr = Math.min(2, devicePixelRatio), [cw, ch] = [Math.round(w * dpr), Math.round(h * dpr)];
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [name, value] of Object.entries({ right, up, back, pivot })) gl.uniform3fv(at[name], value);
    gl.uniform4f(at.lens, 2 * focal / w, 2 * focal / h, 2 * x / w - 1, 1 - 2 * y / h);
    for (const part of parts) {
      gl.uniform3fv(at.move, part.move);
      for (const surface of part.surfaces) {
        gl.uniform3fv(at.color, mix3(surface.color, [0.333, 0.533, 0.93], part.glow * 0.85 * (1 - s)));
        gl.uniform1f(at.rough, surface.rough); gl.uniform1f(at.metal, surface.metal);
        gl.bindBuffer(gl.ARRAY_BUFFER, surface.buffers[0]); gl.vertexAttribPointer(gl.getAttribLocation(program, "position"), 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, surface.buffers[1]); gl.vertexAttribPointer(gl.getAttribLocation(program, "normal"), 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, surface.buffers[2]); gl.drawElements(gl.TRIANGLES, surface.index.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    const names = Object.keys(points), checking = names[turn++ % names.length]; // one hidden check each frame is soon enough
    for (const name of names) {
      const spot = points[name].spot.map((v, i) => v + points[name].part.move[i]), d = spot.map((v, i) => v - pivot[i]), z = FAR - dot(d, back);
      const mark = dots[name];
      mark.x = x + dot(d, right) * focal / z; mark.y = y - dot(d, up) * focal / z;
      mark.el.style.transform = `translate(${mark.x.toFixed(1)}px, ${mark.y.toFixed(1)}px) scale(${mix(1, sw / SHOT.w, s).toFixed(3)})`;
      if (name === checking) { const eye = back.map((v, i) => pivot[i] + v * FAR - spot[i]), long = Math.hypot(...eye); mark.el.classList.toggle("off", mark.off = !!hit(spot, eye.map((v) => v / long), 0.02)); }
    }
    // Once nothing moves, every dot still gets one more check.
    const pose = [now.yaw, now.pitch, now.apart, s, arrive, w, h].map((v) => v.toFixed(2)).join();
    if (pose !== shown) { shown = pose; turn = 0; }
    if (left > 0.004 || turn < names.length) wake(); else last = 0;
  }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };

  const near = (yaw) => yaw + 360 * Math.round((goal.yaw - yaw) / 360); // the short way around
  const choose = (name) => {
    chosen = name === chosen ? null : name;
    const to = points[chosen] || HOME;
    goal.yaw = near(to.yaw); goal.pitch = to.pitch;
    for (const b of buttons) b.setAttribute("aria-expanded", b.dataset.part === chosen);
    plane.classList.add("used");
    wake();
  };
  buttons.forEach((b) => b.addEventListener("click", () => choose(b.dataset.part)));
  apartButton.addEventListener("click", () => {
    exploded = !exploded;
    apartButton.textContent = exploded ? "Put together" : "Take apart";
    if (chosen) choose(chosen); else { goal.yaw = near(HOME.yaw); goal.pitch = HOME.pitch; }
    plane.classList.add("used");
    wake();
  });

  let press = null;
  canvas.addEventListener("pointerdown", (e) => { if (e.isPrimary && e.button === 0) { press = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener("pointermove", (e) => {
    if (!press || !e.isPrimary) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    press = { x: e.clientX, y: e.clientY, far: press.far + Math.hypot(dx, dy) };
    goal.yaw -= dx * 0.4; goal.pitch = clamp(goal.pitch + dy * 0.4, -80, 80);
    if (press.far > 6) plane.classList.add("used");
    wake();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!press || !e.isPrimary) return;
    const tap = press.far < 6;
    press = null;
    if (!tap || !view) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const reach = (name) => Math.hypot(dots[name].x - px, dots[name].y - py);
    let name = Object.keys(points).filter((n) => !dots[n].off && reach(n) < 22).sort((a, b) => reach(a) - reach(b))[0];
    if (!name) {
      const way = view.back.map((b, i) => (view.right[i] * (px - view.x) - view.up[i] * (py - view.y)) / view.focal - b);
      const part = hit(view.back.map((b, i) => view.pivot[i] + b * FAR), way);
      name = Object.keys(points).find((n) => points[n].part === part);
    }
    if (name || chosen) choose(name || chosen); // a tap beside the airplane goes back to all of it
  });
  canvas.addEventListener("pointercancel", () => { press = null; });
  canvas.addEventListener("webglcontextlost", drop);

  addEventListener("scroll", wake, { passive: true });
  new ResizeObserver(wake).observe(plane);
  const load = () => fetch("img/tailplane/dunlin.glb").then((r) => { if (!r.ok) throw new Error(`The airplane's file answered ${r.status}`); return r.arrayBuffer(); }).then((buffer) => {
    read(buffer);
    for (const name in points) { const el = document.createElement("i"); el.className = "dot"; plane.querySelector(".dots").append(el); dots[name] = { el, x: 0, y: 0, off: false }; }
    plane.classList.add("loaded");
    wake();
  }).catch((error) => { console.warn(error); drop(); });
  new IntersectionObserver((seen, io) => { if (seen.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "150% 0px" }).observe(flight);
})();
