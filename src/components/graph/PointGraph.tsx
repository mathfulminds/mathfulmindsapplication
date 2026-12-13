"use client";

// A coordinate grid students plot points on.
//
// - Mouse: a light grey preview point follows the mouse, snapped to the
//   nearest grid corner; a click places a point there.
// - Finger: the grey preview follows the finger while it's down, and the
//   point is placed where the finger lifts.
// - Dragging a placed point moves it; tapping one (without moving) picks it
//   up, so it can be placed somewhere else.
// Points only ever sit on grid corners. Every line is faint except the axes.

import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import "katex/dist/katex.min.css";
import { type Axis, formatNumber, gridValues, labelStepFor } from "@/lib/graph/scale";

// Numbers in the same font as the math everywhere else (KaTeX), letters in
// its italic math font.
const NUM_FONT = "KaTeX_Main, Times New Roman, serif";
const VAR_FONT = "KaTeX_Math, Times New Roman, serif";

export type PointStatus = "placed" | "right" | "wrong";
export type PlacedPoint = { x: number; y: number; status: PointStatus };

type Props = {
  xAxis: Axis;
  yAxis: Axis;
  points: PlacedPoint[];
  onChange: (points: PlacedPoint[]) => void;
  maxPoints: number;
  disabled?: boolean;
};

const COLOR: Record<PointStatus, string> = { placed: "var(--ink)", right: "var(--green)", wrong: "var(--coral)" };
const PREVIEW = "rgba(82, 96, 122, 0.35)";
const same = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

