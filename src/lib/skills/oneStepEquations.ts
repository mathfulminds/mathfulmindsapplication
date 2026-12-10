import type { SolverInstance, SolverStep, Choice, GridRow } from "./types";
import { par, coefTerm } from "./whyText";
import {
  BLANK,
  Orientation,
  VariableForm,
  assembleRow,
  eqColumnIndexFor,
  randBool,
  randInt,
  randMultiplyCoefficient,
  renderConstant,
  renderDivideTerm,
  renderMultiplyTerm,
  shuffle,
  signedWord,
  SIGN_GAP,
} from "./isolateVariableCore";

function dedupNumeric(
  correctText: string,
  candidates: { text: string; tag: string }[]
): { text: string; tag: string }[] {
  const seen = new Set([correctText]);
  const out: { text: string; tag: string }[] = [];
  for (const c of candidates) {
    if (out.length === 2) break;
    if (seen.has(c.text)) continue;
    seen.add(c.text);
    out.push(c);
  }
  return out;
}

type Variant = "additive" | "multiplicative";

interface OneStepInstance {
  variant: Variant;
  a: number; // only meaningful for multiplicative
  b: number; // only meaningful for additive
  form: VariableForm; // only meaningful for multiplicative
  variableFirst: boolean; // only meaningful for additive (term order)
  orientation: Orientation;
  rhs: number;
  solution: number;
}

export function generateOneStepEquation(): OneStepInstance {
  const variant: Variant = randBool() ? "additive" : "multiplicative";
  const orientation: Orientation = randBool() ? "expressionLeft" : "expressionRight";

  if (variant === "additive") {
    const b = randInt(1, 25) * (randBool() ? 1 : -1);
    let x = randInt(-15, 15);
    while (x === 0) x = randInt(-15, 15);
    const rhs = x + b;
    return {
      variant,
      a: 1,
      b,
      form: "multiply",
      variableFirst: randBool(),
      orientation,
      rhs,
      solution: x,
    };
  }

  // multiplicative
  const form: VariableForm = randBool() ? "multiply" : "divide";
  if (form === "multiply") {
    const a = randMultiplyCoefficient();
    let x = randInt(-12, 12);
    while (x === 0) x = randInt(-12, 12);
    const rhs = Math.round(a * x * 100) / 100;
    return { variant, a, b: 0, form, variableFirst: true, orientation, rhs, solution: x };
  }

  const a = randInt(2, 9);
  let k = randInt(-9, 9);
  while (k === 0) k = randInt(-9, 9);
  const x = a * k;
  return { variant, a, b: 0, form, variableFirst: true, orientation, rhs: k, solution: x };
}

