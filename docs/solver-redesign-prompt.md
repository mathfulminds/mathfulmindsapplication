# Solver redesign: instructions for Claude Code

You are working in the Mathful Minds repository (Next.js, `src/components/solver/StepSolver.tsx`, skills in `src/lib/skills/`). Read `CLAUDE.md`, `AGENTS.md`, and `src/lib/skills/types.ts` before you start.

This document lists decisions the owner has already made. Follow them as written. Where it says "owner approval", stop and wait.

## How to start

1. Save these instructions, unchanged, as `docs/solver-redesign-prompt.md` in the repository, so later sessions can read them.
2. Ask the owner about the four items under "Assumptions the owner has not explicitly confirmed" and wait for answers. Record the answers in that same file.
3. Then do Phase 1 only, and stop when it's done.

In a later session, when the owner says "continue", read `docs/solver-redesign-prompt.md`, check which phases are finished, and start the next one.

## Ground rules

- Keep the existing rule-based engine. Do not change how any skill computes its math, and do not add an AI solver.
- Work on a new branch. Do not touch `main`.
- Work in the phases below, in order. Stop at the end of each phase, summarize what changed, and wait for the owner before starting the next.
- The owner is a math teacher, not a programmer. Report in plain language, and show student-facing wording exactly as it will appear.
- If a decision here conflicts with what you find in the code, or a case isn't covered, ask. Do not guess.
- Do not reorder or rewrite the problem a student typed. That existing principle stays.

## Assumptions the owner has not explicitly confirmed

Confirm these with the owner at the start. Each is the recommended default.

1. When the next line of work is below the visible screen, the page scrolls to it automatically, slowly and smoothly. It never scrolls otherwise.
2. The minimum size for shrunken work is 75% of normal. Below that, the work wraps.
3. In the elimination skill, two answer choices are both marked correct when either is equally good (`choose_variable`, `choose_substitute_equation`). Keep this.
4. The "reason" wordings marked "derived" in Phase 2 were derived from the owner's phrases and need a final yes.

### Owner's answers (recorded 2026-11-21)

1. Confirmed. Auto-scroll slowly and smoothly to the next line only when it is below the visible screen; never scroll otherwise.
2. Confirmed. Minimum size is 75% of normal; below that the work wraps.
3. Confirmed. Keep two choices marked correct in `choose_variable` and `choose_substitute_equation`.
4. Confirmed. Both derived wordings approved exactly as written: "Subtracting undoes addition." and "Multiplying by the reciprocal undoes the fraction. A reciprocal is a flipped fraction."

---

## Phase 1: Tests

There is no test runner today. Add one (Vitest is fine) and add these before changing anything else.

1. **Generator checks.** For every `generate…Instance` export, run it many times with a seeded random source (stub `Math.random`). Check that it never throws, every step has at least one correct choice, no step has duplicate choice text, and every wrong choice has a `misconceptionTag`.
2. **Snapshots of current behavior.** Save seeded snapshots of each skill's steps so later phases show exactly what changed.
3. **Typed-problem routing.** Feed a set of typed equations through `parseEquation` and `routeEquation`, and check each lands on the expected skill.

Later phases add more tests. Each is named in its phase.

## Phase 2: Review documents (owner approval required)

Produce these four documents from the actual code. Build nothing from them until the owner has corrected and approved each one. Put them in a `docs/review/` folder as plain tables.

### 2a. Step types: choice or calculation

List every step type (every distinct `stepId` pattern across all skills, about 120). For each, give one real example question and label it:

- **Choice:** the student decides what to do ("What undoes +5?", "Does the inequality symbol flip?", "Which variable is easier to eliminate?"). Gets an action and a reason.
- **Calculation:** the student computes something ("What is 5 − 5?", "What is 2 · 3x?"). Gets one short phrase and no reason.

### 2b. Action and reason for every step type

Each existing `explanationOnCorrect` is replaced by two things:

- **Action:** always shown beside the work. For choice steps it is a command ("Divide both sides by 3"). For calculation steps it is one short phrase ("Opposites make 0.").
- **Reason:** shown only behind the Why? button. Only choice steps have one.

The action never repeats math that is visible in the work. Use the settled wordings below, and draft the rest in the same style.

