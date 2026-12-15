---
name: external-review
description: "Get a second opinion from another vendor's model through its CLI: Codex or Gemini from Claude, Claude from Codex. Use for a new concept or data model, when the user corrects the same thing twice, or when asked."
---

# External review

A model from another vendor has other blind spots. Spend it on what your own
loop cannot see; CI, the targeted tests, and `review-change` have already
run. It sees only what you hand it, so the brief carries everything.

## 1. Brief

Write `.context/external-review/<job>-<yyyymmdd-hhmm>.md`: the outcome in the
user's own words, the base ref and scope (or the open question), the plan and
the shipped baseline, the claims that must hold for the change to be right,
what your checks proved and what they leave out, and the trade-offs the user
accepted. Leave out your conclusions; the other model should break them, not
confirm them.

## 2. Run

Pick the ask:

- Review: "Hill-climb on this change as a second opinion. Our checks passed,
  so find what they miss: bugs our tests never exercise, conceptual mistakes,
  bloat and a simpler design, what we overlooked. Challenge the premise and
  attack each claim. Prove every finding with a `file:line` trace, or a
  failing probe where you can run one, and label the rest hypotheses. Climb
  from your strongest finding until a round adds nothing new. Lead with the
  verdict."
- Oracle, for a concept, a diagnosis, or a goal review: "Answer the brief as
  the oracle in `.claude/agents/oracle.md`."

Run one CLI of a vendor other than your own, from the repository root, in the
background, and continue independent work. `<stamp>` paths sit under
`.context/external-review/`.

Codex, read-only:

```bash
codex exec -m gpt-6-astra -c model_reasoning_effort=high -s read-only \
  -o <job>-<stamp>.out "<ask> The brief is on stdin." < <job>-<stamp>.md
```

Gemini through Antigravity. Keep `-p` last: it takes the next word as its
prompt, and print mode ignores stdin, so the prompt names the brief's path.
This run can write, so the prompt names the one folder it may write to:

```bash
agy --model gemini-4-neon-medium --dangerously-skip-permissions \
  -p "<ask> The brief is <brief path>. Write only under .context/external-review/." \
  > <job>-<stamp>.out
```

Claude, read-only (it needs network, so from Codex run it outside the sandbox):

```bash
claude -p --model claude-opus-5-5 --effort high --permission-mode dontAsk \
  --allowedTools "Read,Grep,Glob,Bash(git diff *),Bash(git log *),Bash(git show *),Bash(git status *),Bash(rg *),Bash(ls *)" \
  "<ask> The brief is on stdin." < <job>-<stamp>.md > <job>-<stamp>.out
```

One process per job: a slow run is no reason to start another.

## 3. Use the answer

Treat each finding as a claim, as `review-change` does in Fix the findings:
rerun its probe or walk its trace yourself, then accept it or reject it in
one line. In the handover, name the job, the model, the verdict, and what it
found that your own checks missed.
