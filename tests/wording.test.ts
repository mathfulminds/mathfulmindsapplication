// Phase 3: the owner's wording rules, checked on everything a student can be
// shown - every question, every answer choice and every explanation that the
// problem generators make.
//
//   - "you", never "we"
//   - "undo", never "cancel"
//   - "alone", never "isolated", "by itself" or "on its own"
//   - "symbol" for < > ≤ ≥ ; "sign" only means positive or negative
//   - multiplication is the raised dot inside math, never × or a typed dot
//   - an answer choice that names an operation ends in "-ing"
//     ("Dividing both sides by 3", not "Divide both sides by 3")
//   - math is shown in the math typeface: no number or lone letter is left
//     in the ordinary words of a question or a choice
import { describe, expect, it } from "vitest";
import { autoMath } from "@/lib/display/autoMath";
import { GENERATORS, isInstance, withSeed } from "./helpers";

const RUNS = 200;

// the words outside the math ($...$) of a piece of text
const prose = (text: string) => text.replace(/\$[^$]*\$/g, " § ");

// Text the way it reaches the screen: questions, choices and explanations all
// go through autoMath, which puts math typed as plain text into the math
// typeface. A number written between number markers (a decimal or fraction
// the student can switch the form of) is drawn as math by the renderer, so
// here it stands in as a plain number.
const asShown = (text: string) => autoMath(text.replace(/\u0003[^\u0004]*\u0004/g, "7"));

type Where = "question" | "choice" | "explanation";
interface Rule {
  name: string;
  where?: Where[];
  broken: (text: string) => boolean;
}

export const RULES: Rule[] = [
  { name: 'says "cancel"', broken: (t) => /cancel/i.test(t) },
  // ("Let's" is the owner's own wording in several questions, so it is allowed)
  { name: 'says "we"', broken: (t) => /\b(we|we're|we'll|we've|our|us)\b/i.test(prose(t)) },
  // ("a number divided by itself is 1" is the owner's wording: there "itself" is the number)
  { name: 'says "isolated", "by itself" or "on its own"', broken: (t) => /isolat|(?<!divided |multiplied )by itself|by themselves|on its own|on their own/i.test(prose(t)) },
  { name: '"sign" used for an inequality symbol', broken: (t) => /inequality signs?\b|\bsigns? (flips?|stays?|points?|reverses?)\b|flip(s|ped|ping)? the sign|\bsign flips?\b/i.test(prose(t)) },
  { name: "multiplication written as × or a typed dot", broken: (t) => /×|\\times/.test(t) || /·/.test(prose(asShown(t))) },
  {
    name: 'an operation choice that does not end in "-ing"',
    where: ["choice"],
    broken: (t) => /^(Divide|Multiply|Add|Subtract|Take|Swap|Flip|Distribute|Combine|Cross multiply|Square|Move|Factor)\b/.test(t.trim()),
  },
  {
    // ("Equation 1" is a name, not math)
    name: "math written as plain text",
    where: ["question", "choice"],
    broken: (t) => /\d|(?<![A-Za-z'’])[b-zB-HJ-Z](?![A-Za-z'’])|[=<>≤≥+−÷^]/.test(prose(asShown(t)).replace(/Equation \d/g, "").replace(/"[−+<>≤≥=]"/g, "")) && !/^[A-Z]+:/.test(t),
  },
];

interface Shown {
  where: Where;
  stepId: string;
  text: string;
}
export function shownText(instance: { steps: { stepId: string; prompt: string; explanationOnCorrect?: string; choices: { text: string }[] }[] }): Shown[] {
  const out: Shown[] = [];
  for (const s of instance.steps) {
    out.push({ where: "question", stepId: s.stepId, text: s.prompt });
    for (const c of s.choices) out.push({ where: "choice", stepId: s.stepId, text: c.text });
    if (s.explanationOnCorrect) out.push({ where: "explanation", stepId: s.stepId, text: s.explanationOnCorrect });
  }
  return out;
}

describe("wording rules", () => {
  for (const g of GENERATORS) {
    it(`${g.name}: ${RUNS} seeded runs`, () => {
      // rule + kind of step -> one example
      const found = new Map<string, string>();
      for (let seed = 1; seed <= RUNS; seed++) {
        const result = withSeed(seed, g.run);
        if (!isInstance(result)) continue;
        for (const shown of shownText(result)) {
          for (const rule of RULES) {
            if (rule.where && !rule.where.includes(shown.where)) continue;
            if (!rule.broken(shown.text)) continue;
            const key = `${rule.name} | ${shown.where} | ${shown.stepId.replace(/\d+/g, "N")}`;
            if (!found.has(key)) found.set(key, `${key} | ${shown.text}`);
          }
        }
      }
      expect([...found.values()], "wording rules broken").toEqual([]);
    });
  }
});
