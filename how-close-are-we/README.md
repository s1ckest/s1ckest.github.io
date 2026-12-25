# How close are we?

An interactive page about how a Korean sentence changes with the person you're talking to. Plain HTML, CSS, JavaScript and JSON. No build step, no server, no outside requests.

## Preview

From the portfolio folder:

```bash
python3 -m http.server 8000
```

- http://localhost:8000/how-close-are-we/ shows everything, with drafts labeled.
- http://localhost:8000/how-close-are-we/?visitor shows what visitors will see.

Opening `index.html` as a file doesn't work, because browsers block pages from reading JSON that way.

## Approve or change the Korean

Everything is in `data/sentences.json`. Each sentence has one entry per person.

- `korean`: the whole sentence.
- `segments`: the same sentence in parts. Joined together, the `text` values must equal `korean`, spaces included. Split only between whole syllables.
- `slot`: the job of a part, such as `word` or `end`. When you change the person, a part whose slot and text both stay the same doesn't move.
- `note`: the short explanation under that part.
- `context`: the plain-English sentence about the situation.
- `also`: optional. A second sentence that works just as well. It's shown after `context` as "You could also say …".
- `review`: `"draft"` or `"reviewed"`. **The published page shows only `"reviewed"` entries.** Change it after native speakers have approved the wording, the split and the explanations.

`pronunciations` in the same file says how each sentence sounds, in English letters. It follows the spoken sound, not the official spelling system. It has one `review` value for the whole list. If you change a Korean sentence, add its line here too.

`scenarios` in the same file holds the "Try it yourself" situations. They have a `review` value too.

Drafts are hidden on the page, but the JSON file itself is public once it's pushed.

After any edit, run:

```bash
node how-close-are-we/check.mjs
```

## Add the survey results

Edit `data/survey-results.json`. For each situation, fill in how many people answered and how many chose each option:

```json
"coffee": {
  "respondents": 0,
  "responses": { "casual": 0, "polite": 0, "formal": 0 },
  "comments": []
}
```

The answers must add up to `respondents`. While it's 0, the page says that no answers have been collected yet. Percentages are worked out for you. Only add comments that people agreed to share, without names.

## Publish

1. Have native speakers review the content, and set the approved entries to `"reviewed"`.
2. Run `check.mjs` and look at the `?visitor` page.
3. `og.jpg`, the picture shown when the link is shared, contains 식사하셨어요? Make sure that line is approved, or replace the picture (1200 × 630).
4. Update "Where it stands" in `work/how-close-are-we.html`, which says other Korean speakers have not reviewed the lines yet. The pictures in `img/how-close-are-we/` show Korean too, so remake them if those lines change.
5. Merge into `main`. GitHub Pages publishes it.

## Font

Pretendard 1.3.9 by Kil Hyung-jin, SIL Open Font License (`fonts/LICENSE.txt`). It's split into 92 small files, and browsers download only the ones the page needs.
