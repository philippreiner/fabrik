---
name: journey-map
description: "Journey map of a built feature in the running app: numbered steps from setup to daily use, each with a screenshot and a `vernunft` verdict, on a page the user answers in. Use when asked for a journey or journey map of a feature, or when a journey feedback block is pasted."
---

# Journey

A cognitive walkthrough of the running app as one persona. The user reads the page cold, answers by step number, and pastes one block back. `qa` checks one change against a baseline and fixes it; a journey covers a whole feature on request, has no baseline, and fixes nothing.

## 1. Frame

State the frame in one line and continue; ask only when the feature or persona is unclear.

- Read `PRODUCT.md` and the feature's plan in `docs/plans/`.
- One persona with a real name, role, and job.
- Groups: Setup on an empty object, Daily on a mature one with a messy Day 30 (conflicts, stale items, 15+ rows), and a handover group per role boundary, such as manager to contributor, agent to manager, or manager to executive.
- Four moments in every journey, marked `moment` on 2 to 4 steps: Cold start (find the feature, start from existing work), the Monday question (the weekly check), Verify and correct (open a seeded agent write or conflict, follow its evidence, override it; a paid run stays off, seeded output is still walked), and Handover and recovery (one role boundary, one mistake, its undo).
- Each step is one sentence in the persona's words with a real name, amount, and date.
- Everything a step cannot reach goes under Not covered with its reason.

Done when the persona, the groups, 10 to 18 steps covering the four moments, and Not covered are written down.

## 2. Walk and capture

Find the dev server and sign in as `docs/development/setup.md` says; drive the app as in `qa` "The browser". Use a seeded account for each role and one browser session name per role.

- Write only what the persona does through the UI, on this worktree's database. A write that needs SQL, a reset, or another worktree is the user's call.
- Show a paid or outward feature (model runs, mail, a connected source) up to its control and list it as a Decision.
- Re-snapshot after every page change; pick a combobox option from the fresh snapshot and read its value back before the screenshot.
- Save one 1440x900 shot per step as `.context/journey/<slug>/<n>-<name>.png`. Crop to the sheet or message when that is the step's subject.
- Keep the repo read-only and ship the page before any heavy check.

Done when every step has a shot you opened that shows what "On screen" says, every write is confirmed after a reload and listed with its undo path, and every session is closed (stop the dev server only if you started it).

## 3. Judge with `vernunft`

Load `vernunft` once. Per step, write the straight-face sentence first: the persona's own words, quoted, with no term of ours. The verdict follows from it.

| Verdict | Means | Row carries |
| --- | --- | --- |
| Works | The sentence is true as it stands | the sentence only |
| Polish | True, and one small change makes it better | plus the fixes; pattern and known product optional |
| Fix | A first-time persona would be surprised | plus the pattern and the known product |
| Fix first | The persona acts on a wrong belief | same as Fix |

A Fix or Fix first row names the `vernunft` pattern and the product the persona knows (Jira, Excel, Google Docs); every non-Works row has 1 to 3 fixes, each naming a control and the change in one line. A decision the user owns goes to Decisions with options and your pick.

Trust and evidence, on a step with a derived number, an agent write, a conflict, or shared state: can the persona prove where it came from in one click, tell who or what wrote it, and override it without the next run undoing it? A no is at least Fix.

Each group gets one `summary` line: did the persona leave with the answer they came for, and what did it cost in clicks at real volume?

Done when every row has its sentence and verdict, every non-Works row has its fixes, every Fix has its pattern and known product, and every group has its summary.

## 4. Build and show

Write `.context/journey/<slug>/journey.json` in the shape of `example.json`, then run `node .agents/skills/journey-map/scripts/build.mjs <slug>`. Fix every error it reports. The page is `.context/artifacts/<slug>-journey/index.html`: give the user its path, or publish the folder where your harness shows pages inline (in Conductor, `PublishArtifact`).

The reply opens with the overall verdict in the user's words, then the page, the top three fixes, and every open decision.

Done when the build passes and the reply carries all four.

## 5. When a feedback block comes back

The block starts `Journey feedback: <slug> v<n>` and has lines like `7.1 Do`, `D2 option 1`, `15 note: ...`. List every line as build, skip, or open. A `Do` authorizes that fix, built as normal work where `qa` applies. For v2, edit `journey.json`, bump `version`, and build again.
