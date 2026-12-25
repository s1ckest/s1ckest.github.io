// Checks the content files after an edit. Run: node how-close-are-we/check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`data/${f}`, import.meta.url), "utf8"));
const { relationships, sentences, scenarios, pronunciations } = read("sentences.json");
const survey = read("survey-results.json");
const status = (item, where) => assert(["draft", "reviewed"].includes(item.review), `${where}: review must be "draft" or "reviewed"`);
const people = relationships.map((r) => r.id);
let drafts = 0;

for (const s of sentences) {
  assert.deepEqual(s.entries.map((e) => e.relationship).sort(), [...people].sort(), `${s.id}: needs one entry per person`);
  for (const e of s.entries) {
    const where = `${s.id} / ${e.relationship}`;
    status(e, where);
    drafts += e.review === "draft";
    assert.equal(e.segments.map((g) => g.text).join(""), e.korean, `${where}: the segments don't add up to the sentence`);
    assert.equal(new Set(e.segments.map((g) => g.slot)).size, e.segments.length, `${where}: two segments share a slot`);
    assert(e.also === undefined || (e.also && e.also !== e.korean), `${where}: "also" must be a different sentence, or left out`);
    assert(e.context && e.segments.every((g) => g.note && g.kind), `${where}: an explanation is missing`);
  }
}
for (const c of scenarios) {
  status(c, c.id);
  drafts += c.review === "draft";
  const result = survey.scenarios[c.id];
  if (!result) continue;
  assert.deepEqual(Object.keys(result.responses).sort(), c.options.map((o) => o.id).sort(), `${c.id}: survey answers don't match the options`);
  const total = Object.values(result.responses).reduce((a, b) => a + b, 0);
  assert.equal(total, result.respondents, `${c.id}: the answers add up to ${total}, but respondents is ${result.respondents}`);
}
status(pronunciations, "pronunciations");
drafts += pronunciations.review === "draft";
const korean = new Set([...sentences.flatMap((s) => s.entries.flatMap((e) => [e.korean, e.also])), ...scenarios.flatMap((c) => c.options.map((o) => o.korean))].filter(Boolean));
assert.deepEqual(Object.keys(pronunciations.lines).sort(), [...korean].sort(), "pronunciations: needs exactly one line for each Korean sentence on the page");
assert(Object.values(pronunciations.lines).every((v) => /^[a-z -]+\??$/.test(v)), "pronunciations: use English letters, spaces and hyphens");
console.log(`Content is valid. ${drafts} items are still drafts and hidden from visitors.`);
