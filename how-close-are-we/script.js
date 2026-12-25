const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const still = matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const YOU = { x: 1, y: 0.62 };

// Drafts show only on this computer, never on the published site. Add ?visitor to see the public version.
const drafts = ["localhost", "127.0.0.1"].includes(location.hostname) && !new URLSearchParams(location.search).has("visitor");
const visible = (item) => item.review === "reviewed" || drafts;

const load = async (file) => {
  const res = await fetch(`data/${file}`);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return res.json();
};

let people, sentences;
let sounds = {}; // Korean sentence -> how it sounds, in English letters
const state = { sentence: null, person: null }; // the one place that says what is selected
const spots = {}, radios = {};
let marker = { x: 0, y: 0 }, glide = 0;

const entryFor = (person) => state.sentence.entries.find((e) => e.relationship === person.id);

/* Sentence */
let shown = new Map(); // slot -> { text, node } from the last render

function renderSentence() {
  const entry = entryFor(state.person);
  const p = $("korean");
  const before = new Map([...shown].map(([slot, s]) => [slot, { text: s.text, left: s.node.getBoundingClientRect().left }]));
  shown = new Map();

  // Screen readers get the whole sentence; the split version is only for the eye.
  p.replaceChildren(el("span", { className: "vh", textContent: entry.korean }));
  const line = el("span", { ariaHidden: "true" });
  for (const seg of entry.segments) {
    if (seg.text.startsWith(" ")) line.append(" ");
    const node = el("span", { className: "seg", textContent: seg.text.trim() });
    line.append(node);
    shown.set(seg.slot, { text: seg.text, node });
  }
  if (sounds[entry.korean]) p.append(el("span", { className: "say", lang: "en", textContent: `Say it: ${sounds[entry.korean]}` }));
  p.append(line);

  const changed = (seg) => before.size > 0 && before.get(seg.slot)?.text !== seg.text;
  $("parts").replaceChildren(...entry.segments.map((seg) =>
    el("li", { className: changed(seg) ? "changed" : "" }, el("span", { lang: "ko", textContent: seg.text.trim() }), " ", seg.note)));
  placeParts();

  $("who").textContent = `${state.person.label}.`;
  $("context").textContent = entry.context;
  if (entry.also) $("context").append(" You could also say ", el("span", { lang: "ko", textContent: entry.also }), sounds[entry.also] ? ` (${sounds[entry.also].replaceAll("-", "\u2011")})` : "");
  if (entry.review !== "reviewed") $("context").append(" ", el("em", { textContent: "(Draft wording)" }));

  if (still.matches || !before.size) return;
  for (const seg of entry.segments) {
    const { node } = shown.get(seg.slot);
    if (changed(seg)) {
      node.animate([{ opacity: 0, transform: "translateY(0.22em)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE });
    } else {
      const dx = before.get(seg.slot).left - node.getBoundingClientRect().left;
      if (Math.abs(dx) > 0.5) node.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 260, easing: EASE });
    }
  }
  $("context").animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220 });
}

// Each note sits under its part of the sentence.
function placeParts() {
  const items = [...$("parts").children];
  [...shown.values()].forEach(({ node }, i) => {
    items[i].style.setProperty("--l", `${node.offsetLeft}px`);
    items[i].style.setProperty("--w", `${node.offsetWidth}px`);
  });
}

function fitSentence() {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `700 100px ${getComputedStyle(document.body).fontFamily}`;
  const widths = state.sentence.entries.filter(visible).map((e) => ctx.measureText(e.korean).width);
  $("korean").style.setProperty("--fit", (Math.max(...widths) / 100 + 0.1).toFixed(2));
}

/* Field */
function placeMarker(x, y) {
  marker = { x, y };
  $("marker").style.left = `${x * 100}%`;
  $("marker").style.top = `${y * 100}%`;
  $("tie").setAttribute("x2", `${x * 100}%`);
  $("tie").setAttribute("y2", `${y * 100}%`);
}

function glideTo({ x, y }) {
  cancelAnimationFrame(glide);
  if (still.matches) return placeMarker(x, y);
  const from = marker, start = performance.now();
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / 280)), k = 1 - (1 - t) ** 3;
    placeMarker(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
    if (t < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}

const available = () => people.filter((p) => { const e = entryFor(p); return e && visible(e); });

// The person nearest to a point. While dragging, the current one holds on a little so the text doesn't flicker.
function nearest(x, y, hold = 1) {
  const { width, height } = $("plane").getBoundingClientRect();
  const distance = (p) => Math.hypot((p.x - x) * width, (p.y - y) * height) * (p === state.person ? hold : 1);
  return available().reduce((a, b) => (distance(b) < distance(a) ? b : a));
}

function pointIn(e) {
  const r = $("plane").getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}

function setUpField() {
  const handle = $("marker"), field = $("field");
  let grab = null;
  handle.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    cancelAnimationFrame(glide);
    const p = pointIn(e);
    grab = { x: marker.x - p.x, y: marker.y - p.y };
    handle.setPointerCapture(e.pointerId);
    field.classList.add("dragging");
  });
  handle.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const p = pointIn(e);
    placeMarker(Math.min(0.94, Math.max(0, p.x + grab.x)), Math.min(1, Math.max(0, p.y + grab.y)));
    const next = nearest(marker.x, marker.y, 0.85);
    if (next !== state.person) { state.person = next; render(); }
  });
  const drop = () => {
    if (!grab) return;
    grab = null;
    field.classList.remove("dragging");
    glideTo(state.person);
    announce();
  };
  handle.addEventListener("pointerup", drop);
  handle.addEventListener("pointercancel", drop);
  field.addEventListener("click", (e) => {
    if (handle.contains(e.target)) return;
    const p = pointIn(e);
    choose({ person: nearest(p.x, p.y) });
  });
}

