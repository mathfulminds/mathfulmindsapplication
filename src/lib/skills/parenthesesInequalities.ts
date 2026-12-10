import type { SolverInstance, SolverStep, Choice, GridRow } from "./types";
import { par, productWhy } from "./whyText";
import {
  BLANK,
  Orientation,
  assembleRow,
  eqColumnIndexFor,
  randBool,
  randInt,
  randSign,
  renderConstant,
  renderMultiplyTerm,
  shuffle,
} from "./isolateVariableCore";
import { ComparisonSymbol, randomSymbol } from "./inequalityCore";
import { buildSolverInstance as buildTwoStepInequalityInstance } from "./twoStepInequalities";

// m(nx + p) [sym] q. Same structure as parenthesesEquations.ts: two
// distribute sub-steps, then delegate to the existing two-step inequality
// engine (which owns its own sign-flip gates for the steps that follow -
// distribution itself never flips the symbol, since it rewrites one side
// rather than operating on both). variableFirst is fixed true for the
// same alignment reason as the equation version.
//
// Plain "(" and ")" are used rather than KaTeX's \left( \right) - see the
// comment in parenthesesEquations.ts for why splitting \left/\right
// across two separately-rendered cells produces invalid LaTeX per cell.
interface ParenInequalityInstance {
  m: number;
  n: number;
  p: number;
  q: number;
  orientation: Orientation;
  boundary: number;
  origSymbol: ComparisonSymbol;
}

export function generateParenInequality(): ParenInequalityInstance {
  const m = randInt(2, 9) * randSign();
  let n = randInt(1, 4) * randSign();
  while (n === 0) n = randInt(1, 4) * randSign();
  const p = randInt(1, 12) * randSign();

  let x = randInt(-10, 10);
  while (x === 0) x = randInt(-10, 10);
  const q = m * (n * x + p);

  return {
    m,
    n,
    p,
    q,
    orientation: randBool() ? "expressionLeft" : "expressionRight",
    boundary: x,
    origSymbol: randomSymbol(randInt),
  };
}

export function buildParenInequalitySolverInstance(
  ineq: ParenInequalityInstance,
  variableSymbol: string = "x"
): SolverInstance {
  const { m, n, p, q, orientation, boundary, origSymbol } = ineq;

  const nxNatural = renderMultiplyTerm(n, variableSymbol);
  const pSigned = renderConstant(p, true);
  const term1ColOriginal = `${m}(${nxNatural}`;
  const term2ColOriginal = `${pSigned})`;

  const initialRow: GridRow = {
    cells: assembleRow(term1ColOriginal, term2ColOriginal, renderConstant(q), orientation, origSymbol),
  };

  const mn = m * n;
  const mp = m * p;
  const mnxNatural = renderMultiplyTerm(mn, variableSymbol);
  const mpSigned = renderConstant(mp, true);

  // "distributed" is passed as the initial-slot override, since that's
  // the slot THIS file's own distribute steps put the post-distribution
  // equation into - not "__initial__", which stays on the pre-
  // distribution row here. Same fix already made for
  // parenthesesEquations.ts.
  const twoStep = buildTwoStepInequalityInstance(
    {
      a: mn,
      b: mp,
      form: "multiply",
      variableFirst: true,
      orientation,
      rhs: q,
      boundary,
      origSymbol,
    },
    variableSymbol,
    "distributed"
  );

  // Only the distributed term appears here - everything else (the still-
  // undistributed second term, the symbol, and the boundary) stays
  // blank until distribute_second_term reveals the complete line at
  // once. The arc diagram itself is unaffected - it's driven separately
  // by arcsShown. Same fix already made for parenthesesEquations.ts.
  //
  // \mathrlap + \phantom makes this reserve the SAME width as
  // term1ColOriginal ("3(x") while still rendering visibly at the left
  // edge of that space - without this, termAlign:"right" (needed
  // elsewhere for digit-place alignment across rows) would push the
  // shorter "3x" to the RIGHT edge of the column instead, landing under
  // "x" rather than under "3(" where the original term started.
  const mnxNaturalLeftAligned = `\\mathrlap{${mnxNatural}}\\phantom{${term1ColOriginal}}`;
  const rowAfterFirstTerm: GridRow = {
    cells: assembleRow(mnxNaturalLeftAligned, BLANK, BLANK, orientation, ""),
  };

  const step1Choices: Choice[] = shuffle([
    { text: `$${mnxNatural}$`, isCorrect: true, misconceptionTag: null },
    { text: `$${renderMultiplyTerm(-mn, variableSymbol)}$`, isCorrect: false, misconceptionTag: "sign_error" },
    { text: `$${nxNatural}$`, isCorrect: false, misconceptionTag: "forgot_outside_coefficient" },
  ]);

  const distributeFirstTerm: SolverStep = {
    stepId: "distribute_first_term",
    rowUpdates: [{ slotId: "distributed", row: rowAfterFirstTerm }],
    prompt: `What is $${m} \\cdot ${nxNatural}$?`,
    choices: step1Choices,
    explanationOnCorrect: `${productWhy(m, n, variableSymbol)}.`,
    distributeVisual: { coefficient: `${m}`, term1: nxNatural, term2: pSigned },
  };

  const step2Choices: Choice[] = shuffle([
    { text: `$${mpSigned}$`, isCorrect: true, misconceptionTag: null },
    { text: `$${renderConstant(-mp, true)}$`, isCorrect: false, misconceptionTag: "sign_error" },
    { text: `$${pSigned}$`, isCorrect: false, misconceptionTag: "forgot_to_distribute_second_term" },
  ]);

  const distributeSecondTerm: SolverStep = {
    stepId: "distribute_second_term",
    rowUpdates: [{ slotId: "distributed", row: twoStep.initialRow }],
    prompt: `What is $${m} \\cdot ${p}$?`,
    choices: step2Choices,
    explanationOnCorrect: `$${m} \\cdot ${par(p)} = ${mp}$. The rest of the inequality stays the same.`,
    distributeVisual: { coefficient: `${m}`, term1: nxNatural, term2: pSigned },
  };

  return {
    initialRow,
    steps: [distributeFirstTerm, distributeSecondTerm, ...twoStep.steps],
    eqColumnIndex: eqColumnIndexFor(orientation),
    termAlign: "right",
  };
}

export function generateParenthesesInequalityInstance(): SolverInstance {
  const ineq = generateParenInequality();
  return buildParenInequalitySolverInstance(ineq);
}