export default function PointGraph({ xAxis, yAxis, points, onChange, maxPoints, disabled }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ pointerId: number; from: number | null; at: { x: number; y: number }; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // --- layout (one SVG unit = one screen pixel)
  const narrow = width < 480;
  const ML = (narrow ? 34 : 44) + (yAxis.title ? 26 : 0);
  const MR = 34;
  const MT = 26;
  const MB = (narrow ? 28 : 34) + (xAxis.title ? 28 : 0);
  // The graph fits in the window. A plain coordinate plane (the same step
  // both ways) keeps its squares square; a story graph fills the width.
  const [viewH, setViewH] = useState(800);
  useLayoutEffect(() => {
    const f = () => setViewH(window.innerHeight);
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  // One extra row of boxes past the numbered part of the grid (on the
  // outside: past the last number, and below/left of 0 only when the axis
  // has negatives). Points can't go there.
  const ex = {
    x0: xAxis.min < 0 ? xAxis.min - xAxis.step : xAxis.min,
    x1: xAxis.max + xAxis.step,
    y0: yAxis.min < 0 ? yAxis.min - yAxis.step : yAxis.min,
    y1: yAxis.max + yAxis.step,
  };
  const nx = Math.round((ex.x1 - ex.x0) / xAxis.step);
  const ny = Math.round((ex.y1 - ex.y0) / yAxis.step);
  const maxPw = Math.max(0, width - ML - MR);
  const maxPh = Math.max(220, Math.min(560, viewH - 200));
  const square = xAxis.step === yAxis.step;
  const cellSq = Math.min(maxPw / Math.max(1, nx), maxPh / Math.max(1, ny));
  const pw = square ? cellSq * nx : maxPw;
  const ph = Math.round(square ? cellSq * ny : Math.min(Math.max(maxPw * 0.85, 220), maxPh));
  const H = MT + ph + MB;
  const W = ML + pw + MR;
  const sx = (x: number) => ML + ((x - ex.x0) / (ex.x1 - ex.x0)) * pw;
  const sy = (y: number) => MT + ph - ((y - ex.y0) / (ex.y1 - ex.y0)) * ph;
  const xs = gridValues(xAxis); // where points can go
  const ys = gridValues(yAxis);
  const gridXs = gridValues({ ...xAxis, min: ex.x0, max: ex.x1 }); // every line drawn
  const gridYs = gridValues({ ...yAxis, min: ex.y0, max: ex.y1 });
  // labels only as close together as they can be read
  let xLabelStep = labelStepFor(xAxis.min, xAxis.max, xAxis.step, Math.max(2, Math.floor(pw / (narrow ? 30 : 38)) + 1));
  let yLabelStep = labelStepFor(yAxis.min, yAxis.max, yAxis.step, Math.max(2, Math.floor(ph / 24) + 1));
  if (square) xLabelStep = yLabelStep = Math.max(xLabelStep, yLabelStep); // both axes count the same way
  const labeled = (v: number, s: number) => Math.abs(v / s - Math.round(v / s)) < 1e-9;
  const ox = sx(Math.min(Math.max(0, xAxis.min), xAxis.max)); // where the y-axis is drawn
  const oy = sy(Math.min(Math.max(0, yAxis.min), yAxis.max)); // where the x-axis is drawn

  // --- pointer -> nearest grid corner
  function corner(e: ReactPointerEvent<SVGSVGElement>, clampToGrid: boolean) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const gx = ex.x0 + ((px - ML) / pw) * (ex.x1 - ex.x0);
    const gy = ex.y0 + ((MT + ph - py) / ph) * (ex.y1 - ex.y0);
    let i = Math.round((gx - xAxis.min) / xAxis.step);
    let j = Math.round((gy - yAxis.min) / yAxis.step);
    const inside = i >= 0 && i < xs.length && j >= 0 && j < ys.length;
    if (!inside && !clampToGrid) return null;
    i = Math.min(Math.max(i, 0), xs.length - 1);
    j = Math.min(Math.max(j, 0), ys.length - 1);
    return { x: xs[i], y: ys[j], px, py };
  }
  function pointNear(px: number, py: number, touch: boolean) {
    const R = touch ? 24 : 14;
    let best = -1;
    let bestD = R;
    points.forEach((p, i) => {
      const d = Math.hypot(sx(p.x) - px, sy(p.y) - py);
      if (d <= bestD) { best = i; bestD = d; }
    });
    return best;
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (disabled || e.button > 0) return;
    const c = corner(e, false);
    if (!c) return;
    const near = pointNear(c.px, c.py, e.pointerType !== "mouse");
    if (near < 0 && points.length >= maxPoints) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* keep going without capture */ }
    e.preventDefault();
    setHover(null);
    setDrag({ pointerId: e.pointerId, from: near < 0 ? null : near, at: near < 0 ? { x: c.x, y: c.y } : points[near], moved: false });
  }
  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (disabled) return;
    if (drag && drag.pointerId === e.pointerId) {
      const c = corner(e, true)!;
      if (!same(c, drag.at)) setDrag({ ...drag, at: { x: c.x, y: c.y }, moved: true });
      return;
    }
    if (e.pointerType !== "mouse") return;
    const c = corner(e, false);
    setHover(c && !same(c, hover ?? { x: NaN, y: NaN }) ? { x: c.x, y: c.y } : c ? hover : null);
  }
  function onPointerUp(e: ReactPointerEvent<SVGSVGElement>) {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const { from, at, moved } = drag;
    setDrag(null);
    if (from !== null && !moved) {
      // a tap on a placed point picks it up
      onChange(points.filter((_, i) => i !== from));
      return;
    }
    if (points.some((p, i) => i !== from && same(p, at))) return; // a point is already there
    const placed: PlacedPoint = { x: at.x, y: at.y, status: "placed" };
    onChange(from === null ? [...points, placed] : points.map((p, i) => (i === from ? placed : p)));
    if (e.pointerType === "mouse") setHover({ x: at.x, y: at.y });
  }

  const full = points.length >= maxPoints;
  const hoverOnPoint = hover && points.some((p) => same(p, hover));
  const preview = drag ? drag.at : hover && !full && !hoverOnPoint ? hover : null;
  const arrow = (x: number, y: number, dir: "r" | "l" | "u" | "d") => {
    const s = 7;
    const pts = { r: [[x, y], [x - s * 1.6, y - s], [x - s * 1.6, y + s]], l: [[x, y], [x + s * 1.6, y - s], [x + s * 1.6, y + s]], u: [[x, y], [x - s, y + s * 1.6], [x + s, y + s * 1.6]], d: [[x, y], [x - s, y - s * 1.6], [x + s, y - s * 1.6]] }[dir];
    return <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="var(--ink)" />;
  };
  const font = narrow ? 13 : 15;

  return (
    <div ref={wrapRef} style={{ width: "100%", userSelect: "none", WebkitUserSelect: "none" }}>
      {width > 0 && (
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          role="application"
          aria-label="Coordinate grid. Click or tap a grid corner to plot a point."
          style={{ display: "block", margin: "0 auto", touchAction: "none", cursor: disabled ? "default" : hoverOnPoint ? "grab" : drag ? "grabbing" : "crosshair" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
          onPointerLeave={(e) => { if (e.pointerType === "mouse" && !drag) setHover(null); }}
        >
          {/* faint grid */}
          {gridXs.map((x) => <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={MT} y2={MT + ph} stroke="#e3e6eb" strokeWidth={1} />)}
          {gridYs.map((y) => <line key={`gy${y}`} y1={sy(y)} y2={sy(y)} x1={ML} x2={ML + pw} stroke="#e3e6eb" strokeWidth={1} />)}

          {/* axes, with arrows on the ends that keep going */}
          <line x1={xAxis.min < 0 ? ML - 10 : ox} x2={ML + pw + 12} y1={oy} y2={oy} stroke="var(--ink)" strokeWidth={2} />
          <line y1={yAxis.min < 0 ? MT + ph + 10 : oy} y2={MT - 12} x1={ox} x2={ox} stroke="var(--ink)" strokeWidth={2} />
          {/* x and y at the arrow ends (a story graph has its own titles) */}
          {!xAxis.title && (
            <text x={ML + pw + 16} y={oy - 12} fontFamily={VAR_FONT} fontStyle="italic" fontSize={font + 5} fill="var(--ink)">x</text>
          )}
          {!yAxis.title && (
            <text x={ox + 12} y={MT - 2} fontFamily={VAR_FONT} fontStyle="italic" fontSize={font + 5} fill="var(--ink)">y</text>
          )}
          {arrow(ML + pw + 14, oy, "r")}
          {arrow(ox, MT - 14, "u")}
          {xAxis.min < 0 && arrow(ML - 12, oy, "l")}
          {yAxis.min < 0 && arrow(ox, MT + ph + 12, "d")}

          {/* numbers */}
          <g fontFamily={NUM_FONT} fontSize={font + 1} fill="var(--ink)" stroke="#fff" strokeWidth={4} paintOrder="stroke">
            {xs.filter((x) => labeled(x, xLabelStep) && x !== 0).map((x) => (
              <text key={`lx${x}`} x={sx(x)} y={oy + font + 6} textAnchor="middle">{formatNumber(x)}</text>
            ))}
            {ys.filter((y) => labeled(y, yLabelStep) && y !== 0).map((y) => (
              <text key={`ly${y}`} x={ox - 8} y={sy(y) + font * 0.35} textAnchor="end">{formatNumber(y)}</text>
            ))}
            <text x={ox - 8} y={oy + font + 6} textAnchor="end">0</text>
          </g>

          {/* axis titles */}
          {xAxis.title && (
            <text x={ML + pw / 2} y={MT + ph + MB - 8} textAnchor="middle" fontFamily="var(--font-body)" fontSize={font + 1} fill="var(--ink-soft)">{xAxis.title}</text>
          )}
          {yAxis.title && (
            <text transform={`translate(${16}, ${MT + ph / 2}) rotate(-90)`} textAnchor="middle" fontFamily="var(--font-body)" fontSize={font + 1} fill="var(--ink-soft)">{yAxis.title}</text>
          )}

          {/* the points */}
          {points.map((p, i) =>
            drag?.from === i ? null : (
              <g key={`p${i}`}>
                <circle cx={sx(p.x)} cy={sy(p.y)} r={7} fill={COLOR[p.status]} stroke="#fff" strokeWidth={2} />
                {p.status === "right" && (
                  <text
                    x={sx(p.x) + (sx(p.x) > ML + pw - 80 ? -10 : 10)}
                    y={sy(p.y) - 10}
                    textAnchor={sx(p.x) > ML + pw - 80 ? "end" : "start"}
                    fontFamily={NUM_FONT}
                    fontSize={font}
                    fontWeight={700}
                    fill="var(--green)"
                    stroke="#fff"
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    ({formatNumber(p.x)}, {formatNumber(p.y)})
                  </text>
                )}
              </g>
            )
          )}

          {/* the grey preview */}
          {preview && <circle cx={sx(preview.x)} cy={sy(preview.y)} r={drag ? 9 : 7} fill={PREVIEW} pointerEvents="none" />}
        </svg>
      )}
    </div>
  );
}