/* State */
function render() {
  renderSentence();
  const open = available();
  for (const p of people) {
    spots[p.id].classList.toggle("on", p === state.person);
    spots[p.id].classList.toggle("off", !open.includes(p));
    radios[p.id].checked = p === state.person;
    radios[p.id].disabled = !open.includes(p);
  }
}

function announce() {
  $("status").replaceChildren(`${state.person.label}: `, el("span", { lang: "ko", textContent: entryFor(state.person).korean }));
}

// Every finished choice comes through here: radio, click or sentence menu.
function choose({ sentence = state.sentence, person = state.person }) {
  const newSentence = sentence !== state.sentence;
  Object.assign(state, { sentence, person });
  if (!available().includes(state.person)) state.person = available()[0];
  if (newSentence) fitSentence();
  render();
  glideTo(state.person);
  announce();
}

/* Try it */
function answers(scenario, result, mine) {
  const box = el("div", { className: "answers" }, el("h4", { textContent: "What Korean speakers said" }));
  const counts = scenario.options.map((o) => result?.responses?.[o.id] ?? 0);
  const total = counts.reduce((a, b) => a + b, 0);
  if (!result?.respondents || !total) {
    box.append(el("p", { textContent: "No answers have been collected yet." }));
    return box;
  }
  box.append(el("p", { textContent: `${result.respondents} ${result.respondents === 1 ? "person" : "people"} answered.` }));
  box.append(el("ul", {}, ...scenario.options.map((o, i) => {
    const share = `${Math.round((counts[i] / total) * 100)}%`;
    const bar = el("i");
    bar.style.setProperty("--share", share);
    return el("li", { className: o === mine ? "mine" : "" },
      el("span", {}, el("b", { lang: "ko", textContent: o.korean }), `${counts[i]} (${share})${o === mine ? ", your choice" : ""}`), bar);
  })));
  for (const comment of result.comments ?? []) box.append(el("blockquote", { textContent: comment }));
  return box;
}

function renderScenarios(scenarios, survey) {
  $("try").hidden = !scenarios.length;
  $("scenarios").replaceChildren(...scenarios.map((s) => {
    const heading = el("h3", { id: `s-${s.id}`, textContent: s.situation });
    const reply = el("div", { ariaLive: "polite" });
    const group = el("fieldset", {}, ...s.options.map((o) => {
      const input = el("input", { type: "radio", name: s.id });
      input.addEventListener("change", () =>
        reply.replaceChildren(el("p", { className: "perception", textContent: o.perception }), answers(s, survey?.scenarios?.[s.id], o)));
      return el("label", { className: "choice" }, input, el("span", { lang: "ko", textContent: o.korean }), ...(sounds[o.korean] ? [el("small", { className: "say", textContent: sounds[o.korean] })] : []), el("small", { textContent: o.tone }));
    }));
    group.setAttribute("aria-labelledby", heading.id);
    return el("div", { className: "scenario" }, heading, el("div", {}, group, reply));
  }));
}

/* Start */
async function start() {
  // A missing survey file only means there are no answers yet, so it must not stop the page.
  const [data, survey] = await Promise.all([load("sentences.json"), load("survey-results.json").catch(() => null)]);
  people = data.relationships;
  sentences = data.sentences.filter((s) => s.entries.some(visible));
  if (visible(data.pronunciations)) sounds = data.pronunciations.lines;
  renderScenarios(data.scenarios.filter(visible), survey);
  $("drafts").hidden = !drafts;
  if (!sentences.length) {
    $("message").textContent = "The Korean on this page is still being checked by native speakers. Please come back soon.";
    return;
  }

  for (const p of people) {
    spots[p.id] = el("span", { className: "spot" }, el("b", { textContent: p.label }));
    spots[p.id].style.cssText = `left:${p.x * 100}%;top:${p.y * 100}%`;
    radios[p.id] = el("input", { type: "radio", name: "person" });
    radios[p.id].addEventListener("change", () => choose({ person: p }));
    $("people").append(el("label", {}, radios[p.id], p.label));
  }
  $("tie").parentElement.after(...Object.values(spots));

  const menu = $("sentence");
  menu.append(...sentences.map((s, i) => new Option(s.english, i)));
  menu.selectedIndex = 0; // browsers restore the old choice after a reload
  menu.addEventListener("change", () => choose({ sentence: sentences[menu.value] }));

  state.sentence = sentences[0];
  state.person = available()[0];
  $("message").hidden = true;
  $("stage").hidden = false;

  // Load every Korean glyph up front, so a change never flashes a different font.
  const glyphs = [...new Set(sentences.flatMap((s) => s.entries.map((e) => e.korean)).join(""))].join("");
  const measure = () => { fitSentence(); placeParts(); };
  document.fonts.load('700 1em "Pretendard Variable"', glyphs).then(measure, () => {});
  fitSentence();
  render();
  placeMarker(state.person.x, state.person.y);
  setUpField();
  addEventListener("resize", placeParts);
}

start().catch((error) => {
  console.error(error);
  $("stage").hidden = true;
  $("message").hidden = false;
  $("message").textContent = "The sentences didn't load. Please reload the page.";
});
