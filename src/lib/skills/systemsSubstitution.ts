import type { SolverInstance, SolverStep, Choice, PairedGridRow, GridRow } from "./types";
import { par, productWhy, sumWhy } from "./whyText";
import { assembleRow, assembleRow3, BLANK, randBool, randInt, randSign, renderConstant, renderMultiplyTerm, shuffle, SIGN_GAP } from "./isolateVariableCore";
import { buildSolverInstance as buildTwoStepInstance } from "./twoStepEquations";

// One column, top to bottom, in the order the problem is solved: the two
// equations, getting one variable alone, putting that into the other
// equation, solving it, then putting the answer back. Every line is 5
// cells: three term columns, "=", and the right side.
//  - the system and the work on it use the middle two term columns (x, y),
//    the first one left empty, so "=" sits right after the y-term;
//  - from the substituted line on, the lines are a grid of their own
//    (newColumnsFrom), where all three term columns are needed; a line
//    with fewer terms uses the columns nearest the "=".
// All the work is black, except the two answers: the first variable found
// in bold blue (and its value, put back in, in the same bold blue) and the
// second in bold red, as in elimination.
type Cells = [string, string, string, string, string];
const sysRow = (cells4: readonly [string, string, string, string]): Cells => ["", cells4[0], cells4[1], cells4[2], cells4[3]];
// a side that is one term sits right against the equals sign
const loneRow = (term: string, eq: string, rhs: string): Cells => ["", BLANK, term, eq, rhs];
const isBlank = (c: string) => c === BLANK || c === "";
const bold = (c: string) => (isBlank(c) ? c : `\\boldsymbol{${c}}`);
const SOLVED_BLUE = "#2e6fa3";
// A whole equation in bold; a term that starts with its sign ("+ 2y") keeps
// the gap after the sign (inside \boldsymbol it would otherwise be lost).
const boldEquation = (cells: Cells): Cells =>
  cells.map((c) => bold(c.replace(/^([+-])\\hspace\{0\.5em\}/, "$1\\:"))) as Cells;
const ADDED_GREEN = "#3f9a62"; // elimination's first part color

type Variable = "x" | "y";

// a1 x + b1 y = c1
// a2 x + b2 y = d2
interface SubstitutionInstance {
  a1: number;
  b1: number;
  c1: number;
  a2: number;
  b2: number;
  d2: number;
  isolateEq: 1 | 2; // which equation we isolate a variable in
  isolateVar: Variable; // which variable we isolate
  x0: number;
  y0: number;
}

// --- Generation ---
// Step 0 check: construct the problem so exactly ONE (equation, variable)
// pair has coefficient exactly +-1 - that pair is always the correct
// "easiest to isolate" answer, with no ambiguity, since every other
// coefficient is deliberately kept at magnitude >=2.
export function generateSubstitution(): SubstitutionInstance {
  for (let attempt = 0; attempt < 60; attempt++) {
    const isolateEq: 1 | 2 = randBool() ? 1 : 2;
    const isolateVar: Variable = randBool() ? "x" : "y";
    const isoCoef = randSign(); // always exactly +-1
    const otherCoefInIsolateEq = randInt(2, 9) * randSign();
    const otherA = randInt(2, 9) * randSign();
    const otherB = randInt(2, 9) * randSign();

    let a1: number, b1: number, a2: number, b2: number;
    if (isolateEq === 1 && isolateVar === "x") {
      a1 = isoCoef;
      b1 = otherCoefInIsolateEq;
      a2 = otherA;
      b2 = otherB;
    } else if (isolateEq === 1 && isolateVar === "y") {
      b1 = isoCoef;
      a1 = otherCoefInIsolateEq;
      a2 = otherA;
      b2 = otherB;
    } else if (isolateEq === 2 && isolateVar === "x") {
      a2 = isoCoef;
      b2 = otherCoefInIsolateEq;
      a1 = otherA;
      b1 = otherB;
    } else {
      b2 = isoCoef;
      a2 = otherCoefInIsolateEq;
      a1 = otherA;
      b1 = otherB;
    }

    // Degenerate (dependent) system guard - must have a unique solution.
    const det = a1 * b2 - a2 * b1;
    if (det === 0) continue;

    let x0 = randInt(-10, 10);
    while (x0 === 0) x0 = randInt(-10, 10);
    let y0 = randInt(-10, 10);
    while (y0 === 0) y0 = randInt(-10, 10);

    const c1 = a1 * x0 + b1 * y0;
    const d2 = a2 * x0 + b2 * y0;

    // The isolated equation's right side can't be 0: it becomes the
    // constant in the two-step equation solved later, and a constant of
    // 0 leaves that step with no distinct wrong answers to offer (this
    // crashed about 1 in 100 generated problems).
    if ((isolateEq === 1 ? c1 : d2) === 0) continue;

    return { a1, b1, c1, a2, b2, d2, isolateEq, isolateVar, x0, y0 };
  }
  // Extremely unlikely fallback.
  return { a1: 1, b1: 3, c1: 7, a2: 2, b2: -1, d2: 3, isolateEq: 1, isolateVar: "x", x0: 1, y0: 2 };
}

