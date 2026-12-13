"use client";

// One "slope from a graph" problem: the student taps the start point, the
// corner straight up or down from it (the rise), then the other point (the
// run), and the app draws the slope triangle. Then the rise, the run and the
// slope, as multiple choice, and Why?. Give it a new key for each problem.

import { useId, useMemo, useState } from "react";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph, { type PlacedPoint } from "@/components/graph/PointGraph";
import {
  type Pt,
  type SlopeGraphProblem,
  PROMPTS,
  cornerOf,
  questions,
  riseHint,
  riseOf,
  runOf,
  whyLines,
} from "@/lib/slope/slopeGraph";

// Text with math between $ signs; fractions full size with room around them.
function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split("$").map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ display: "inline-block", verticalAlign: "middle", lineHeight: 1.2, margin: /\\frac/.test(part) ? "3px 1px" : 0, whiteSpace: "nowrap" }}>
            <InlineMath math={part.replace(/\\d?frac/g, "\\dfrac")} />
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

const btn = { padding: "10px 16px", borderRadius: 10, fontSize: 14, cursor: "pointer" };
const goldBox = { border: "1px solid var(--gold)", background: "#fdf6e3", borderRadius: 10, padding: "10px 12px", fontSize: 14, lineHeight: 1.55 };
const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;
const RISE = "var(--blue)";
const RUN = "var(--coral)"; // y's are blue and x's are red, as in the formula

// The problem, one step at a time, like the other skills: the taps (no
// rise to tap on a flat line, no run on a vertical one), then the rise, the
// run and the slope. A step is answered, then Next step moves on; Previous
// step looks back; Start over begins again.
type Step = { kind: "start" | "rise" | "run" } | { kind: "question"; i: number };