| Step | Action | Reason (behind Why?) |
|---|---|---|
| Undo an added or subtracted term, grade 7 and up | Subtract 5 from both sides | Subtracting 5 undoes +5. |
| Undo an added or subtracted term, grade 6 | Subtract 5 from both sides | Subtracting undoes addition. (derived) |
| Opposites | Opposites make 0. | none |
| Combining | Combine. Bring down the rest of the equation. | none |
| Undo a coefficient | Divide both sides by 3 | Dividing undoes multiplication. |
| Coefficient becomes 1 | A number divided by itself is 1, so x is alone. | none |
| Multiply by a reciprocal | Multiply both sides by the reciprocal, 5/4 | Multiplying by the reciprocal undoes the fraction. A reciprocal is a flipped fraction. (derived) |
| Reciprocal makes 1 | A fraction times its reciprocal is 1, so x is alone. | none |
| Final calculation | Divide 15 by 3 | The sign rule below, only when at least one number is negative |
| No flip when adding or subtracting | Adding or subtracting never flips the symbol. | none |
| Swapping sides of an inequality | Swapping sides flips the symbol: 5 < x becomes x > 5. | none |
| Common denominator | 12 is the smallest number 4 and 6 both divide into. | none |

The sign rule has four versions:

- "Dividing numbers with the same sign gives you a positive answer."
- "Dividing numbers with different signs gives you a negative answer."
- "Multiplying numbers with the same sign gives you a positive answer."
- "Multiplying numbers with different signs gives you a negative answer."

When both numbers are positive, or the answer is 0, the step has no reason.

In inequality skills, "equation" becomes "inequality".

### 2c. Red explanations for wrong answers

There are about 104 distinct `misconceptionTag` values. Draft one short red explanation per tag, saying why that choice is wrong. Where the explanation needs the problem's numbers, write it as a template ("Adding 5 makes +10, not 0."). Follow the wording rules in Phase 3. Show each with a real example.

### 2d. Long questions

List every question template that runs over 12 words, with a shorter version beside it. Do not make a question vague to make it short. The worst cases are combining like terms in expressions and the quadratics skills.

## Phase 3: Wording

Apply across every skill, in questions, choices, actions, reasons, and red explanations.

- Short phrases. No long sentences.
- "You", never "we".
- Never "cancel". Use "undo".
- "Alone", never "isolated", "by itself", or "on its own".
- "Symbol" always means <, >, ≤, or ≥. "Sign" always means positive or negative. Replace "inequality sign" everywhere.
- Multiplication is the raised dot (`\cdot`). Remove ×, `\times`, and the plain middle dot written as text.
- All math in questions and choices is rendered in the math typeface. Today some skills write math as plain text.
- Operations in answer choices end in "-ing" ("Dividing both sides by 3"). Fix choices that use the command form ("Divide both sides by 7").
- Actions beside the work use the command form ("Divide both sides by 3").

Questions:

| Step | Wording |
|---|---|
| Undoing a term, grade 7 and up | "What undoes +5?" |
| Undoing a term, grade 6 | "What undoes adding 5?" |
| Flip check | "Does the inequality symbol flip?" |
| Swapping sides | "Does the symbol flip when you swap sides?" |
| Asking for a product | Always the symbol, never "multiplied by" in words |

**Grade 6 wording** applies only in the one-step equations skill, and only when every number in the problem is positive. Everything else uses the grade 7 wording.

**Tests to add:** a wording check that fails if any generated text contains "cancel", "we", "isolated", "by itself", "inequality sign", ×, or `\times`, or if an answer-choice operation doesn't end in "-ing".

## Phase 4: Elimination fix

In `systemsElimination.ts`, an equation that would be multiplied by 1 gets no scaling questions at all: no "What should you multiply Equation 1 by?" and no "What is 1 · 4x?". When neither equation needs scaling, go straight to adding or subtracting.

**Test to add:** no generated elimination problem contains a multiply-by-1 step.

## Phase 5: Layout

This is the largest change. It replaces the two-column page in `StepSolver.tsx`.

### One split for every skill

- Three columns: work 55%, explanations 20%, questions 25%.
- No skill sets its own widths. Remove the `panelRatio` and `questionPanelPadding` overrides (multi-step equations, `linearGeneral`, combining expressions, and the horizontal systems substitution layout).

### The work never moves

