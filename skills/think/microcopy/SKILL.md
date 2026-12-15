---
name: microcopy
description: Write or review UI labels, button text, helper text, errors, and their translations. Interface strings belong here; longer prose belongs to write-human.
---

# Microcopy

Write for competent professionals who scan, act, and move on. The best
label is the one the screen does without; the next best is short, plain, and
names what happens.

## Budget

Count before you write. A test can hold the budget: one that fails on filler phrases and on a growing number of long strings.

- Button, tab, menu item: one to three words.
- Title: up to five words.
- Helper text: none by default. When the control cannot be used without it, one line of up to eight words.
- Error, empty state, confirmation body: up to two short sentences.
- Every language keeps the same budget: restructure the sentence to meet it.

Strings a user cut, and what stayed:

| Written | Kept |
| --- | --- |
| "Upload file" with a second label under it | "Upload file" |
| "Applies to you only" under a profile setting | nothing: the page is the profile |
| "Parts of this project to filter by" | nothing: the control shows its options |
| Two sentences under a switch on what off means | nothing: a switch needs no explanation |

## Principles

- Every label earns its place. Keep the number of visible labels and distinct terms low. Each helps users identify, decide, or act.
- Consistency reduces thinking. One concept, one name; one action, one verb; one state, one term. The same pattern says the same thing on every screen. When a rename lands, let a test fail on the retired word.
- Scannable at a glance. Front-load the action or object. Siblings in a menu, row, or tab bar share structure and similar length.
- Predictable. The label names the outcome, and the result matches it. A user can say in one sentence what the control does.
- Plain words. The user's words and the Words in `PRODUCT.md`, about their work, not about the interface or the product.
- Safety through language. Make consequences explicit where permissions, data, or reversibility matter.
- Default to calm. State facts and a path forward.
- Let design do its work. Use hierarchy and context; flag a confusing layout instead of explaining it with more copy. Preserve accessible names and necessary instructions.

## 1. Does it need words?

Try to remove before you write:

- The title, layout, or value already says it: no label. This covers eyebrows, section labels that repeat the title, counts above the rows they count, and "Status:" before a status badge.
- Helper text, taglines, and secondary labels: delete them. If the decision loses nothing, they stay deleted.
- A screen that needs them to make sense: fix the layout. Copy that explains a design does not fix it.

A word stays when it helps the user identify, decide, or act, or when it is an accessible name.

## 2. Labels

- Reuse first. Search the message catalog for the same action or object; shared verbs come from one shared namespace.
- A label taken from a click dummy, spec, or model name is a draft: check it against the Words in `PRODUCT.md` and the word the tools named there would show.
- Name the outcome, not the mechanism: "Export report", not "Run export job".
- Shortest unambiguous label in place. A menu on an object implies the object: "Rename", "Delete". Keep the noun when siblings differ by object ("New meeting", "New project"), in confirmation titles, and on destructive buttons. Test: read the menu aloud without its trigger.
- Create actions by room. A page head names its object with a plus: "New task"; a head menu of several kinds is "Add" with a chevron. A section or column head gets a bare plus whose accessible name says "Add column". The end of a list reads "Add step". The sheet it opens is titled "New task" and submits "Create task".
- Let values describe themselves: "3 waiting meetings", not "Waiting: 3". Property panels keep their label column.
- A label names the kind of fact its value gives. When the value opens with the label's word ("Raises: Raises a risk for…"), rename the label ("Trigger").
- A span of time reads "≤ 8 weeks" or "within 8 weeks"; "in 8 weeks" names one day.
- Keep the item and its parent distinguishable using the established component's hierarchy. Word facts so their relationship is clear, such as "Step 2 of 5".
- A fact true for every row of a list is said once above the list, preferably as the label of the control that changes it ("Internal only").
- Sentence case, product nouns included: "No open risks", "3 checks", "this project". No trailing period on a single sentence, no emojis.
- Toggles name the on state. An ellipsis means more input follows ("Export as…").
- Icon-only buttons carry an `aria-label` naming the action; universal icons such as close and back get no tooltip.

## 3. Helper text and tone

- Talk about the user's work. Copy that narrates the screen ("Here you can…") or credits the product ("by Acme") gives way to the fact the user needs.
- A label that needs a tooltip to explain it gets renamed.
- Helper text is one short line on what will happen. Reassurance and how it works belong in documentation.
- Bottom line first: a sentence opens with the consequence or next step; cause, condition, and reassurance follow ("The file could not be read. Save it as .xlsx and try again.").
- Tooltips define a term. An instruction that prevents an error stays visible.
- Confirm outcomes plainly: "Project saved". Marketing, enthusiasm, apology, and urgency the system cannot back up read as noise.
- Placeholders show a format example or the default value, never a state ("No title" reads as a value); the label sits outside the field.

## 4. Errors, empty states, confirmations

- Error: what happened and the next step, in user words. Offer only remedies that exist and timeframes the system knows.
- Empty state: why it is empty and the next action, in one or two lines.
- Missing value: name it ("No date", "Not set", "Jira not connected"), never a blank. A trailing date says what it is: "Due 15.04.".
- Confirmation: the title asks the exact question ("Delete 5 users?"), the body states the consequence and whether it can be undone, and the button repeats the action ("Delete users") beside Cancel.

## 5. Other languages

Write the translation from what the screen does, the way a product team native in that language writes it from scratch. The source string tells you the meaning; its sentence shape stays in the source language.

- Feature names keep the term the translation file already uses; reuse it rather than translating again.
- People and records use the words of the office suite your users live in (in German Microsoft 365: Teilnehmer, Empfänger, Absender, Organisator).
- A loan word and its native twin in one feature read as one thing: pick one per concept.
- A state takes the word of its object: a task is done, a risk is resolved.
- A longer language shortens by restructuring, not abbreviating; check that buttons and tabs still fit.
- Read each string aloud, alone, as you would say it to a colleague at their desk. Rewrite what you would say differently.

German, as the worked example:

- Name the thing where English says it, its, or this: "Das Meeting wird nicht aufgezeichnet", "Bisher nur für Sie sichtbar", "Noch keine Meetings".
- A consequence is a full sentence with the object as its subject: "{email} wird aus diesem Arbeitsbereich entfernt". The verb-first line ("Schreibt die Zusammenfassung jedes Meetings") belongs to lists that say what a role or an agent does.
- A relative clause or a short noun phrase carries the detail: "Meetings, die Sie organisieren", "Zeilen für den Import".
- Verbs carry the action: "Ohne ID zählt der Titel", "Melden Sie sich an, um beizutreten".
- One idea per sentence, each ending on a period.
- A limit states itself: "Bitte 2 bis 80 Zeichen eingeben", "Höchstens 4.000 Zeichen".
- A sentence that names a control quotes its label: "unter „Dateien“", "„Übernehmen“ füllt das Formular".
- One form of address, consistently (formal "Sie" for business software). Buttons use object then infinitive: "Datei löschen", "Änderungen speichern".

## Translation files

- Write each sentence as one string with its variables and plurals; word order differs per language.
- Preserve meaning, severity, placeholders, plurals, and the file's structure.
- Keep existing keys, namespaces, and nesting. New keys are stable, descriptive, and reusable.

## Priority when phrasings compete

1. Clear action and accurate consequences
2. Consistency with existing labels
3. Brevity
4. Tone

Done when every new or changed string reads right in its surrounding UI in every locale: the user can tell what will happen, the same thing has the same name, and no word can go without losing meaning.
