"use client";

// One "graph the line" problem (docs/graphing-lines-design.md): get y alone
// if it isn't, name m and b, then tap b, the rise and the run, and the line
// is drawn. One step at a time, with Previous step, Start over and Next
// step like the other skills. Give it a new key for each problem.

import { type ReactNode, useId, useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";
import PointGraph from "@/components/graph/PointGraph";
import {
  type LineProblem,
  type Pt,
  type Step,
  GRID,
  M_BLUE,
  equationTex,
  lineSteps,
  slopeInterceptTex,
  solveWork,
  tapCheck,
  tapHint,
  whyLines,
} from "@/lib/lines/graphLine";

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
// Math in the work, drawn by one renderer so every fraction bar sits at
// the same height. \htmlClass marks a number to cross out (see .ln-x).
function WorkMath({ math }: { math: string }) {
  const html = useMemo(
    () => katex.renderToString(math.replace(/\\frac/g, "\\dfrac"), { throwOnError: false, strict: false, trust: (c) => c.command === "\\htmlClass" }),
    [math]
  );
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

// Two red lines crossing over something that canceled, as in the other skills.
function XMark({ on, children }: { on: boolean; children: ReactNode }) {
  const bar = (deg: number) => (
    <span style={{ position: "absolute", left: -4, right: -4, top: "50%", height: 2.5, background: "var(--coral)", transform: `translateY(-50%) rotate(${deg}deg)` }} />
  );
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      {children}
      {on && (
        <span style={{ position: "absolute", inset: 0, pointerEvents: "none" }} aria-hidden="true">
          {bar(-20)}
          {bar(20)}
        </span>
      )}
    </span>
  );
}

const pill = { borderRadius: 999, padding: "9px 16px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap" as const, cursor: "pointer" };

export default function LineGraphActivity({ problem: prob, onNew }: { problem: LineProblem; onNew?: () => void }) {
  const clip = "line" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const steps = useMemo(
    () => lineSteps(prob).map((st) => (st.kind === "choice" ? { ...st, choices: [st.right, ...st.wrong].sort(() => Math.random() - 0.5) } : st)),
    [prob]
  ) as (Step & { choices?: string[] })[];

  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed] = useState(false); // this step is answered
  const [furthest, setFurthest] = useState(0);
  const [taps, setTaps] = useState<Record<number, Pt>>({}); // where each tap step was answered
  const [note, setNote] = useState<string | null>(null);
  const [wrongTap, setWrongTap] = useState<Pt | null>(null); // shown in red until the next right tap
  const [hint, setHint] = useState(false);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [showWhy, setShowWhy] = useState(false);
  const [stepWhy, setStepWhy] = useState(false); // a question's Why?, open
  const [confirmRestart, setConfirmRestart] = useState(false);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const done = isLast && revealed;
  const earnedAt = (k: number) => k >= 0 && (k < stepIndex || (k === stepIndex && revealed));
  const tapAt = (target: string) => {
    const k = steps.findIndex((st) => st.kind === "tap" && st.target === target);
    return earnedAt(k) ? taps[k] : undefined;
  };

  function goTo(k: number) {
    setStepIndex(k);
    setRevealed(k < furthest);
    setStepWhy(false);
    setNote(null);
    setHint(false);
    setWrongPicks([]);
    setWrongTap(null);
  }
  function answered() {
    setWrongTap(null);
    setRevealed(true);
    setHint(false);
    setNote(null);
    setFurthest((f) => Math.max(f, stepIndex + 1));
  }
  function startOver() {
    setStepIndex(0);
    setRevealed(false);
    setFurthest(0);
    setTaps({});
    setWrongTap(null);
    setNote(null);
    setHint(false);
    setWrongPicks([]);
    setShowWhy(false);
    setConfirmRestart(false);
  }

  function tap(c: Pt) {
    if (revealed || step.kind !== "tap") return;
    const r = tapCheck(prob, step.target, c);
    if (r.ok) {
      setTaps((t) => ({ ...t, [stepIndex]: c }));
      answered();
    } else {
      setNote(r.note);
      setWrongTap(c);
    }
  }
  function pick(choice: string) {
    if (step.kind !== "choice" || revealed) return;
    if (choice !== step.right) {
      setWrongPicks((w) => [...w, choice]);
      return;
    }
    setWrongPicks([]);
    answered();
  }

  // ---------- the work that gets y alone ----------
  const work = prob.kind === "slope" && prob.start ? solveWork({ ...prob, start: prob.start }) : null;
  // how far the work has come: the last solving question answered
  const stage = Math.max(0, ...steps.map((st, k) => (st.kind === "choice" && st.workStage && earnedAt(k) ? st.workStage : 0)));

  // ---------- the graph ----------
  const extra = ({ sx, sy, font }: { sx: (x: number) => number; sy: (y: number) => number; font: number }) => {
    const lo = GRID.min - 1;
    const hi = GRID.max + 1;
    const arrowHead = (x: number, y: number, dx: number, dy: number, color: string) => {
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const s = 7;
      return <polygon points={`${x},${y} ${x - ux * s * 1.5 - uy * s * 0.8},${y - uy * s * 1.5 + ux * s * 0.8} ${x - ux * s * 1.5 + uy * s * 0.8},${y - uy * s * 1.5 - ux * s * 0.8}`} fill={color} />;
    };
    const labelAt = (x: number, y: number, text: string, color: string, anchor: "start" | "end" | "middle") => (
      <text x={x} y={y} textAnchor={anchor} fontFamily="var(--font-body)" fontWeight={700} fontSize={font} fill={color} stroke="#fff" strokeWidth={4} paintOrder="stroke">
        {text}
      </text>
    );
    const dot = (q: Pt, color: string) => <circle cx={sx(q.x)} cy={sy(q.y)} r={6} fill={color} stroke="#fff" strokeWidth={2} />;
    const out: ReactNode[] = [];
    let line: { x1: number; y1: number; x2: number; y2: number } | null = null;

    if (prob.kind === "slope") {
      const { p, q, b } = prob;
      const B = tapAt("b");
      const R = tapAt("rise");
      const N = tapAt("run");
      if (done) line = { x1: sx(lo), y1: sy(b + (p / q) * lo), x2: sx(hi), y2: sy(b + (p / q) * hi) };
      if (R) {
        out.push(<line key="rise" x1={sx(0)} y1={sy(b)} x2={sx(0)} y2={sy(b + p) + (p > 0 ? 8 : -8)} stroke={M_BLUE} strokeWidth={3} />);
        out.push(<g key="riseHead">{arrowHead(sx(0), sy(b + p), 0, sy(b + p) - sy(b), M_BLUE)}</g>);
        out.push(<g key="riseLabel">{labelAt(sx(0) - 8, (sy(b) + sy(b + p)) / 2 + font * 0.35, `rise = ${p}`, M_BLUE, "end")}</g>);
      }
      if (N) {
        out.push(<line key="run" x1={sx(0)} y1={sy(b + p)} x2={sx(q) - 8} y2={sy(b + p)} stroke={M_BLUE} strokeWidth={3} />);
        out.push(<g key="runHead">{arrowHead(sx(q), sy(b + p), 1, 0, M_BLUE)}</g>);
        out.push(<g key="runLabel">{labelAt((sx(0) + sx(q)) / 2, sy(b + p) + (p > 0 ? -10 : font + 8), `run = ${q}`, M_BLUE, "middle")}</g>);
        out.push(<g key="runDot">{dot(N, "var(--ink)")}</g>);
      }
      if (B) out.push(<g key="b">{dot(B, "var(--ink)")}</g>);
    } else if (prob.kind === "flat") {
      const B = tapAt("b");
      const O = tapAt("flatOther");
      if (done) line = { x1: sx(lo), y1: sy(prob.k), x2: sx(hi), y2: sy(prob.k) };
      if (O) out.push(<g key="o">{dot(O, "var(--ink)")}</g>);
      if (B) out.push(<g key="b">{dot(B, "var(--ink)")}</g>);
    } else {
      const X = tapAt("cross");
      const O = tapAt("verticalOther");
      if (done) line = { x1: sx(prob.k), y1: sy(lo), x2: sx(prob.k), y2: sy(hi) };
      if (O) out.push(<g key="o">{dot(O, "var(--ink)")}</g>);
      if (X) out.push(<g key="x">{dot(X, "var(--ink)")}</g>);
    }
    return (
      <g pointerEvents="none">
        <defs>
          <clipPath id={clip}>
            <rect x={sx(lo)} y={sy(hi)} width={sx(hi) - sx(lo)} height={sy(lo) - sy(hi)} />
          </clipPath>
        </defs>
        {line && <line {...line} stroke="var(--ink-soft)" strokeWidth={2.5} clipPath={`url(#${clip})`} />}
        {out}
        {wrongTap && dot(wrongTap, "var(--coral)")}
      </g>
    );
  };

  const showPrevious = stepIndex > 0;
  const showStartOver = stepIndex > 0 || revealed;

  return (
    <div>
      <style>{`
        .ln-wrap { container-type: inline-size; }
        /* fraction bars as thick as in the other skills' work (0.06em of
           their bigger text comes to about 1.5px) */
        .ln-wrap .ln-work .katex .frac-line { border-bottom-width: 1.5px !important; border-bottom-style: solid !important; }
        /* a number crossed out inside a fraction: the same two red lines as XMark */
        .ln-wrap .ln-x { position: relative; display: inline-block; }
        .ln-wrap .ln-x::before, .ln-wrap .ln-x::after {
          content: ""; position: absolute; left: -4px; right: -4px; top: 50%; height: 2.5px; background: var(--coral);
        }
        .ln-wrap .ln-x::before { transform: translateY(-50%) rotate(-20deg); }
        .ln-wrap .ln-x::after { transform: translateY(-50%) rotate(20deg); }
        /* the top of a fraction before it's divided: bar and bottom not shown yet */
        .ln-wrap .ln-numonly .katex .frac-line { border-bottom-color: transparent !important; }
        .ln-card.ln-has-work {
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 28%);
          grid-template-areas: "graph work prob" "graph work act";
        }
        .ln-work { grid-area: work; border-left: 1px solid var(--line); padding: 24px 18px; }
        .ln-card {
          display: grid; grid-template-columns: minmax(0, 72fr) minmax(0, 28fr);
          grid-template-areas: "graph prob" "graph act"; grid-template-rows: auto 1fr;
          border: 1px solid var(--line); border-radius: 16px; background: var(--card);
        }
        .ln-graph { grid-area: graph; padding: 20px 16px 16px 12px; min-width: 0; }
        .ln-prob { grid-area: prob; border-left: 1px solid var(--line); padding: 24px 22px 8px; }
        .ln-act { grid-area: act; border-left: 1px solid var(--line); padding: 8px 22px 24px; }
        @container (max-width: 819px) {
          .ln-card, .ln-card.ln-has-work { grid-template-columns: minmax(0, 1fr); grid-template-areas: "prob" "graph" "work" "act"; grid-template-rows: auto; }
          .ln-work { border-left: 0; border-top: 1px solid var(--line); padding: 14px 16px; }
          .ln-prob { border-left: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; }
          .ln-act { border-left: 0; border-top: 1px solid var(--line); padding: 14px 16px; }
          .ln-graph { padding: 12px 6px 10px 2px; }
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
      <div className="ln-wrap">
        <div className={work ? "ln-card ln-has-work" : "ln-card"}>
          <div className="ln-graph">
            <PointGraph xAxis={GRID} yAxis={GRID} points={[]} onChange={() => {}} maxPoints={0} disabled={step.kind !== "tap" || revealed} onTap={tap} extra={extra} />
          </div>

          {work && (
            // Every line keeps its room from the start, so nothing moves as
            // the work fills in.
            <div className="ln-work">
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-soft)", marginBottom: 12 }}>
                Get y alone
              </div>
              {/* x term | y term | = | right side: each piece under the one it goes with */}
              <div style={{ display: "grid", gridTemplateColumns: "auto auto auto auto", justifyContent: "start", columnGap: 0, rowGap: 10, alignItems: "center", fontSize: 18, whiteSpace: "nowrap" }}>
                {work.flatMap((r, i) =>
                  r.cells.map((c, j) => (
                    // (a cell replaced later shares its spot with the one that
                    // replaces it, so the spot is the size of the bigger one)
                    <div
                      key={`${i}-${j}`}
                      style={{
                        gridRow: i + 1,
                        gridColumn: c.col,
                        visibility: c.stage <= stage && (c.until === undefined || stage < c.until) ? "visible" : "hidden",
                        textAlign: c.col === 4 ? "left" : c.col === 3 ? "center" : "right",
                        padding: c.col === 3 ? "0 8px" : c.col === 2 ? "0 0 0 4px" : 0,
                        color: "var(--ink)",
                      }}
                    >
                      {c.divided ? (
                        // y's coefficient over itself, each one crossed out once they cancel
                        <WorkMath
                          math={((x: string) => `\\frac{\\htmlClass{${x}}{${c.divided.coef}}${c.divided.v}}{\\htmlClass{${x}}{${c.divided.den}}}`)(
                            c.crossed && c.crossed <= stage ? "ln-x" : "ln-nox"
                          )}
                        />
                      ) : (
                        <span className={c.numOnly ? "ln-numonly" : undefined}>
                          <XMark on={!!c.crossed && c.crossed <= stage}>
                            <WorkMath math={c.tex} />
                          </XMark>
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="ln-prob">
            <div style={{ fontSize: 15, lineHeight: 1.6 }}>Graph the line.</div>
            <div style={{ margin: "10px 0 4px", fontSize: 20 }}>
              <InlineMath math={equationTex(prob).replace(/\\frac/g, "\\dfrac")} />
            </div>
            {step.kind === "tap" && !done && <div style={{ fontSize: 15, lineHeight: 1.6, fontWeight: 700, marginTop: 10 }}>{step.prompt}</div>}
          </div>

          <div className="ln-act">
            {note && <div style={{ color: "var(--coral)", fontWeight: 700, marginBottom: 10 }}>{note}</div>}
            {step.kind === "tap" && !revealed && note && (
              <div style={{ marginBottom: 12 }}>
                {!hint ? (
                  <button onClick={() => setHint(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--gold)", background: "#fdf6e3", fontWeight: 700 }}>
                    Hint
                  </button>
                ) : (
                  <div style={goldBox}>
                    <Mixed text={tapHint(prob, step.target)} />
                  </div>
                )}
              </div>
            )}

            {step.kind === "choice" && (
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}><Mixed text={step.prompt} /></div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 10 }}>
                  {step.choices!.map((c) => {
                    const wrong = !revealed && wrongPicks.includes(c);
                    const right = revealed && c === step.right;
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
                {revealed &&
                  (!stepWhy ? (
                    <button onClick={() => setStepWhy(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700 }}>
                      Why?
                    </button>
                  ) : (
                    <div style={{ ...goldBox, border: "1px solid var(--line)", background: "var(--paper)", marginBottom: 8 }}>
                      <Mixed text={step.why} />
                    </div>
                  ))}
              </div>
            )}

            {done && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: "var(--green)", fontWeight: 700, marginBottom: 8 }}>
                  All right! That&apos;s the graph of <Mixed text={`$${prob.kind === "slope" ? slopeInterceptTex(prob.p, prob.q, prob.b) : equationTex(prob)}$`} />.
                </div>
                {!showWhy ? (
                  <button onClick={() => setShowWhy(true)} style={{ ...btn, padding: "7px 14px", border: "1px solid var(--line)", background: "var(--card)", fontWeight: 700 }}>
                    Why?
                  </button>
                ) : (
                  <div style={{ ...goldBox, border: "1px solid var(--line)", background: "var(--paper)" }}>
                    {whyLines(prob).map((line, i, all) => (
                      <div key={i} style={{ marginBottom: i < all.length - 1 ? 8 : 0 }}>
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