- Every line of work has its place from the first step, including lines that haven't appeared yet. A new line fills its reserved place and pushes nothing down.
- A line that changes (for example "3x = 15" becoming "3x/3 = 15/3") changes in the same spot.
- Space is reserved from the start for explanations, number lines, the factor-pair list, and distribution arrows.
- If any line in the problem needs shrinking to fit, the whole problem is drawn at that size from the first step. It never rescales partway through.
- Nothing that happens in the question column changes the position of anything in the work or explanation columns.

### Fitting

- No sideways scrolling, ever, at any screen size.
- Work that is too wide shrinks to fit, down to the minimum size, and wraps only past that.
- Long problems scroll up and down. Only the work and explanations scroll. The question column stays in view.
- Systems substitution: its two side-by-side tracks (`trackLayout`) stack one above the other.
- Quadratics: the factor-pair list (`sideList`) moves inside the work column.
- Phones: the columns stack as work, question, then explanations.

Design for a 1366 × 768 school Chromebook first.

**Tests to add (browser tests, Playwright is fine):** for every skill at 1366 × 768 and at phone width, there is no horizontal overflow, and the on-screen position of each line of work is identical before and after every step.

## Phase 6: Explanations beside the work, and the Why? button

- Each action sits on the same line as the math it describes, aligned with that line, not centered in a taller row.
- When several steps change one line of work, their actions stack beside it in the order answered.
- An action appears when its question is answered correctly, in space that was already reserved.
- **Why? button:** one per line of work, placed at the end of the action text, not on its own line. It appears only on lines where at least one step has a reason.
- Clicking Why? opens a small floating box with that line's reasons, in order. It closes when the student clicks elsewhere. It must not move anything underneath.
- The single green explanation area under the work goes away.

## Phase 7: Wrong answers

- The number of choices per question stays as it is today.
- When a student picks a wrong choice: the choice is crossed out, and the remaining choices lock.
- A green check button appears below the choices, labeled "I understand why this option is wrong". The student must click it before choosing again.
- The red explanation for that choice (from Phase 2c) appears below the button and stays on screen.
- After the click, the button stays and reads "Understood". It does not disappear.
- A second wrong answer adds a second red explanation under the first, and the button resets.
- There are no hints.
- When the student goes back to an earlier step, its wrong picks and red explanations are shown again.

## Phase 8: Recording

The history page is a placeholder today and nothing is saved.

- For signed-in students, save each wrong pick (problem, step, choice, mistake label) and each Why? click (problem, step).
- Add a database migration for this, with row-level security that matches the existing policies: students see their own records, and linked parents and teachers see their students'.
- Students who aren't signed in get the same experience, with nothing saved.
- Build the history page so a student can reopen a past problem and see their wrong picks with the red explanations.

This is student data. Do not send it anywhere outside the existing database.

---

## When everything is done

- Update `CLAUDE.md` to describe the new layout, the action and reason fields, and how to run the tests.
- Give the owner a short list of anything that turned out different from this document, and why.

---

## Progress log (kept by Claude Code; everything above the owner's answers is the owner's original text)

- **Setup, 2026-11-21.** The live folder `~/dev/mathfulmindsapplication-main` had no git. With the owner's OK it was connected to the GitHub repository's history without changing any file. Branches (local only, nothing pushed): `main` = what is on GitHub and mathfulminds.com; `expression-over-number` = the unshipped `(x + 3)/2 = 5` work and spacing fixes; `solver-redesign` = this redesign, branched from `expression-over-number`.
- **Phase 1: done, 2026-11-21.** Vitest 4 added (Vitest 5 needs a newer `@types/node` than the project uses). `npm test` runs 211 checks in `tests/`: generator checks (every `generate…` export, 300 seeded runs each), snapshots (`tests/snapshots/`, three seeded problems per skill), typed-problem routing (75 typed problems). All pass on the code as it was; no skill was changed and `tests/knownProblems.ts` is empty. Refresh snapshots after an approved change with `npm run test:update`.
- **Phase 2: drafted 2026-11-21, waiting for the owner's corrections and approval.** Four documents in `docs/review/`: `2a-step-types.md` (140 step types: 66 choice, 74 calculation, 25 of them marked "please check"), `2b-actions-and-reasons.md`, `2c-red-explanations.md` (118 mistake labels), `2d-long-questions.md` (36 patterns). Nothing has been built from them. The owner asked for a spreadsheet to mark up: `docs/review/solver-review.xlsx` holds the same four tables plus a "Questions for you" sheet, with yellow columns for the owner's labels, OK/Change and wordings. The owner found that file hard to use (too many columns), so on 2026-11-23 it was reorganized as `docs/review/solver-review-by-skill.xlsx`: one tab per skill in teaching order (each step type reviewed once, in the first skill that uses it; 125 rows), then Wrong answers, Long questions and Questions for you. This by-skill file is the one the owner is marking up. An app mistake found while building it was fixed on 2026-11-23 with the owner's OK: multi-step equations asked "What is 6x + 6x?" and "What is 7 + 7?" (answer 0) where it should ask "What is −6x + 6x?" and "What is −7 + 7?". The fix is on `main` (pushed, live on mathfulminds.com, confirmed in the live code) and on `solver-redesign`; it is not yet on `expression-over-number`. This push also proved that a push to `main` deploys the live site by itself. Read the owner's answers from the by-skill file (blank "OK or change?" = not reviewed yet). Open questions for the owner are at the top of 2b and 2c. Counts differ from the plan's estimates (about 120 step types, about 104 labels) because of the fraction, inequality and mixed-number work added since.
- **Phase 3 (wording): done 2026-11-30, waiting for the owner to look at the before-and-after list.** See "Phase 3 report" at the end of this file.

