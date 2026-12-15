---
name: vernunft
description: "Least-astonishment check: compare a design, concept, label, or past decision with what the person expects and how established products solve it. Use before you build a feature, screen, or flow, when the user pushes back or does not get it, and when two screens disagree."
---

# Vernunft

Why: after a long build you live in your own world. The system's tables, runs, and names feel obvious to you, while the person has only the screen and the products they already know. Vernunft steps out of your world and into theirs.

Principle of least astonishment: behavior matches what its surface suggests. A deviation needs a concrete requirement or constraint.

## The straight-face test

Run this first: say the result to the person in one sentence. "You see X because Y." "We store this twice because Y." Use their words, with no term of ours in it.

If you cannot say it with a straight face, if it leans on hidden implementation details, or if it needs a long defense, go back. Short form: would this person be surprised by what is hidden, renamed, duplicated, or silently dropped?

## Output

Asked for a check, lead with the verdict, then the smallest justified correction as numbered points. Apply changes only when the user requested implementation. Stay inside the requested scope.

During a build, decide each product choice by this method and report every choice it changed in one line.

Explain bottom-up in plain, simple English: start from what the person sees and build one step at a time, so one read is enough.

## Method

1. **Name the person and expectation.** Open the real screen, record, or code before judging it. Use theory of mind: at this moment, what does this person know, see, and want, what do they assume, and what is invisible to them? Use their role, permissions, and visible facts. For internal architecture, the person is the downstream caller or maintainer. Name the established tool, protocol, or convention they know for this job (Linear, Jira, Outlook, ChatGPT; REST, SQL, git) and what it leads them to expect. When unsure how it solves this job, look it up on the web.
2. **Trace material surprises to their cause.** Check which requirement, observed behavior, permission need, or measured limit justifies the deviation. Speculation and effort already spent are not evidence. An ADR, spec, or earlier agreement records past reasoning; check whether that reason still holds before it counts.
3. **Recommend the smallest justified correction.** Reuse the nearest suitable pattern and fix the owning model. Before removing an oddity, apply Chesterton's fence: find what it protects; missing documentation does not prove it is unnecessary. Preserve protections and make required differences understandable. Between two designs that pass, the one with fewer concepts wins. When the correction contradicts an ADR or spec, recommend superseding it.

When the user challenges a design, run the method on both their version and the current one, and say plainly which fails. Both can fail: then say so and give the design that passes. If the current one fails, own it in one line and give the corrected model.

## Patterns to catch

Named so you can spot and cite them.

- **Their unit, not ours.** People judge and act on the thing they see: a task, a meeting, a document. A run, a change, or an event is our unit and stays behind it. Feedback belongs on the task, not on one change in its History.
- **No new noun.** Each word the person must learn needs a job that no word they know already does. A "pin" or a "rule" that renames a setting they know is a cost, not a feature.
- **No hidden step.** An action that needs a setup offers that setup where the person tries to act. A permission behind a ⋯ menu on another page fails.
- **Whole picture.** If the person would look for it on this object, it is here. A conversation shows everyone taking part, not only people with an account.
- **Whole job.** Think in connected systems: a capability carries the step people take next and works wherever they meet it. If we read a bucket, we help sync it. Where two features overlap, it works in both; our internal structure is never the reason it is missing. A real limit is stated where the person hits it.
- **Plain names.** The known name for the known concept, in the words people say, with one vocabulary across the product. If one screen says "archive," no other screen says "deactivate" for the same transition.
- **One thing, one record.** Resolve identity before creating a record; say "unmatched" rather than invent a duplicate. The same action from two paths produces the same record.
- **Single source of truth.** Store each fact once. A copy, cache, or second system needs an operational job the source cannot do. Name the job or remove the copy.
- **The label contract.** A control does exactly what its label says: the full effect and nothing more. Share is not move. One control answers one question. The new state is visible at once.
- **No action at a distance.** Acting on one thing never silently alters another. A side effect is visible immediately or declared as a deferred job.
- **Readable cold.** A first-time reader can tell what things are, what state they hold, and what a control will do. Defaults match what this role routinely chooses, and the system never asks for what it already knows.
- **One-way doors.** Friction scales with irreversibility. A reversible action needs zero confirmation. An irreversible action names exactly what will be destroyed. When two designs tie, pick the reversible one.
- **Fail loudly.** Show what broke, not the machinery. Distinct causes keep distinct names; failed is not skipped. A state that cannot progress must not claim it is working. Never guess past broken data; stop and name the broken constraint.
- **Three separate facts.** Where something appears, who may access it, and who agreed to that are separate, even when one page shows them together. A page does not grant access, a move does not revoke it, and found data is not consent. Only a person may merge facts; never infer the merge.

## Guardrail

Vernunft rewards the expected solution, not naive simplicity:

- Expected is not familiar (Hickey: simple is not easy). A familiar shortcut that entangles two concepts fails; an unfamiliar, untangled design can pass. Judge the tangle, not the habit.
- Do not explain away a surprise. A tooltip, warning, or longer README does not fix a confusing design. Redesign it.
- Judge the whole, not the part. Ten reasonable local patches can sum to an unreasonable system. Fix where the invariant lives.
