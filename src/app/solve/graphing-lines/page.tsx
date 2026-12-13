"use client";

// Graphing lines: y = mx + b, flat and vertical lines, and lines solved for
// y first. See docs/graphing-lines-design.md. The buttons at the top pick
// one kind, or All for a mix.

import { type CSSProperties, useEffect, useState } from "react";
import LineGraphActivity from "@/components/lines/LineGraphActivity";
import { type LineProblem, randomFlatOrVertical, randomSlopeIntercept, randomSolveForY } from "@/lib/lines/graphLine";

type Kind = "slope" | "flat" | "solve";
type Choice = "all" | Kind;
const CHOICES: [Choice, string][] = [
  ["all", "All"],
  ["slope", "y = mx + b"],
  ["flat", "Flat and vertical"],
  ["solve", "Solve for y first"],
];
const KINDS: Kind[] = ["slope", "flat", "solve"];
const MAKE: Record<Kind, () => LineProblem> = { slope: randomSlopeIntercept, flat: randomFlatOrVertical, solve: randomSolveForY };

export default function GraphingLinesPage() {
  const [choice, setChoice] = useState<Choice>("all");
  const [kind, setKind] = useState<Kind | null>(null);
  const [problem, setProblem] = useState<LineProblem | null>(null);
  const [count, setCount] = useState(0);

  // a new problem of the chosen kind (All: a different kind from the last one)
  function next(c: Choice, last?: Kind | null) {
    const k = c === "all" ? KINDS.filter((x) => x !== last)[Math.floor(Math.random() * (last ? 2 : 3))] : c;
    setKind(k);
    setProblem(MAKE[k]());
    setCount((n) => n + 1);
  }
  // made in the browser only, so the page and the server agree
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random, so made after the page loads
    next("all");
  }, []);

  const pill = (active: boolean): CSSProperties => ({
    border: `1px solid ${active ? "var(--blue)" : "var(--line)"}`,
    borderRadius: 999,
    padding: "7px 16px",
    fontSize: 14,
    fontWeight: 700,
    cursor: active ? "default" : "pointer",
    background: active ? "var(--blue)" : "var(--card)",
    color: active ? "#fff" : "var(--ink)",
  });

  return (
    <div style={{ maxWidth: 1300, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 30, marginBottom: 8 }}>Graphing Lines</h1>
      <p style={{ color: "var(--ink-soft)", fontSize: 15, marginBottom: 16 }}>Start at the y-intercept, b, then use the slope, m, to find the next point.</p>
      <div role="group" aria-label="Kind of problem" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
        {CHOICES.map(([c, label]) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === choice}
            onClick={() => {
              if (c === choice) return;
              setChoice(c);
              next(c, kind);
            }}
            style={pill(c === choice)}
          >
            {label}
          </button>
        ))}
      </div>
      {problem ? <LineGraphActivity key={count} problem={problem} onNew={() => next(choice, kind)} /> : <div style={{ minHeight: 600 }} />}
    </div>
  );
}