### Things noticed in Phase 1 for the owner to decide (nothing changed)

- Typed systems are only accepted as `ax + by = c`, and only elimination is offered. `y = 2x + 1, 3x + y = 11` gets "not supported", so substitution cannot be reached by typing.
- `x^2 - 9 = 0` and `2x^2 = 50` go to "Square & cube roots", not "Quadratics by square roots".
- `2/3x < 8` goes to the skill named "Equations with fractions" although it is an inequality.
- `3x + 2 = x + 10` goes to "Multi-step equations" while `5x - 3 = 2x + 9` goes to "Variables on both sides".
- Typing a word such as `hello` gives "There's only one term here, so there's nothing to combine."

### Owner's review in progress (2026-11-23)

- The owner reviews in Google Sheets. First sheet (the four original tables, shared by link, view only): https://docs.google.com/spreadsheets/d/1H0MmIhPppBBgfrtxumdI9TKBKnq2WNbnOrRVw9fCBWk . Read it with `curl -L ".../export?format=xlsx"`. No Google connector is connected.
- Marks read on 2026-11-23: 48 rows on 2a and 24 rows on 2b (alphabetical, down to `choose_back_substitute`); nothing yet on 2c, 2d or the questions. A copy is in `docs/review/owner-marks-2026-11-23.json` and they are carried into the yellow cells of `solver-review-by-skill.xlsx`.
- **Standing instruction from the owner (written in the sheet): "If there are any typos or grammar inconsistencies, please check with me before changing anything."**
- **Owner decisions, 2026-11-23. These replace the matching "settled" wordings in Phase 2b above:**
  - Opposites: the action is **"The opposites combine to 0."** (not "Opposites make 0.").
  - Combining: the action is **"Combine and bring down the rest of the equation."** (one sentence).
  - Actions beside the work stay in the command form ("Add 7 to both sides"), as the plan says.
  - "You", never "we", as the plan says. The owner's own notes that used "we" were converted ("What do you divide on both sides to get x alone?").
  - Reasons stay short for now ("Adding 7 undoes −7."). The owner was unsure about a longer version ("…because they are opposites and equal 0") and may revisit it.
  - The drafts in `docs/review/` and the by-skill workbook were rebuilt with these on 2026-11-23.
- Layout of `solver-review-by-skill.xlsx` changed 2026-11-23 at the owner's request: each step is a block read top to bottom (column A = label, column B = content, hidden column C = `status|code|n` and `text|code|n` beside the two yellow cells). To read the owner's answers, pair column C with column B.

### Owner decisions, 2026-11-30: the new page layout (replaces Phase 5's three columns)

Settled with the owner on two clickable models. Where this differs from Phases 5 to 7 above, this wins.

- **Pinned on top:** the progress bar, the question, and the choices in one column. It stays in view while the work scrolls.
- **Work area below:** the work on the left, with the factor-pair list inside the work beside its line. The short action sits on the right of its line, with Why? at the end of the action. On phones the action goes under its line.
- **Spacing:** the same gap between lines of work. A fraction line may be taller; the gap does not change.
- **Buttons:** Previous, Start over and Next step are pinned at the bottom of the screen.
- **Wrong answer:** the choice is crossed out and the red explanation shows inside the pinned area with the button "I understand why this option is wrong". After the click the red explanation disappears. Clicking the crossed-out choice shows it again. (This replaces "stays on screen" and the "Understood" label in Phase 7.)
- One reason for the change, in the owner's words: the problem should always start in the same spot, in every skill.