export function buildOneStepInstance(
  eq: OneStepInstance,
  variableSymbol: string = "x"
): SolverInstance {
  const { variant, a, b, form, variableFirst, orientation, rhs, solution } = eq;

  if (variant === "additive") {
    // x + b = c  (coefficient is always 1, so there's no second step -
    // eliminating the constant immediately produces the final answer.)
    const constantNatural = renderConstant(b);
    const constantForced = renderConstant(b, true);
    const exprTerm1 = variableFirst ? variableSymbol : constantNatural;
    const exprTerm2 = variableFirst ? constantForced : `+${SIGN_GAP}${variableSymbol}`;
    const bIsSecond = variableFirst;

    const initialRow: GridRow = {
      cells: assembleRow(exprTerm1, exprTerm2, renderConstant(rhs), orientation),
    };

    // Marked variant - the constant term gets an x-mark once
    // cancel_constant confirms the two opposites combine to 0, not
    // before. Matches the same pattern already used in the inequality
    // skills.
    const markedExprTerm1 = bIsSecond ? exprTerm1 : `MARKEDTERM:${constantNatural}`;
    const markedExprTerm2 = bIsSecond ? `MARKEDTERM:${constantForced}` : exprTerm2;
    const initialRowMarked: GridRow = {
      cells: assembleRow(markedExprTerm1, markedExprTerm2, renderConstant(rhs), orientation),
    };

    const cancelValue = -b;
    const cancelDisplay = renderConstant(cancelValue, true, false);
    const cancelExpr1 = bIsSecond ? BLANK : cancelDisplay;
    const cancelExpr2 = bIsSecond ? cancelDisplay : BLANK;
    const cancelRow: GridRow = {
      cells: assembleRow(cancelExpr1, cancelExpr2, cancelDisplay, orientation, ""),
    };
    // Marked variant for the annotation's own opposite constant.
    const cancelExpr1Marked = bIsSecond ? BLANK : `MARKEDTERM:${cancelDisplay}`;
    const cancelExpr2Marked = bIsSecond ? `MARKEDTERM:${cancelDisplay}` : BLANK;
    const cancelRowMarked: GridRow = {
      cells: assembleRow(cancelExpr1Marked, cancelExpr2Marked, cancelDisplay, orientation, ""),
    };

    const finalExpr1 = bIsSecond ? variableSymbol : BLANK;
    const finalExpr2 = bIsSecond ? BLANK : variableSymbol;
    const finalRow: GridRow = {
      cells: assembleRow(finalExpr1, finalExpr2, renderConstant(solution), orientation),
      highlight: "success",
    };

    const constantIsPositive = b >= 0;
    const stepOneChoices: Choice[] = [
      {
        text: constantIsPositive
          ? `Subtracting ${Math.abs(b)} from both sides`
          : `Adding ${Math.abs(b)} to both sides`,
        isCorrect: true,
        misconceptionTag: null,
      },
      {
        text: `${constantIsPositive ? "Dividing" : "Multiplying"} both sides by ${Math.abs(b)}`,
        isCorrect: false,
        misconceptionTag: "confuses_additive_and_multiplicative_inverse",
      },
      {
        text: constantIsPositive
          ? `Adding ${Math.abs(b)} to both sides`
          : `Subtracting ${Math.abs(b)} from both sides`,
        isCorrect: false,
        misconceptionTag: "flipped_the_operation",
      },
    ];

    const stepOne: SolverStep = {
      stepId: "goal_eliminate_constant",
      rowUpdates: [{ slotId: "cancel_annotation", row: cancelRow }],
      // (grade 6 wording when every number in the problem is positive)
      prompt: b > 0 && rhs > 0 ? `What undoes adding ${b}?` : `What undoes ${signedWord(b)}?`,
      choices: shuffle(stepOneChoices),
      explanationOnCorrect: constantIsPositive
        ? `Subtracting ${Math.abs(b)} from both sides undoes the +${Math.abs(b)}.`
        : `Adding ${Math.abs(b)} to both sides undoes the -${Math.abs(b)}.`,
    };

    // ---------- Confirm the constant cancels to 0 ----------
    // Matches the same granular split already used in twoStepEquations.ts
    // - choose the operation, confirm it cancels to 0, THEN compute the
    // final value - instead of jumping straight from choosing the
    // operation to the answer.
    const absB = Math.abs(b);
    const cancelOpSym = constantIsPositive ? "-" : "+";
    const cancelConstDistractors = dedupNumeric("0", [
      { text: `${2 * absB}`, tag: "flipped_the_operation" },
      { text: `${absB}`, tag: "forgot_to_apply_operation" },
    ]);
    const cancelConstant: SolverStep = {
      stepId: "cancel_constant",
      // Both opposite constants get the x-mark together, once they're
      // confirmed to combine to 0.
      rowUpdates: [
        { slotId: "__initial__", row: initialRowMarked },
        { slotId: "cancel_annotation", row: cancelRowMarked },
      ],
      prompt: `What is ${constantIsPositive ? absB : -absB} ${cancelOpSym} ${absB}?`,
      choices: shuffle([
        { text: "0", isCorrect: true, misconceptionTag: null },
        { text: cancelConstDistractors[0].text, isCorrect: false, misconceptionTag: cancelConstDistractors[0].tag },
        { text: cancelConstDistractors[1].text, isCorrect: false, misconceptionTag: cancelConstDistractors[1].tag },
      ]),
      explanationOnCorrect: `${absB} and -${absB} are opposites, so they combine to 0.`,
    };

    // Second step: explicitly test the arithmetic, same as the
    // multiplicative variant's "compute the value" step.
    const opSymbol = constantIsPositive ? "\u2212" : "+";
    const additiveCorrectText = `${variableSymbol} = ${solution}`;
    const additiveCandidates: { text: string; tag: string }[] = [
      { text: `${variableSymbol} = ${-solution}`, tag: "sign_error" },
      { text: `${variableSymbol} = ${rhs + b}`, tag: "flipped_the_operation" },
      { text: `${variableSymbol} = ${solution + 1}`, tag: "arithmetic_slip" },
      { text: `${variableSymbol} = ${solution - 1}`, tag: "arithmetic_slip" },
    ];
    const seenAdditive = new Set([additiveCorrectText]);
    const additiveDistractors: { text: string; tag: string }[] = [];
    for (const c of additiveCandidates) {
      if (additiveDistractors.length === 2) break;
      if (seenAdditive.has(c.text)) continue;
      seenAdditive.add(c.text);
      additiveDistractors.push(c);
    }
    const stepTwoChoices: Choice[] = [
      { text: additiveCorrectText, isCorrect: true, misconceptionTag: null },
      { text: additiveDistractors[0].text, isCorrect: false, misconceptionTag: additiveDistractors[0].tag },
      { text: additiveDistractors[1].text, isCorrect: false, misconceptionTag: additiveDistractors[1].tag },
    ];

    const stepTwo: SolverStep = {
      stepId: "compute_value",
      rowUpdates: [{ slotId: "final", row: finalRow }],
      prompt: `${rhs} ${opSymbol} ${Math.abs(b)} = ? What is the value of ${variableSymbol}?`,
      choices: shuffle(stepTwoChoices),
      explanationOnCorrect: `${rhs} ${opSymbol} ${Math.abs(b)} = ${solution}.`,
    };

    return {
      initialRow,
      steps: [stepOne, cancelConstant, stepTwo],
      eqColumnIndex: eqColumnIndexFor(orientation),
      termAlign: "right",
    };
  }

  // multiplicative: ax = c   or   x/a = c   (b is always 0 - no constant
  // term exists at all, so there's nothing to eliminate first.)
  const variableTermNatural =
    form === "multiply"
      ? renderMultiplyTerm(a, variableSymbol)
      : renderDivideTerm(a, variableSymbol);

  const initialRow: GridRow = {
    cells: assembleRow(variableTermNatural, BLANK, renderConstant(rhs), orientation),
  };

  let stepRow: GridRow;
  let stepRowMarked: GridRow;
  let prompt: string;
  let choices: Choice[];
  let explanationOnCorrect: string;
  let coeffConfirmPrompt: string;
  let coeffConfirmExplanation: string;
  let coeffConfirmDistractorCandidates: { text: string; tag: string }[];

  if (form === "multiply") {
    // Real, visible numerator - this replaces "13x = -143" in place
    // (see stepOne below, which targets "__initial__" directly) rather
    // than sitting below it as a second line. Same reasoning as the
    // divide form just below: since it's the same slot, there's no
    // duplicate ever visible at once, so there's nothing that needs a
    // phantom-numerator trick or a margin adjustment to fix.
    const divSetup = `\\dfrac{${variableTermNatural}}{${a}}`;
    const divRhs = `\\dfrac{${rhs}}{${a}}`;
    stepRow = { cells: assembleRow(divSetup, BLANK, divRhs, orientation) };
    // Marked variant - coefficient and variable as separate pieces in
    // the numerator (so the x-mark wraps just the coefficient), plus
    // the denominator - added once confirm_coefficient_one confirms
    // the coefficient becomes 1, not before.
    const divSetupMarked = `MARKEDFRACTION:${a}\u0006${variableSymbol}\u0005${a}`;
    stepRowMarked = { cells: assembleRow(divSetupMarked, BLANK, divRhs, orientation) };
    prompt = `What undoes multiplying ${variableSymbol} by ${a}?`;
    choices = [
      { text: `Dividing both sides by ${a}`, isCorrect: true, misconceptionTag: null },
      {
        text: `Multiplying both sides by ${a}`,
        isCorrect: false,
        misconceptionTag: "confuses_additive_and_multiplicative_inverse",
      },
      {
        text: `Adding ${a} to both sides`,
        isCorrect: false,
        misconceptionTag: "confuses_additive_and_multiplicative_inverse",
      },
    ];
    explanationOnCorrect = `Dividing both sides by ${a} undoes the ${a} in ${coefTerm(a, variableSymbol)}.`;
    coeffConfirmPrompt = `What is ${a} \u00f7 ${a}?`;
    coeffConfirmExplanation = `${a} ÷ ${par(a)} = 1, so ${variableSymbol} is alone.`;
    coeffConfirmDistractorCandidates = [
      { text: `${a}`, tag: "forgot_to_apply_operation" },
      { text: "0", tag: "confuses_division_with_subtraction_pattern" },
      { text: `${-a}`, tag: "sign_error" },
    ];
  } else {
    // The multiplier is placed on whichever side matches how the
    // expression/constant already sit relative to the equals sign, so
    // the new parentheses read naturally alongside the existing term.
    const exprIsLeftOfEquals = orientation === "expressionLeft";
    const constantIsLeftOfEquals = orientation === "expressionRight";
    const multipliedVarTerm = exprIsLeftOfEquals
      ? `(${a})\\dfrac{${variableSymbol}}{${a}}`
      : `\\dfrac{${variableSymbol}}{${a}}(${a})`;
    const multipliedConstant = constantIsLeftOfEquals ? `(${a})(${rhs})` : `(${rhs})(${a})`;
    stepRow = { cells: assembleRow(multipliedVarTerm, BLANK, multipliedConstant, orientation) };
    // Marked-paren-fraction: the outer multiplier and the fraction's own
    // denominator both get the x-mark (same coefficient value canceling
    // via multiplication), while the numerator (containing the
    // variable) stays unmarked.
    const multipliedVarTermMarked = `MARKEDPARENFRACTION:${exprIsLeftOfEquals ? "L" : "R"}\u0006${a}\u0006${variableSymbol}\u0005${a}`;
    stepRowMarked = { cells: assembleRow(multipliedVarTermMarked, BLANK, multipliedConstant, orientation) };
    prompt = `What undoes dividing ${variableSymbol} by ${a}?`;
    choices = [
      { text: `Multiplying both sides by ${a}`, isCorrect: true, misconceptionTag: null },
      {
        text: `Dividing both sides by ${a}`,
        isCorrect: false,
        misconceptionTag: "confuses_additive_and_multiplicative_inverse",
      },
      {
        text: `Adding ${a} to both sides`,
        isCorrect: false,
        misconceptionTag: "confuses_additive_and_multiplicative_inverse",
      },
    ];
    explanationOnCorrect = `Multiplying both sides by ${a} undoes the ÷ ${par(a)}.`;
    coeffConfirmPrompt = `What is ${a} multiplied by $\\dfrac{1}{${a}}$?`;
    coeffConfirmExplanation = `${a} · $\\dfrac{1}{${a}}$ = 1, so ${variableSymbol} is alone.`;
    coeffConfirmDistractorCandidates = [
      { text: `${a}`, tag: "forgot_to_apply_operation" },
      { text: "0", tag: "confuses_division_with_subtraction_pattern" },
      { text: `${-a}`, tag: "sign_error" },
    ];
  }

  const opSymbol = form === "multiply" ? "\u00f7" : "·";
  const computed = form === "multiply" ? rhs / a : rhs * a;
  const sameSign = (rhs >= 0) === (a >= 0);
  // rhs can equal solution or -solution when |a| === 1 (a legitimate input
  // this function must handle even though its own generator above never
  // produces it) - guard against that distractor colliding with the
  // correct answer or the sign-error distractor instead of assuming it
  // never will.
  const correctText = `${variableSymbol} = ${solution}`;
  const finalCandidates: { text: string; tag: string }[] = [
    { text: `${variableSymbol} = ${-solution}`, tag: "sign_error" },
    { text: `${variableSymbol} = ${rhs}`, tag: "forgot_final_operation" },
    { text: `${variableSymbol} = ${solution + 1}`, tag: "arithmetic_slip" },
    { text: `${variableSymbol} = ${solution - 1}`, tag: "arithmetic_slip" },
  ];
  const seenFinal = new Set([correctText]);
  const finalDistractors: { text: string; tag: string }[] = [];
  for (const c of finalCandidates) {
    if (finalDistractors.length === 2) break;
    if (seenFinal.has(c.text)) continue;
    seenFinal.add(c.text);
    finalDistractors.push(c);
  }
  const finalChoices: Choice[] = [
    { text: correctText, isCorrect: true, misconceptionTag: null },
    { text: finalDistractors[0].text, isCorrect: false, misconceptionTag: finalDistractors[0].tag },
    { text: finalDistractors[1].text, isCorrect: false, misconceptionTag: finalDistractors[1].tag },
  ];

  const finalRow: GridRow = {
    cells: assembleRow(variableSymbol, BLANK, renderConstant(solution), orientation),
    highlight: "success",
  };

  const stepOne: SolverStep = {
    stepId: "eliminate_coefficient",
    // Both forms just replace "__initial__" in place - the multiply
    // form's real, visible-numerator fraction replaces "13x = -143"
    // with "13x/13 = -143/13" on the same line; the divide form's
    // parenthetical multiplier is added onto that same line too.
    // Neither needs a second slot or marginBottom, since there's only
    // ever one line visible here at a time, not two.
    rowUpdates: [{ slotId: "__initial__", row: stepRow }],
    prompt,
    choices: shuffle(choices),
    explanationOnCorrect,
  };

  // ---------- Confirm the coefficient becomes 1 ----------
  // A NEW line, not a continuation of the divide/multiply-setup line
  // above - so that setup stays visible permanently, and this becomes a
  // new line below it.
  const coeffConfirmedRow: GridRow = {
    cells: assembleRow(variableSymbol, BLANK, BLANK, orientation),
  };
  const coeffConfirmDistractors = dedupNumeric("1", coeffConfirmDistractorCandidates);
  const confirmCoefficientOne: SolverStep = {
    stepId: "confirm_coefficient_one",
    // Updates BOTH "__initial__" (adding the x-marks, now that
    // "coefficient / coefficient = 1" is actually confirmed) and
    // "coefficient_confirmed" (the new line showing the isolated
    // variable).
    rowUpdates: [
      { slotId: "__initial__", row: stepRowMarked },
      { slotId: "coefficient_confirmed", row: coeffConfirmedRow },
    ],
    prompt: coeffConfirmPrompt,
    choices: shuffle([
      { text: "1", isCorrect: true, misconceptionTag: null },
      { text: coeffConfirmDistractors[0].text, isCorrect: false, misconceptionTag: coeffConfirmDistractors[0].tag },
      { text: coeffConfirmDistractors[1].text, isCorrect: false, misconceptionTag: coeffConfirmDistractors[1].tag },
    ]),
    explanationOnCorrect: coeffConfirmExplanation,
  };

  const stepTwo: SolverStep = {
    stepId: "compute_value",
    rowUpdates: [{ slotId: "coefficient_confirmed", row: finalRow }],
    prompt: `${rhs} ${opSymbol} ${a} = ? What is the value of ${variableSymbol}?`,
    choices: shuffle(finalChoices),
    explanationOnCorrect: sameSign
      ? `${rhs} ${opSymbol} ${par(a)} = ${computed}. Same signs give a positive answer.`
      : `${rhs} ${opSymbol} ${par(a)} = ${computed}. Different signs give a negative answer.`,
  };

  return {
    initialRow,
    steps: [stepOne, confirmCoefficientOne, stepTwo],
    eqColumnIndex: eqColumnIndexFor(orientation),
    termAlign: "right",
  };
}

export function generateOneStepInstance(): SolverInstance {
  const eq = generateOneStepEquation();
  return buildOneStepInstance(eq);
}