function equationRow(a: number, b: number, rhs: number): Cells {
  return sysRow(assembleRow(renderMultiplyTerm(a, "x"), renderMultiplyTerm(b, "y", true), renderConstant(rhs), "expressionLeft", "="));
}

function pickDistinctDistractors(correct: string, candidates: { text: string; tag: string }[], count: number): { text: string; tag: string }[] {
  const seen = new Set([correct]);
  const out: { text: string; tag: string }[] = [];
  for (const c of candidates) {
    if (out.length === count) break;
    if (seen.has(c.text)) continue;
    seen.add(c.text);
    out.push(c);
  }
  let fallbackOffset = 1;
  while (out.length < count) {
    out.push({ text: `${correct}~${fallbackOffset}`, tag: "arithmetic_slip" });
    fallbackOffset++;
  }
  return out;
}

function buildChoices(correctText: string, candidates: { text: string; tag: string }[]): Choice[] {
  const distractors = pickDistinctDistractors(correctText, candidates, 2);
  return shuffle([
    { text: correctText, isCorrect: true, misconceptionTag: null },
    { text: distractors[0].text, isCorrect: false, misconceptionTag: distractors[0].tag },
    { text: distractors[1].text, isCorrect: false, misconceptionTag: distractors[1].tag },
  ]);
}

function finalAnswerChoices(x0: number, y0: number): Choice[] {
  return buildChoices(`$(${x0}, ${y0})$`, [
    { text: `$(${y0}, ${x0})$`, tag: "swapped_x_and_y" },
    { text: `$(${-x0}, ${-y0})$`, tag: "sign_error" },
    { text: `$(${x0 + 1}, ${y0})$`, tag: "arithmetic_slip" },
    { text: `$(${x0}, ${y0 + 1})$`, tag: "arithmetic_slip" },
  ]);
}

// Represents "constant - (coef*symbol)" as readable text - used to show
// what's left after moving a term to the other side of the equation.
function subtractTermText(constant: number, coef: number, symbol: string): string {
  const opSign = coef >= 0 ? "-" : "+";
  const magText = renderMultiplyTerm(Math.abs(coef), symbol);
  return `${constant} ${opSign} ${magText}`;
}