### Wording drafted for the owner, 2026-11-30

- The owner does not want to finish the Phase 2 review now and asked for the remaining wording to be drafted, "shorter rather than longer", to look at later. An action must fit on one line beside the work (about 35 characters).
- `docs/review/short-wording-drafts.md` lists what changed: my own drafted actions over one line were shortened in `2b-actions-and-reasons.md`; the longest red explanations were shortened in `2c-red-explanations.md`; first drafts were added for the step types built since the review (Australian method, factoring trinomials, common factors).
- **The owner's settled or approved wordings were not changed**, even where they are longer than one line. A shorter option for each is listed in that file for the owner to accept or refuse.
- The two review workbooks (`.xlsx`) were not rebuilt and still show the older drafts.
- The owner has not yet said that building (Phase 3 onward) may start on these unreviewed drafts. Ask first.

### Owner's marks read on 2026-11-30

- The owner imported `solver-review-by-skill.xlsx` into Google Sheets twice (both shared by link, view only). Sheet `1zdA2vTRgN-dCPcY8KrpmrDKABnU1rdUZ` has no marks. Sheet https://docs.google.com/spreadsheets/d/1Lhw3vngdxGq_3VLp_1YVUz_0UQ5kVLI-Zi_V4QvXRCs is the one being marked. Read it with `curl -L ".../export?format=xlsx"`.
- New marks on 10 steps, in tabs 01 to 03 only. A copy is in `docs/review/owner-marks-2026-11-30.json`. They are **not yet carried into** `2b-actions-and-reasons.md`, because four of them need the owner's answer first:
  1. The owner typed "Opposites combine to 0." On 2026-11-23 the owner chose "The opposites combine to 0." Which one?
  2. The owner added a period to two command actions ("Add 25 to both sides."). Do all command actions end in a period?
  3. The owner's flip-check question says "inequality sign" and "we" ("Does the inequality sign flip when we multiply both sides by 9?"). The owner's own rules say "symbol" and "you". Not changed without asking (standing instruction about typos and grammar).
  4. `multiply_by_reciprocal` and `confirm_coefficient_one` were given the same kind of action ("Multiply 5/3*3/5 to get x alone."). The first is the choice step ("What undoes multiplying by 3/5?"), the second is the calculation. Confirm which step it belongs to.
- Red explanation placement, owner's answer 2026-11-30: "Do whatever you think is best." Decision: the red card lies over the remaining (locked) choices inside the pinned area, so the pinned area never changes height.
- The owner intends building to start after these questions.

### Owner's answers, 2026-11-30 (these replace earlier wordings where they differ)

