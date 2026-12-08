// The short action beside a line of work, and the reasons behind its Why?.
//
// Each line gets at most ONE action: a short command ("Subtract 5 from both
// sides.", "Distribute.", "Set each factor equal to 0."). Everything else a
// step explains becomes a reason - a bullet point inside that line's Why? -
// added when its question is answered.
//
//   - A step whose correct choice is an operation ("Subtracting 5 from both
//     sides") gives the line it writes that action, in the command form.
//   - A few decisions have a fixed action (ACTIONS below).
//   - A calculation or a check ("What is 5 - 5?", "Does the symbol flip?")
//     gives no action: its explanation is added to the Why? of the line of the
//     most recent action, where the student is working.
//
// The wording of the reasons is each step's explanationOnCorrect until the
// owner's reviewed wording (docs/review/2b-actions-and-reasons.md) replaces
// it. This is display post-processing, like signChoices: it reads only the
// step ids and texts every instance already has.
import type { SolverInstance, SolverStep } from "@/lib/skills/types";

export interface LineNote {
  slotId: string;
  // the action, and the step that earns it (null: a line with reasons only)
  action: string | null;
  actionStep: number;
  // the line is the system's two equations, and the action is about the second
  secondEquation?: boolean;
  // each reason, and the step that earns it
  reasons: { step: number; text: string }[];
}

// "Subtracting" -> "Subtract": the operations a choice can name
const VERBS: [RegExp, string][] = [
  [/^Adding\b/, "Add"],
  [/^Subtracting\b/, "Subtract"],
  [/^Multiplying\b/, "Multiply"],
  [/^Dividing\b/, "Divide"],
  [/^Distributing\b/, "Distribute"],
  [/^Combining\b/, "Combine"],
  [/^Cross multiplying\b/, "Cross multiply"],
  [/^Taking\b/, "Take"],
  [/^Swapping\b/, "Swap"],
  [/^Factoring\b/, "Factor"],
  [/^Moving\b/, "Move"],
  [/^Squaring\b/, "Square"],
  [/^Clearing\b/, "Clear"],
];

const plain = (s: string) => s.replace(/[\u0001-\u0006]/g, "").trim();
const period = (s: string) => (/[.?!]$/.test(s) ? s : s + ".");

// The command an operation choice names, or null.
export function operationAction(choice: string): string | null {
  const c = plain(choice);
  for (const [re, verb] of VERBS) {
    if (!re.test(c)) continue;
    let rest = c.replace(re, verb);
    // "Cross multiplying: x · 100 = 30 · 120" -> "Cross multiply." (the work shows the products)
    rest = rest.replace(/:.*$/, "");
    return period(rest);
  }
  return null;
}

// Fixed actions for decisions that are not named as an operation.
// (id with its numbers replaced by N, the step, its correct choice) -> action
const ACTIONS: [RegExp, (step: SolverStep, correct: string) => string | null][] = [
  [/^(abs_split|sq_split)$/, () => "Write two equations."],
  [/^split_inequality$/, () => "Write two inequalities."],
  [/^factor_zero_product/, () => "Set each factor equal to 0."],
  [/^canonicalize_orientation$/, (_s, c) => (/flip/i.test(c) ? "Swap sides. Flip the symbol." : "Swap sides.")],
  [/^factor_pairs$/, () => "List the factor pairs."],
  [/^(factor_pick_pair|factor_signs)$/, () => "Factor."],
  [/^slip_multiply$/, () => "Multiply the first and last numbers."],
  [/^slide_divide$/, () => "Slide back."],
  [/^bottoms_up$/, () => "Slide each bottom number to its x."],
  [/^aus_multiply$/, () => "Multiply the first and last numbers."],
  [/^aus_setup$/, () => "Set up the fraction."],
  [/^(aus_gcf_N|gcf_number|gcf_power)$/, () => "Factor out the GCF."],
  [/^choose_variable$/, (_s, c) => `Eliminate ${plain(c)}.`],
  [/^choose_isolate$/, (_s, c) => { const m = plain(c).match(/^(\S+) in (Equation \d)/); return m ? `Get ${m[1]} alone in ${m[2]}.` : null; }],
  [/^(choose_substitute|choose_substitute_equation)$/, () => "Substitute."],
  [/^choose_back_substitute$/, () => "Substitute back."],
  [/^multiply_eqN_choose$/, (s, c) => { const m = s.stepId.match(/multiply_eq(\d)/); return m ? `Multiply Equation ${m[1]} by ${plain(c)}.` : null; }],
  [/^distribute_/, () => "Distribute."],
  [/^mark_like_terms/, () => "Combine like terms."],
  [/^place_/, () => "Set up the proportion."],
  [/^find_lcd$/, () => "Clear the fractions."],
  [/^write_x_first$/, () => "Write the x term first."],
  [/^isolate_divide$/, (_s, c) => `Divide both sides by ${plain(c)}.`],
];

function actionFor(step: SolverStep): string | null {
  const correct = step.choices.find((c) => c.isCorrect)?.text ?? "";
  const op = operationAction(correct);
  if (op) return op;
  const id = step.stepId.replace(/\d+/g, "N");
  for (const [re, make] of ACTIONS) if (re.test(id)) return make(step, correct);
  return null;
}

// the line a step writes (or changes)
function lineOf(step: SolverStep): string | null {
  return step.rowUpdates[0]?.slotId ?? step.rowUpdatesOnShow?.[0]?.slotId ?? null;
}

export function lineNotes(instance: SolverInstance): LineNote[] {
  const notes = new Map<string, LineNote>();
  const note = (slotId: string) => {
    let n = notes.get(slotId);
    if (!n) notes.set(slotId, (n = { slotId, action: null, actionStep: -1, reasons: [] }));
    return n;
  };
  let working: string | null = null; // the line of the most recent action
  instance.steps.forEach((step, k) => {
    const action = actionFor(step);
    const target = lineOf(step) ?? working ?? "__initial__";
    let home: string;
    if (action) {
      const n = note(target);
      // one action per line: a second one on the same line is only a reason
      if (!n.action) {
        n.action = action;
        n.actionStep = k;
        if (step.noteOnSecondEquation) n.secondEquation = true;
      }
      home = target;
      working = target;
    } else {
      home = working ?? target;
    }
    const why = step.explanationOnCorrect?.trim();
    if (why) note(home).reasons.push({ step: k, text: why });
  });
  return [...notes.values()];
}