export function buildSubstitutionSolverInstance(inst: SubstitutionInstance): SolverInstance {
  const { a1, b1, c1, a2, b2, d2, isolateEq, isolateVar, x0, y0 } = inst;

  const eq1Row = equationRow(a1, b1, c1);
  const eq2Row = equationRow(a2, b2, d2);
  const initialRow: PairedGridRow = { eq1: eq1Row, eq2: eq2Row };

  const isoCoef = isolateEq === 1 ? (isolateVar === "x" ? a1 : b1) : isolateVar === "x" ? a2 : b2;
  const otherCoefInIsolateEq = isolateEq === 1 ? (isolateVar === "x" ? b1 : a1) : isolateVar === "x" ? b2 : a2;
  const isolateEqRHS = isolateEq === 1 ? c1 : d2;
  const remainingVar: Variable = isolateVar === "x" ? "y" : "x";
  const isolateEqRow = isolateEq === 1 ? eq1Row : eq2Row;

  // The equation the variable is taken out of. Equation 2 is the last line
  // of the system, so its work goes right under it, crossing out in the
  // system's own line; Equation 1 is written once more under the system,
  // as the first line of that work (as elimination writes the equation it
  // puts its answer back into).
  const sourceSlot = isolateEq === 2 ? "__initial__" : "isolate_source";
  const sourceUpdate = (cells: Cells) =>
    isolateEq === 2
      ? { slotId: sourceSlot, row: { eq1: eq1Row, eq2: cells } as PairedGridRow }
      : { slotId: sourceSlot, row: { cells } as GridRow };

  // --- Step 1: choose which (equation, variable) to isolate ---
  const chooseIsolate: SolverStep = {
    stepId: "choose_isolate",
    rowUpdates: isolateEq === 1 ? [sourceUpdate(isolateEqRow)] : [],
    noteOnSecondEquation: isolateEq === 2,
    prompt: "Which variable is easiest to get alone?",
    // Fixed order (not shuffled) - x in Eq1, y in Eq1, x in Eq2, y in Eq2 -
    // so the choices are predictable to scan, not rearranged every time.
    choices: ([1, 2] as const).flatMap((eqNum) =>
      (["x", "y"] as const).map((v) => ({
        text: `${v} in Equation ${eqNum}`,
        isCorrect: eqNum === isolateEq && v === isolateVar,
        misconceptionTag: eqNum === isolateEq && v === isolateVar ? null : "chose_harder_variable_to_isolate",
      }))
    ),
    explanationOnCorrect: `${isolateVar} in Equation ${isolateEq} has a coefficient of ${isoCoef === 1 ? "1" : "-1"}, the easiest to work with.`,
  };

  // --- Step 2a: move the other term to the other side ---
  // The term being moved and the term written under it are crossed out in
  // place, and the line that's left is written below.
  const movingTermCoef = -otherCoefInIsolateEq; // the value being added/subtracted to cancel the original term
  const movingTermText = renderMultiplyTerm(movingTermCoef, remainingVar, true, false);
  const movingCol = isolateVar === "x" ? 2 : 1; // the column of the term being moved
  // (its right side turns green too: with the green term added, it makes
  // the green right side written below)
  const sourceMarked = isolateEqRow.map((c, i) =>
    i === movingCol ? `MARKEDTERM:${c}` : i === 4 ? `\\textcolor{${ADDED_GREEN}}{${c}}` : c
  ) as Cells;
  // The term added or subtracted is green on the right side, where it stays
  // (the first of elimination's part colors), and black where it's crossed
  // out with the term it cancels; the right side it makes is green, on its
  // own line and in the fraction.
  const movingTermGreen = `\\textcolor{${ADDED_GREEN}}{${movingTermText}}`;
  const cancelCells: Cells = ["", BLANK, BLANK, "", movingTermGreen];
  cancelCells[movingCol] = `MARKEDTERM:${movingTermText}`;
  const movedRHS = `\\textcolor{${ADDED_GREEN}}{${subtractTermText(isolateEqRHS, otherCoefInIsolateEq, remainingVar)}}`;
  const movedRow: GridRow = { cells: loneRow(renderMultiplyTerm(isoCoef, isolateVar), "=", movedRHS) };
  const moveDirection = otherCoefInIsolateEq >= 0 ? "Subtract" : "Add";
  const moveWord = otherCoefInIsolateEq >= 0 ? "from" : "to";
  const moveTermText = renderMultiplyTerm(Math.abs(otherCoefInIsolateEq), remainingVar);
  // The actual term as it appears in the equation, with its real sign -
  // used only in the prompt, which asks about a specific term that's
  // literally sitting there (e.g. "-3x"), not an abstract magnitude.
  const actualMoveTermText = renderMultiplyTerm(otherCoefInIsolateEq, remainingVar);
  const isolateMoveTerm: SolverStep = {
    stepId: "isolate_move_term",
    // (the cancel line first: its action goes beside it)
    rowUpdates: [
      { slotId: "cancel", row: { cells: cancelCells } },
      sourceUpdate(sourceMarked),
      { slotId: "isolate", row: movedRow },
    ],
    prompt: `What operation removes $${actualMoveTermText}$ from the left side of Equation ${isolateEq}?`,
    choices: buildChoices(`${moveDirection}ing $${moveTermText}$ ${moveWord} both sides`, [
      { text: `${moveDirection === "Subtract" ? "Adding" : "Subtracting"} $${moveTermText}$ ${moveWord === "from" ? "to" : "from"} both sides`, tag: "flipped_the_operation" },
      { text: `Dividing both sides by $${Math.abs(otherCoefInIsolateEq)}$`, tag: "targets_wrong_term_first" },
    ]),
    explanationOnCorrect: `${moveDirection}ing $${moveTermText}$ ${moveWord} both sides undoes the $${moveDirection === "Subtract" ? "+" : "-"}${moveTermText}$.`,
  };

  // --- Step 2b: divide by the coefficient (always +-1, but always asked) ---
  // term1/term2 are the two pieces of the isolated expression - kept
  // separate (not just a combined string) because they're fed directly
  // into the distribute-arrow diagram used a few steps later.
  let isoTerm1: number; // constant part
  let isoTerm2Coef: number; // coefficient of remainingVar part
  if (isoCoef === 1) {
    isoTerm1 = isolateEqRHS;
    isoTerm2Coef = -otherCoefInIsolateEq;
  } else {
    // isoCoef === -1: negate everything
    isoTerm1 = -isolateEqRHS;
    isoTerm2Coef = otherCoefInIsolateEq;
  }
  const isolatedRHSExpr = `${renderConstant(isoTerm1)} ${isoTerm2Coef >= 0 ? "+" : "-"} ${renderMultiplyTerm(Math.abs(isoTerm2Coef), remainingVar)}`;
  const isolatedDisplay = `${isolateVar} = ${isolatedRHSExpr}`;
  // The division is written into the same line ("isolate"), in place.
  const divideAnnotationRow: GridRow = {
    cells: loneRow(
      `\\dfrac{${renderMultiplyTerm(isoCoef, isolateVar)}}{${isoCoef}}`,
      "=",
      `\\dfrac{${movedRHS}}{${isoCoef}}`
    ),
  };
  const isolateDivide: SolverStep = {
    stepId: "isolate_divide",
    rowUpdates: [{ slotId: "isolate", row: divideAnnotationRow }],
    prompt: `What do you divide on both sides to get $${isolateVar}$ alone?`,
    choices: buildChoices(`${isoCoef}`, [
      { text: `${-isoCoef}`, tag: "sign_error" },
      { text: `2`, tag: "arithmetic_slip" },
    ]),
    // (each part divided out, written in full: the sign change is easy to miss)
    explanationOnCorrect: `Dividing by $${isoCoef}$ ${isoCoef === 1 ? "leaves every part the same" : "flips every sign"}: $${renderMultiplyTerm(isoCoef, isolateVar)} \\div (${isoCoef}) = ${isolateVar}$, $${isolateEqRHS} \\div (${isoCoef}) = ${isolateEqRHS * isoCoef}$, and $${renderMultiplyTerm(-otherCoefInIsolateEq, remainingVar)} \\div (${isoCoef}) = ${renderMultiplyTerm(-otherCoefInIsolateEq * isoCoef, remainingVar)}$.`,
  };

  // --- Step 2c: simplify the fraction form - a genuine step, not revealed for free ---
  const isolatedFinalRow: GridRow = { cells: loneRow(isolateVar, "=", isolatedRHSExpr) };
  const isolateCompute: SolverStep = {
    stepId: "isolate_compute",
    rowUpdates: [{ slotId: "isolate_final", row: isolatedFinalRow }],
    prompt: "What is the fully simplified equation?",
    choices: buildChoices(`$${isolatedDisplay}$`, [
      // Forgot to actually divide the right side through - this is
      // exactly the row BEFORE this step (the un-divided moved form).
      // Collides with the correct answer whenever isoCoef is 1 (dividing
      // by 1 changes nothing), which is exactly why a third, always-safe
      // candidate exists below.
      { text: `$${isolateVar} = ${subtractTermText(isolateEqRHS, otherCoefInIsolateEq, remainingVar)}$`, tag: "forgot_final_operation" },
      // Flipped signs that shouldn't have flipped (meaningful even when
      // isoCoef is 1, where no flip was needed at all).
      { text: `$${isolateVar} = ${renderConstant(-isoTerm1)} ${isoTerm2Coef >= 0 ? "-" : "+"} ${renderMultiplyTerm(Math.abs(isoTerm2Coef), remainingVar)}$`, tag: "sign_error" },
      // Off-by-one on the constant - guaranteed to differ from the
      // correct answer regardless of isoCoef, unlike the first candidate.
      { text: `$${isolateVar} = ${renderConstant(isoTerm1 + 1)} ${isoTerm2Coef >= 0 ? "+" : "-"} ${renderMultiplyTerm(Math.abs(isoTerm2Coef), remainingVar)}$`, tag: "arithmetic_slip" },
    ]),
    explanationOnCorrect: `Simplifying gives $${isolatedDisplay}$.`,
  };

  // --- Step 3: choose what to substitute, and into which equation ---
  const otherEqNum: 1 | 2 = isolateEq === 1 ? 2 : 1;
  const otherA = otherEqNum === 1 ? a1 : a2;
  const otherB = otherEqNum === 1 ? b1 : b2;
  const otherRHS = otherEqNum === 1 ? c1 : d2;
  // The coefficient in the OTHER equation that multiplies the variable we just isolated:
  const multiplierCoef = isolateVar === "x" ? otherA : otherB;
  const keptCoef = isolateVar === "x" ? otherB : otherA; // the other equation's coefficient for remainingVar, untouched

  const isoTerm1Text = renderConstant(isoTerm1);
  const isoTerm2Text = renderMultiplyTerm(isoTerm2Coef, remainingVar);
  // The arc diagram shows term1 and term2 side by side with only a small
  // visual gap between them (no literal "+" character) - so a positive
  // term2 needs its "+" forced here, or the sign would be dropped.
  const isoTerm2TextForced = renderMultiplyTerm(isoTerm2Coef, remainingVar, true);
  const substitutedCell = `${multiplierCoef}(${isoTerm1Text}${isoTerm2Coef >= 0 ? "+" : ""}${isoTerm2Text})`;

  // The substituted line's whole left side is one piece (the arrows'
  // diagram, with the kept term before or after it), across all three term
  // columns, right up against the "=".
  const keptTermNatural = renderMultiplyTerm(keptCoef, remainingVar);
  const keptTermForced = renderMultiplyTerm(keptCoef, remainingVar, true);
  const substitutedRow: GridRow = {
    cells: [
      isolateVar === "x" ? `${substitutedCell} ${keptTermForced}` : `${keptTermNatural} ${multiplierCoef >= 0 ? "+" : ""}${substitutedCell}`,
      BLANK,
      BLANK,
      "=",
      renderConstant(otherRHS),
    ],
    firstCellSpans: 3,
  };

  const chooseSubstitute: SolverStep = {
    stepId: "choose_substitute",
    // (the equation substituted into turns bold, in black, in the system)
    rowUpdates: [
      { slotId: "substitute", row: substitutedRow },
      {
        slotId: "__initial__",
        row: {
          eq1: otherEqNum === 1 ? boldEquation(eq1Row) : eq1Row,
          eq2: otherEqNum === 2 ? boldEquation(eq2Row) : sourceMarked,
        } as PairedGridRow,
      },
    ],
    prompt: `You know $${isolatedDisplay}$. What should you substitute this into?`,
    // Fixed chronological order (not shuffled) - Equation 1 before
    // Equation 2, x before y - so the choices are predictable to scan.
    choices: [
      { eqNum: otherEqNum, varName: isolateVar, isCorrect: true, misconceptionTag: null },
      { eqNum: isolateEq, varName: isolateVar, isCorrect: false, misconceptionTag: "substituted_into_same_equation" },
      { eqNum: otherEqNum, varName: remainingVar, isCorrect: false, misconceptionTag: "substituted_wrong_variable" },
    ]
      .sort((a, b) => a.eqNum - b.eqNum || (a.varName === b.varName ? 0 : a.varName === "x" ? -1 : 1))
      .map((o) => ({ text: `Equation ${o.eqNum}, in place of $${o.varName}$`, isCorrect: o.isCorrect, misconceptionTag: o.misconceptionTag })),
    explanationOnCorrect: `Substituting into Equation ${otherEqNum} leaves an equation with only $${remainingVar}$.`,
  };

  // --- Steps 4-5: distribute the multiplier into the substituted expression ---
  const distributedConst = multiplierCoef * isoTerm1;
  const distributedVarCoef = multiplierCoef * isoTerm2Coef;
  const combinedVarCoef = keptCoef + distributedVarCoef;

  const distConstNatural = renderConstant(distributedConst);
  const distConstForced = distributedConst >= 0 ? `+${SIGN_GAP}${distributedConst}` : `-${SIGN_GAP}${Math.abs(distributedConst)}`;
  const distVarNatural = renderMultiplyTerm(distributedVarCoef, remainingVar);
  const distVarForced = renderMultiplyTerm(distributedVarCoef, remainingVar, true);

  // One term per column, each staying where it first appears:
  // isolateVar="x": distributed constant, distributed variable term, kept term.
  // isolateVar="y": kept term, distributed constant, distributed variable term.
  const afterConstRow: GridRow = {
    cells:
      isolateVar === "x"
        ? assembleRow3(distConstNatural, BLANK, BLANK, BLANK, "")
        : assembleRow3(keptTermNatural, distConstForced, BLANK, BLANK, ""),
  };
  const distributeConst: SolverStep = {
    stepId: "distribute_constant",
    rowUpdates: [{ slotId: "expand", row: afterConstRow }],
    prompt: `To clear the parentheses, use the distributive property. What is $${multiplierCoef} \\cdot ${isoTerm1}$?`,
    choices: buildChoices(`${distributedConst}`, [
      { text: `${-distributedConst}`, tag: "sign_error" },
      { text: `${isoTerm1}`, tag: "forgot_to_multiply_term" },
      // Both guaranteed distinct from distributedConst even when isoTerm1
      // is 0 - which collapses BOTH candidates above to 0 as well.
      { text: `${distributedConst + multiplierCoef}`, tag: "arithmetic_slip" },
      { text: `${distributedConst - multiplierCoef}`, tag: "arithmetic_slip" },
    ]),
    explanationOnCorrect: `$${multiplierCoef} \\cdot ${par(isoTerm1)} = ${distributedConst}$.`,
    distributeVisual: {
      // (a sign in front gets the same space after it as in the lines below)
      coefficient: isolateVar === "y" ? `${multiplierCoef >= 0 ? "+" : "-"}\\:${Math.abs(multiplierCoef)}` : `${multiplierCoef}`,
      term1: isoTerm1Text,
      term2: isoTerm2TextForced,
      ...(isolateVar === "x" ? { suffix: keptTermForced.replace(SIGN_GAP, "\\:") } : { prefix: keptTermNatural }),
      targetSlotId: "substitute",
      chooseStepId: "choose_substitute",
      firstTermStepId: "distribute_constant",
      secondTermStepId: "distribute_variable",
      termCols: [0, 2],
      alignRight: true,
    },
  };

  // The first point where the entire left side is known, so "= rhs" is
  // brought down now.
  const distributedRow: GridRow = {
    cells:
      isolateVar === "x"
        ? assembleRow3(distConstNatural, distVarForced, keptTermForced, renderConstant(otherRHS), "=")
        : assembleRow3(keptTermNatural, distConstForced, distVarForced, renderConstant(otherRHS), "="),
  };
  const distributeVariable: SolverStep = {
    stepId: "distribute_variable",
    rowUpdates: [{ slotId: "expand", row: distributedRow }],
    prompt: `To clear the parentheses, use the distributive property. What is $${multiplierCoef} \\cdot (${isoTerm2Text})$?`,
    choices: buildChoices(`$${renderMultiplyTerm(distributedVarCoef, remainingVar)}$`, [
      { text: `$${renderMultiplyTerm(-distributedVarCoef, remainingVar)}$`, tag: "sign_error" },
      { text: `$${renderMultiplyTerm(isoTerm2Coef, remainingVar)}$`, tag: "forgot_to_multiply_term" },
    ]),
    explanationOnCorrect: `${productWhy(multiplierCoef, isoTerm2Coef, remainingVar)}. The rest of the equation stays the same.`,
  };

  // --- Steps 6-8: solve the resulting two-step equation (reused from twoStepEquations.ts) ---
  const remainingValue = remainingVar === "x" ? x0 : y0;
  // variableFirst matches the order the combined line is written in: the
  // like terms combine where the first of them stood.
  const twoStepInstance = buildTwoStepInstance(
    {
      a: combinedVarCoef,
      b: distributedConst,
      form: "multiply",
      variableFirst: isolateVar === "y",
      orientation: "expressionLeft",
      rhs: otherRHS,
      solution: remainingValue,
    },
    remainingVar
  );
  // The two-step lines have two term columns; here they use the two
  // nearest the "=", and a side that is one term sits right against it.
  const LONE_TERM_SLOTS = new Set(["simplified", "coefficient_confirmed"]);
  // A coefficient of 1 leaves the variable alone once the constant is
  // gone: no divide-by-1 (or the two questions after it), and that line is
  // the answer.
  const coefficientIsOne = combinedVarCoef === 1;
  const SKIPPED_WHEN_ONE = new Set(["eliminate_coefficient", "confirm_coefficient_one", "compute_value"]);
  const FIRST_ANSWER_SLOT = coefficientIsOne ? "simplified" : "coefficient_confirmed";
  const twoStepCells = (slotId: string, c: readonly string[]): Cells => {
    if (LONE_TERM_SLOTS.has(slotId)) {
      const terms = [c[0], c[1]].filter((t) => !isBlank(t));
      if (terms.length === 1) return loneRow(terms[0], c[2], c[3]);
    }
    return ["", c[0], c[1], c[2], c[3]];
  };

  // Naming the two like terms explicitly before asking for their sum,
  // since a column sits between them. (one line of math: the sign already
  // gets its own space, so the gap the work's columns put after it is
  // left out)
  const likeTermsText = (
    isolateVar === "y" ? `${keptTermNatural} ${distVarForced}` : `${distVarNatural} ${keptTermForced}`
  ).replace(/\\hspace\{0\.5em\}/g, "");
  // Exactly the line the two-step solve starts from, so its crossing out
  // happens right in this line.
  const finalExpandedRow: GridRow = { cells: twoStepCells("__initial__", (twoStepInstance.initialRow as GridRow).cells) };
  const combineTerms: SolverStep = {
    stepId: "combine_terms",
    rowUpdates: [{ slotId: "expand_combined", row: finalExpandedRow }],
    prompt:
      isolateVar === "y"
        ? `$${keptTermNatural}$ and $${renderMultiplyTerm(distributedVarCoef, remainingVar)}$ are like terms. What is $${likeTermsText}$?`
        : `$${renderMultiplyTerm(distributedVarCoef, remainingVar)}$ and $${keptTermNatural}$ are like terms. What is $${likeTermsText}$?`,
    choices: buildChoices(`$${renderMultiplyTerm(combinedVarCoef, remainingVar)}$`, [
      { text: `$${renderMultiplyTerm(-combinedVarCoef, remainingVar)}$`, tag: "sign_error" },
      { text: `$${renderMultiplyTerm(keptCoef - distributedVarCoef, remainingVar)}$`, tag: "wrong_operation_choice" },
    ]),
    explanationOnCorrect: (isolateVar === "y" ? sumWhy(keptCoef, distributedVarCoef < 0 ? "-" : "+", Math.abs(distributedVarCoef), remainingVar) : sumWhy(distributedVarCoef, keptCoef < 0 ? "-" : "+", Math.abs(keptCoef), remainingVar)),
  };

  // The divide's Why names each part being divided (not the results: the
  // next two questions ask for them).
  const solveRhs = otherRHS - distributedConst;
  const byCoef = combinedVarCoef < 0 ? `(${combinedVarCoef})` : `${combinedVarCoef}`;
  const divideWhy = `Dividing both sides by $${combinedVarCoef}$ divides every part by $${combinedVarCoef}$: $${renderMultiplyTerm(combinedVarCoef, remainingVar)} \\div ${byCoef}$ and $${solveRhs} \\div ${byCoef}$.`;
  const solveForRemainingSteps = twoStepInstance.steps.filter((step) => !(coefficientIsOne && SKIPPED_WHEN_ONE.has(step.stepId))).map((step) => ({
    ...step,
    ...(step.stepId === "eliminate_coefficient" ? { explanationOnCorrect: divideWhy } : {}),
    rowUpdates: step.rowUpdates.map((u) => {
      if (!("cells" in u.row)) return u;
      const cells = twoStepCells(u.slotId, u.row.cells);
      const first = u.slotId === FIRST_ANSWER_SLOT;
      return {
        ...u,
        slotId: u.slotId === "__initial__" ? "expand_combined" : `solve_${u.slotId}`,
        row: { ...u.row, cells: first ? cells.map(bold) : cells, highlight: first ? ("phase-blue" as const) : undefined },
      };
    }),
  }));

  // --- Step 9: back-substitute into the isolated expression ---
  const isolatedValue = isolateVar === "x" ? x0 : y0;
  const backSubComputed = isoTerm2Coef * remainingValue;
  // The value put back in is in the first answer's bold blue.
  const backSubValue = `(\\boldsymbol{\\textcolor{${SOLVED_BLUE}}{${remainingValue}}})`;
  const backSubExprPending = `${isoTerm1Text} ${isoTerm2Coef >= 0 ? "+" : "-"} ${Math.abs(isoTerm2Coef) === 1 ? "" : Math.abs(isoTerm2Coef)}${backSubValue}`;
  const backSubPendingRow: GridRow = { cells: loneRow(isolateVar, "=", backSubExprPending) };
  const chooseBackSubstitute: SolverStep = {
    stepId: "choose_back_substitute",
    rowUpdates: [{ slotId: "back_substitute_pending", row: backSubPendingRow }],
    prompt: `You know $${remainingVar} = ${remainingValue}$. What should you substitute this into?`,
    choices: shuffle([
      { text: `The equation with $${isolateVar}$ alone ($${isolateVar} = ...$)`, isCorrect: true, misconceptionTag: null },
      { text: `Equation ${otherEqNum} (the one you just solved)`, isCorrect: false, misconceptionTag: "substituted_into_wrong_equation" },
      { text: `The original Equation ${isolateEq} (before it was rearranged)`, isCorrect: false, misconceptionTag: "used_unsimplified_form" },
    ]),
    explanationOnCorrect: `$${isolateVar}$ is already alone in that equation.`,
  };
  const backSubIntermediateRow: GridRow = {
    cells: loneRow(isolateVar, "=", `${isoTerm1Text} ${backSubComputed >= 0 ? "+" : "-"} ${Math.abs(backSubComputed)}`),
  };
  const backSubStep: SolverStep = {
    stepId: "back_substitute",
    rowUpdates: [{ slotId: "back_substitute_computed", row: backSubIntermediateRow }],
    prompt: `You know $${remainingVar} = ${remainingValue}$. What is $${isoTerm2Coef} \\cdot ${remainingValue}$?`,
    choices: buildChoices(`${backSubComputed}`, [
      { text: `${-backSubComputed}`, tag: "sign_error" },
      { text: `${isoTerm2Coef + remainingValue}`, tag: "arithmetic_slip" },
      // Guaranteed distinct - covers the rare coincidence where
      // isoTerm2Coef + remainingValue equals their product (2 + 2 = 2 x 2).
      { text: `${backSubComputed + 1}`, tag: "arithmetic_slip" },
    ]),
    explanationOnCorrect: `$${isoTerm2Coef} \\cdot ${par(remainingValue)} = ${backSubComputed}$.`,
  };

  // The second answer, in bold red.
  const backSubFinalRow: GridRow = { cells: loneRow(isolateVar, "=", `${isolatedValue}`).map(bold) as Cells, highlight: "phase-red" };
  const backSubComputeStep: SolverStep = {
    stepId: "back_substitute_compute",
    rowUpdates: [{ slotId: "back_substitute_final", row: backSubFinalRow }],
    prompt: `What is $${isoTerm1} ${backSubComputed >= 0 ? "+" : "-"} ${Math.abs(backSubComputed)}$?`,
    choices: buildChoices(`${isolateVar} = ${isolatedValue}`, [
      { text: `${isolateVar} = ${-isolatedValue}`, tag: "sign_error" },
      { text: `${isolateVar} = ${isoTerm1 - backSubComputed}`, tag: "wrong_operation_choice" },
      // Guaranteed distinct - when isoTerm1 is 0, the two candidates
      // above both reduce to -backSubComputed and collide.
      { text: `${isolateVar} = ${isolatedValue + 1}`, tag: "arithmetic_slip" },
    ]),
    explanationOnCorrect: `$${isoTerm1} ${backSubComputed >= 0 ? "+" : "-"} ${Math.abs(backSubComputed)} = ${isolatedValue}$.`,
  };

  // --- Step 10: final answer ---
  const finalAnswer: SolverStep = {
    stepId: "final_answer",
    rowUpdates: [],
    prompt: "What is the solution to the system?",
    choices: finalAnswerChoices(x0, y0),
    explanationOnCorrect: `The solution is $x = ${x0}$, $y = ${y0}$.`,
  };

  return {
    initialRow,
    steps: [
      chooseIsolate,
      isolateMoveTerm,
      // a coefficient of 1 leaves the variable alone already: no divide-by-1
      ...(isoCoef === 1 ? [] : [isolateDivide, isolateCompute]),
      chooseSubstitute,
      distributeConst,
      distributeVariable,
      combineTerms,
      ...solveForRemainingSteps,
      chooseBackSubstitute,
      backSubStep,
      backSubComputeStep,
      finalAnswer,
    ],
    eqColumnIndex: 3,
    termAlign: "right",
    // (the substituted line is a new one-variable equation, and putting the
    // answer back is another new piece of work: each lines up only with
    // itself, so a long line in one never widens another)
    newColumnsFrom: ["substitute", "back_substitute_pending"],
  };
}

export function generateSubstitutionInstance(): SolverInstance {
  const inst = generateSubstitution();
  return buildSubstitutionSolverInstance(inst);
}