- Opposites: the action is **"Opposites combine to 0."** (no "The"). This replaces the 2026-11-23 wording.
- **Every command action ends in a period** ("Add 25 to both sides."). This replaces the no-period examples in Phase 2b.
- Flip check, question: **"Does the inequality symbol flip when you multiply both sides by 9?"** Action: "Symbol stays the same." Reason: "Multiplying by a positive number never flips the symbol."
- Swapping sides, question: "We want x on the left. Does the inequality symbol flip when you swap which side x is on?" Correct choice: "Yes, the symbol flips when you swap sides." Action: "Flip the symbol." Reason: "Swapping sides flips the symbol: 5 < x becomes x > 5." (The question starts with "We"; the owner's rule is "you", never "we". Ask before changing it.)
- Graph, reason: "≤ and ≥ use a closed circle. < and > use an open circle. When x is written first, the symbol and the arrow on the graph point in the same direction."
- Reciprocal: the choice step keeps "Multiply both sides by the reciprocal, 5/3." The calculation after it gets the action "Multiply 9 · 1/9 to get x alone." with the reason "A number times its reciprocal is 1, so x is alone."
- Carried into `2b-actions-and-reasons.md`. **Derived by Claude Code from these, for the owner to confirm:** the other flip checks follow the same pattern (action "Symbol stays the same." or "Flip the symbol.", with the old one-line rule as the reason); the divide version of "coefficient becomes 1" reads "Divide 2 by 2 to get x alone." with the reason "A number divided by itself is 1, so x is alone."
- `short-wording-drafts.md` was written before these answers; where the two differ, `2b-actions-and-reasons.md` is current.

### Branches brought together, 2026-11-30

- `australian-method` (Australian method, factoring trinomials, common factors, Start over, two equations solved one under the other) was merged into `solver-redesign` with no conflicts. That work is **not yet published**: it still waits for the owner's Safari check on `australian-method`, and a push to `main` needs the owner's yes.
- `npm test`: 227 checks pass. Nine snapshots were refreshed for the skills that work changed on purpose, three snapshots were added for the new generators, and routing tests were added for typed factoring problems.
- Still not on this branch's base: nothing. (`expression-over-number` is already inside `solver-redesign`.)
- **Next: Phase 3 (wording).** The owner said building may start on the unreviewed drafts.

### Phase 3 report, 2026-11-30

The owner said to start on the unreviewed drafts ("start wording").

- **What changed:** only wording. `docs/review/phase3-before-and-after.md` lists every kind of change once with a real example (134 kinds: questions, choices, explanations). The snapshot comparison shows no line of work, no answer and no step changed.
- **Rules applied in every skill:** "you" not "we"; "undo" not "cancel"; "alone" not "isolated" / "by itself" / "on its own"; "symbol" for < > ≤ ≥; the raised dot for multiplying; "-ing" on operation choices.
- **Settled questions:** "What undoes +5?" everywhere ("on the side with the variable" removed); grade 6 form "What undoes adding 5?" in one-step equations when the constant and the right side are both positive; flip check "Does the inequality symbol flip when you divide both sides by 4?" (one helper, `flipQuestion` in `inequalityCore.ts`; with nothing to name it is "Does the inequality symbol flip?"); swapping sides "You want x on the left. Does the inequality symbol flip when you swap which side x is on?" with the choices "Yes, the symbol flips when you swap sides" / "No, the symbol stays the same".
- **The owner's own question wordings from the review sheet were used as written**, including "The bottom number of leftover fraction slides to the front of x. What does it change to?" (no "the" before "leftover"; not corrected, per the standing instruction) and "Absolute value is always positive, so it can't equal −9."
- **Math typeface:** questions and explanations now go through `autoMath` like choices do, and `autoMath` handles text that already has some math marked. A number, letter or symbol typed as plain text is drawn as math.
- **New test:** `tests/wording.test.ts` runs every generator 200 times and fails on any of the rules above, or on math left as plain text. `npm test`: 320 checks pass. "Let's" is allowed (the owner uses it); "a number divided by itself" is allowed (the owner's wording).
- **Not done in this phase, on purpose:** the shorter questions drafted in `2d-long-questions.md` were not applied, because the owner has not looked at them and wrote that harder topics need longer questions. Explanations were only corrected word by word; they are replaced by actions and reasons in Phase 6.
- **Not checked in a browser.** The redesign branch has not been run in Safari or the built-in browser yet.
- Phase 4 followed the same day; see its report below.

### Owner's answers after Phase 3, 2026-11-30

- "The bottom number of **the** leftover fraction slides to the front of x. What does it change to?" (add "the").
- The absolute value choices say "Absolute value is **never negative**", not "always positive": "Absolute value is never negative, so it can't equal −9", "…so it can't be less than −1", "Every number - absolute value is never negative, so it's always bigger than a negative number".
- Leaving the shorter questions of `2d-long-questions.md` unapplied: agreed.

### Phase 4 report, 2026-11-30 (elimination)

- In `systemsElimination.ts`, an equation that would be multiplied by 1 gets no scaling questions: no "What should you multiply Equation 1 by?" and no "What is 1 · 4x?". It is used as written. When only Equation 2 is scaled, Equation 1 is written above Equation 2's scaled line from the start, so the two lines being added or subtracted sit one above the other.
- When neither equation needs scaling, the question after choosing the variable is "Should you add or subtract the two equations…", and the combined line appears right under the problem (the two equations are not written out a second time).
- **Test added:** `tests/elimination.test.ts` (500 seeded problems of each kind, plus four typed systems): no multiply-by-1 question; a scaled equation gets all four questions in order; with no scaling, adding or subtracting comes next. `npm test`: 325 checks pass.
- Checked in the built-in browser for the no-scaling case only (not Safari). The one-equation-scaled cases were checked from the generated steps. To run this branch in a browser from a second folder, start Next with `--webpack` (Turbopack refuses a linked `node_modules`).
- Noticed, not changed: page descriptions outside the skills still break the word rules, for example the elimination page says "Scale the equations so a variable cancels". The wording test only covers what the skills generate.
- **Next: Phase 5 (layout), built to the owner's decisions of 2026-11-30 above, not the three columns in the original text.**

### Phase 5 (layout): first part built 2026-11-30, NOT finished

Built in `StepSolver.tsx` (one layout for every skill):

- **Pinned on top** (`.solver-pin`, sticky just under the site header): progress bar, question, choices in one column. Every step's question is stacked there invisibly, so the pinned part has one height for the whole problem. The green explanation sits under the choices for now, with its room held; Phase 6 replaces it with actions beside the work.
- **The work** (`.solver-work`) below it. The card is 920px wide at most.
- **Pinned at the bottom of the window** (`.solver-foot`): Previous, Start over, Next step. Each keeps its place whether or not it is showing.
- **No skill sets its own widths:** `panelRatio` and `questionPanelPadding` are gone from the types and from every skill.
- **Systems substitution (side):** its two tracks are stacked one above the other.
- **Shrink to fit:** the grids take their type size from `--solver-fit`. It is measured from how far the work reaches, never goes below 70% (`MIN_FIT`; the owner chose 70% so the longest problems fit on phones), only gets smaller for one problem at one page width, and is measured again when the math fonts arrive. Systems now hold the column widths of every future line from the first step (`fullRows` is passed to `EquationGrid`).
- **Auto-scroll:** when a newly drawn part of the work is under the buttons or off the bottom, the page scrolls to it smoothly. The first line of a problem counts when the solver is what the page opened on (on a phone the pinned question nearly fills the screen); a solver further down a page (homepage demo) never pulls the page.
- `npm test`: 325 checks pass. The only snapshot change is the two removed width settings.

Checked in the built-in browser (not Safari) with a temporary script, `public/__layout_check.js` (kept out of git), which walks a whole problem and reports sideways overflow, lines that moved, the fit, and lines left under the buttons. Start the branch with `next dev --webpack` (see `.claude/launch.json`, "redesign-preview").

**What the check found that is still wrong (to do before Phase 5 is done):**

1. **Systems pages: lines move.** In elimination and substitution, a line that gains a fraction gets about 13px taller and pushes the lines under it down. One-equation skills hold every line's place already; the systems grid (`EquationGrid`) does not reserve heights. Substitution is the worst.
2. **Quadratics on a phone:** the first line shifts sideways about 40px when step 1 is answered (the factor-pair list wraps under the work at that width).
3. **Past the 75% floor** the widest problems are still too wide on a 375px phone (combining like terms in expressions; some compound inequalities), so the work scrolls sideways there. The plan says it should wrap; wrapping is not built.
4. **A new line is sometimes left under the buttons** for a moment or for good (the check counts a few per problem on quadratics and systems). Not yet tracked down.
5. **Height budget.** On a 1366 × 768 Chromebook the pinned part is about 290px for ordinary questions and about 430px when the choices are four number lines, which leaves about 210px of work in view on those steps. On a phone the pinned part is 340 to 510px of an 812px screen. Ask the owner whether number-line choices may sit two by two.
6. **Browser tests (Playwright) are not added.** Installing `@playwright/test` was stopped by a permission check; the owner has to allow it. The plan's tests (every skill at 1366 × 768 and phone width: no sideways overflow, no line moves) should be ported from `public/__layout_check.js`.
7. Not looked at yet: the homepage and waitlist demos, "Solve your own problem", the side-by-side substitution page, distribute arrows, Safari.

### Owner decisions, 2026-12-02: the layout to build (replaces "pinned on top" for computers)

The owner tried the question-on-top layout built on 2026-11-30 (commit `5004434`) and did not like it, even for simple skills. Settled instead on a full-size model, saved in `docs/layout-model/` (see its README for how to open it). Build to the model.

**Computers (wider than 900px): three columns, 55 / 20 / 25.**
- Work 55%, actions 20% (in their own column), multiple choice 25% (progress bar, question, choices, then Previous / Start over / Next step under the choices). The multiple-choice column stays in view while a long problem scrolls.
- The red explanation for a wrong pick appears under the choices, with "✓ I understand why this option is wrong"; it disappears after the click, and clicking the crossed-out choice shows it again.

**Phones (900px and narrower):** the multiple choice is pinned on top and keeps the height of the tallest question in the problem; the red explanation lies over the choices (the pinned area never grows); the actions sit under their line; the buttons are pinned at the bottom with short labels ("← Back", "↺ Start over", "Next →", "New problem →"). The owner does not want an App Store app; the website on a phone browser is the phone version.

**Nothing in the work ever moves, not even slightly.** The owner checks this closely. Rules that make it so (each one fixed a real movement in the model):
- Every line, every version of a line, and every action holds its room from the first step (invisible until its turn).
- **Division is written on the same line, never as a new line**, exactly as the live site does it: `3x = 15` sits where the top of the fraction will be from the start; the bar and the 3s appear under it; **the "=" stays on the line with 3x and 15 and is never part of the fraction**; the bar sits tight under the numbers. (The live site already does this; keep its way.)
- A red X is drawn on top of a term and never changes the term's size.
- The Why? button always keeps room for its "N new" count, so it is the same size whether "new" shows or not.
- Bold that marks something (the chosen factor pair) is drawn without changing size.
- Lines are not re-centered against a taller action cell.
- An equation in a question, choice or red explanation is never split across two lines.

**Actions and Why?**
- Each line gets ONE short command action, ending in a period: Distribute. / Add … / Subtract … / Multiply … / Divide … / Combine like terms. Other skills add a few: list the factor pairs, factor, set each factor equal to 0, take the square root, swap sides (flip the symbol), graph, substitute, add or subtract the equations, cross multiply. About 15 actions for the whole site.
- Everything else is a reason inside that line's **Why?**, as **bullet points**, one per reason. A reason is added when its question is answered (so "Opposites combine to 0." is not shown before "What is 5 − 5?" is answered). Example for "Subtract 5 from both sides.": • Subtracting 5 undoes +5. • Opposites combine to 0. • Combine, and bring down the rest of the equation.
- When a line's Why? has a reason the student has not opened yet, the button turns gold with a dot that pulses a few times and a count ("Why? 1 new"). Opening Why? clears it. Start over clears everything.
- The Why? box is as wide as its text needs (up to 320px) and wraps inside; it never covers the multiple choice. If an action and its Why? do not fit on one line, Why? goes under the action.
- The factor pairs are listed beside the first line, the same size as the work, and take no room from the lines.

**Before calling Phase 5 done:** run the movement check (every piece of every line measured after every click, including wrong picks and opening Why?) and the spill-over check on every skill at 1366 px and 375 px wide. The checks used on the model are in `docs/layout-model/` (`movecheck.js`, `check.js`).

### Phase 5 build, 2026-12-02 (side-by-side layout): built, waiting for the owner

- Built in `StepSolver.tsx` to the approved model: three columns on computers (work 55 / actions 20 / multiple choice 25, the multiple choice sticky with Previous / Start over / Next under the choices); the phone layout (question pinned on top, buttons pinned at the bottom, each action under its line) switches by the solver's own width (a container query, under 820px), so demos in narrow spots use it too. The green explanation under the choices is gone.
- Actions and Why?: `src/lib/display/lineNotes.ts` works out one short action per line (operation choices turned into commands, plus a short table for decisions) and turns each step's `explanationOnCorrect` into a Why? bullet, until the owner's reviewed wording replaces it. Gold "N new" marker; the button keeps its size.
- Systems (`EquationGrid`) now hold every future line's height and width from the first step (an offscreen height probe; the bold line's width; the distribute-arrow headroom), and a line's pieces sit at the top of its room, so a number that gains a bar stays put.
- Checked with `public/__layout_check.js` (kept out of git) in the built-in browser, not Safari: every practice page at 1366 x 768 (both quadratics methods) - nothing moved, nothing reached the multiple choice, no new line left out of view. At 375 wide: two-step, quadratics, both systems, compound and one-step inequalities pass, except **quadratics (9-13px) and combining like terms in expressions (25px) are still too wide at the 75% floor**; wrapping past the floor is not built - ask the owner.
- `npm test`: 325 pass. Lint: same 8 errors as before.
- The Mac's disk was 99% full (2.4 GB free) on 2026-12-02; the session ended during the last re-check.