export default function SlopeGraphActivity({ problem: p, onNew }: { problem: SlopeGraphProblem; onNew?: () => void }) {
  const clip = "slope" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const rise = riseOf(p);
  const run = runOf(p);
  const corner = cornerOf(p);
  const qs = useMemo(() => questions(p).map((q) => ({ ...q, choices: [q.right, ...q.wrong].sort(() => Math.random() - 0.5) })), [p]);
  const steps = useMemo<Step[]>(
    () => [
      { kind: "start" },
      ...(rise !== 0 ? [{ kind: "rise" as const }] : []),
      ...(run !== 0 ? [{ kind: "run" as const }] : []),
      ...qs.map((_, i) => ({ kind: "question" as const, i })),
    ],
    [rise, run, qs]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed] = useState(false); // this step is answered
  const [furthest, setFurthest] = useState(0);
  const [note, setNote] = useState<string | null>(null); // "Not quite..." after a wrong tap
  const [hint, setHint] = useState(false);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [showWhy, setShowWhy] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const done = isLast && revealed;
  // a step counts once it's answered
  const earned = (kind: Step["kind"], i = 0) => {
    const k = steps.findIndex((st) => st.kind === kind && (st.kind !== "question" || st.i === i));
    return k >= 0 && (k < stepIndex || (k === stepIndex && revealed));
  };

  function goTo(k: number) {
    setStepIndex(k);
    setRevealed(k < furthest || (k === furthest && revealed && k === stepIndex));
    setNote(null);
    setHint(false);
    setWrongPicks([]);
  }
  function answered() {
    setRevealed(true);
    setHint(false);
    setFurthest((f) => Math.max(f, stepIndex + 1));
  }
  function startOver() {
    setStepIndex(0);
    setRevealed(false);
    setFurthest(0);
    setNote(null);
    setHint(false);
    setWrongPicks([]);
    setShowWhy(false);
    setConfirmRestart(false);
  }

  function tap(c: Pt) {
    if (revealed || step.kind === "question") return;
    if (step.kind === "start") {
      if (same(c, p.a)) {
        answered();
        setNote(rise === 0 ? "The two points are level, so the rise is 0." : null);
      } else setNote(run === 0 ? "Start from the lower point." : "Start from the point on the left.");
    } else if (step.kind === "rise") {
      if (same(c, corner)) {
        answered();
        // a vertical line: the corner is the other point, and there's no run
        setNote(run === 0 ? "That's the other point, so the run is 0." : null);
      } else if (same(c, p.b)) setNote("Not quite. First go straight up or down, until you're level with the other point.");
      else setNote("Not quite.");
    } else if (same(c, p.b)) {
      answered();
      setNote(null);
    } else setNote("Not quite. Click or tap the other point.");
  }

  function pick(choice: string) {
    if (step.kind !== "question" || revealed) return;
    if (choice !== qs[step.i].right) {
      setWrongPicks((w) => [...w, choice]);
      return;
    }
    setWrongPicks([]);
    answered();
  }

  // what's drawn: the line, then the rise and run arrows as they're made
  const showStart = earned("start");
  const showRise = earned("rise") || (rise === 0 && showStart);
  const showRun = earned("run") || (run === 0 && earned("rise"));
  const points: PlacedPoint[] = [
    { ...p.a, status: "placed" },
    { ...p.b, status: "placed" },
  ];
  const extra = ({ sx, sy, font }: { sx: (x: number) => number; sy: (y: number) => number; font: number }) => {
    const lo = p.axis.min - 1;
    const hi = p.axis.max + 1;
    // the line, long enough to cross the grid, cut off at its edge
    const line =
      run === 0
        ? { x1: sx(p.a.x), y1: sy(lo), x2: sx(p.a.x), y2: sy(hi) }
        : { x1: sx(lo), y1: sy(p.a.y + (rise / run) * (lo - p.a.x)), x2: sx(hi), y2: sy(p.a.y + (rise / run) * (hi - p.a.x)) };
    const arrowHead = (x: number, y: number, dx: number, dy: number, color: string) => {
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const s = 7;
      return <polygon points={`${x},${y} ${x - ux * s * 1.5 - uy * s * 0.8},${y - uy * s * 1.5 + ux * s * 0.8} ${x - ux * s * 1.5 + uy * s * 0.8},${y - uy * s * 1.5 - ux * s * 0.8}`} fill={color} />;
    };
    const ax = sx(p.a.x);
    const ay = sy(p.a.y);
    const cx = sx(corner.x);
    const cy = sy(corner.y);
    const bx = sx(p.b.x);
    const by = sy(p.b.y);
    const labelAt = (x: number, y: number, text: string, color: string, anchor: "start" | "end" | "middle") => (
      <text x={x} y={y} textAnchor={anchor} fontFamily="var(--font-body)" fontWeight={700} fontSize={font} fill={color} stroke="#fff" strokeWidth={4} paintOrder="stroke">
        {text}
      </text>
    );
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={clip}>
            <rect x={sx(p.axis.min - 1)} y={sy(p.axis.max + 1)} width={sx(p.axis.max + 1) - sx(p.axis.min - 1)} height={sy(p.axis.min - 1) - sy(p.axis.max + 1)} />
          </clipPath>
        </defs>
        <line {...line} stroke="var(--ink-soft)" strokeWidth={2} clipPath={`url(#${clip})`} />
        {/* the start, once it's tapped */}
        {showStart && <circle cx={ax} cy={ay} r={12} fill="none" stroke={RISE} strokeWidth={2.5} />}
        {showRise && rise !== 0 && (
          <g>
            <line x1={ax} y1={ay} x2={cx} y2={cy + (rise > 0 ? 8 : -8)} stroke={RISE} strokeWidth={3} />
            {arrowHead(cx, cy, 0, cy - ay, RISE)}
            {labelAt(ax - 8, (ay + cy) / 2 + font * 0.35, `rise${earned("question", 0) ? ` = ${rise}` : ""}`, RISE, "end")}
          </g>
        )}
        {showRun && run !== 0 && (
          <g>
            <line x1={cx} y1={cy} x2={bx - 8} y2={by} stroke={RUN} strokeWidth={3} />
            {arrowHead(bx, by, bx - cx, 0, RUN)}
            {labelAt((cx + bx) / 2, cy + (rise > 0 ? -10 : font + 8), `run${earned("question", 1) ? ` = ${run}` : ""}`, RUN, "middle")}
          </g>
        )}
      </g>
    );
  };

  const prompt =
    step.kind === "start" ? (run === 0 ? PROMPTS.startVertical : PROMPTS.start) : step.kind === "rise" ? PROMPTS.rise : step.kind === "run" ? PROMPTS.run : null;
  const pill = { borderRadius: 999, padding: "9px 16px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap" as const, cursor: "pointer" };
  const showPrevious = stepIndex > 0;
  const showStartOver = stepIndex > 0 || revealed;

  return (
    <div>
      <style>{`
        .sl-wrap { container-type: inline-size; }
        .sl-card {
          display: grid; grid-template-columns: minmax(0, 72fr) minmax(0, 28fr);
          grid-template-areas: "graph prob" "graph act"; grid-template-rows: auto 1fr;
          border: 1px solid var(--line); border-radius: 16px; background: var(--card);
        }
        .sl-graph { grid-area: graph; padding: 20px 16px 16px 12px; min-width: 0; }
        .sl-prob { grid-area: prob; border-left: 1px solid var(--line); padding: 24px 22px 8px; }
        .sl-act { grid-area: act; border-left: 1px solid var(--line); padding: 8px 22px 24px; }
        @container (max-width: 819px) {
          .sl-card { grid-template-columns: minmax(0, 1fr); grid-template-areas: "prob" "graph" "act"; grid-template-rows: auto; }
          .sl-prob { border-left: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; }
          .sl-act { border-left: 0; border-top: 1px solid var(--line); padding: 14px 16px; }
          .sl-graph { padding: 12px 6px 10px 2px; }
        }
      `}</style>
      {confirmRestart && (
        <div
          onClick={() => setConfirmRestart(false)}
          style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(20, 24, 40, 0.35)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={{ background: "var(--card)", border: "1px solid var(--line)", borderTop: "3px solid var(--coral)", borderRadius: 14, padding: "22px 24px", maxWidth: 380, width: "100%" }}
          >
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--ink)", marginBottom: 6 }}>Are you sure?</div>
            <div style={{ fontSize: 15, color: "var(--ink-soft)", lineHeight: 1.5, marginBottom: 18 }}>Your progress will be lost.</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button autoFocus onClick={() => setConfirmRestart(false)} style={{ ...pill, background: "var(--paper)", color: "var(--ink)", border: "1.5px solid var(--line)" }}>
                Keep going
              </button>
              <button onClick={startOver} style={{ ...pill, background: "var(--coral)", color: "#fff", border: "none" }}>
                Start over
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="sl-wrap">
        <div className="sl-card">
          <div className="sl-graph">
            <PointGraph
              xAxis={p.axis}
              yAxis={p.axis}
              points={points}
              onChange={() => {}}
              maxPoints={2}
              disabled={step.kind === "question" || revealed}
              onTap={tap}
              extra={extra}
            />
          </div>

          <div className="sl-prob">
            <div style={{ fontSize: 15, lineHeight: 1.6 }}>Find the slope of the line.</div>
            {prompt && <div style={{ fontSize: 15, lineHeight: 1.6, fontWeight: 700, marginTop: 10 }}>{prompt}</div>}
          </div>

          <div className="sl-act">
            {note && (
              <div style={{ color: note.startsWith("Not quite") || note.startsWith("Start") ? "var(--coral)" : "var(--ink)", fontWeight: 700, marginBottom: 10 }}>{note}</div>
            )}
            {step.kind === "rise" && !revealed && note?.startsWith("Not quite") && (
              <div style={{ marginBottom: 12 }}>
                {!hint ? (
                  <button onClick={() => setHint(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--gold)", background: "#fdf6e3", fontWeight: 700 }}>
                    Hint
                  </button>
                ) : (
                  <div style={goldBox}>
                    <Mixed text={riseHint(p)} />
                  </div>
                )}
              </div>
            )}

            {step.kind === "question" && (
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>{qs[step.i].prompt}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
                  {qs[step.i].choices.map((c) => {
                    const wrong = !revealed && wrongPicks.includes(c);
                    const right = revealed && c === qs[step.i].right;
                    return (
                      <button
                        key={c}
                        onClick={() => pick(c)}
                        disabled={wrong || revealed}
                        style={{
                          ...btn,
                          textAlign: "left",
                          fontSize: 16,
                          border: `1.5px solid ${right ? "var(--green)" : wrong ? "var(--coral)" : "var(--line)"}`,
                          background: right ? "rgba(76,155,108,0.1)" : wrong ? "#fdecea" : "var(--card)",
                          color: "var(--ink)",
                          opacity: revealed && !right ? 0.5 : 1,
                          cursor: wrong || revealed ? "default" : "pointer",
                        }}
                      >
                        <Mixed text={c} />
                      </button>
                    );
                  })}
                </div>
                {!revealed && wrongPicks.length > 0 && <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 8 }}>Not quite. Try again.</div>}
              </div>
            )}

            {done && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>
                  All right! The slope is <Mixed text={qs[2].right} />.
                </div>
                {!showWhy ? (
                  <button onClick={() => setShowWhy(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700 }}>
                    Why?
                  </button>
                ) : (
                  <div style={{ ...goldBox, border: "1px solid var(--line)", background: "var(--paper)" }}>
                    {whyLines(p).map((line, i) => (
                      <div key={i} style={{ marginBottom: i < 3 ? 8 : 0 }}>
                        <Mixed text={line} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* the same buttons as the other skills */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
              <button
                onClick={() => goTo(stepIndex - 1)}
                tabIndex={showPrevious ? 0 : -1}
                aria-hidden={!showPrevious}
                style={{ ...pill, visibility: showPrevious ? "visible" : "hidden", background: "var(--paper)", color: "var(--ink)", border: "1.5px solid var(--line)" }}
              >
                ← Previous step
              </button>
              <button
                onClick={() => setConfirmRestart(true)}
                tabIndex={showStartOver ? 0 : -1}
                aria-hidden={!showStartOver}
                style={{ ...pill, visibility: showStartOver ? "visible" : "hidden", background: "var(--coral)", color: "#fff", border: "1.5px solid var(--coral)" }}
              >
                ↺ Start over
              </button>
              {revealed && !isLast && (
                <button onClick={() => goTo(stepIndex + 1)} style={{ ...pill, background: "var(--green)", color: "#fff", border: "1.5px solid var(--green)" }}>
                  Next step →
                </button>
              )}
              {done && onNew && (
                <button onClick={onNew} style={{ ...pill, background: "var(--blue)", color: "#fff", border: "1.5px solid var(--blue)" }}>
                  New problem →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
