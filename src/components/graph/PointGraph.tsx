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

import { useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import "katex/dist/katex.min.css";
import { type Axis, gridValues, labelStepFor, numText } from "@/lib/graph/scale";

// Numbers in the same font as the math everywhere else (KaTeX), letters in
// its italic math font.
const NUM_FONT = "KaTeX_Main, Times New Roman, serif";

// How wide a bit of bold label text is, measured in the real font.
let measurer: CanvasRenderingContext2D | null = null;
function textWidthAt(t: string, size: number, weight: number): number {
  if (typeof document !== "undefined" && !measurer) measurer = document.createElement("canvas").getContext("2d");
  if (!measurer) return t.length * size * 0.56;
  measurer.font = `${weight} ${size}px ${NUM_FONT}`;
  return measurer.measureText(t).width;
}
const textWidth = (t: string, size: number) => textWidthAt(t, size, 700);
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
  formatNum?: (v: number) => string; // how a point's numbers are written (1.5, 1 1/2, 3/2)
  // Tap mode (slope): a tap (or click) on a corner is reported here instead
  // of placing a point; the points shown can't be moved.
  onTap?: (corner: { x: number; y: number }) => void;
  // Drawn on the grid under the points (a line, arrows), given where a grid
  // value is on the screen.
  extra?: (at: { sx: (x: number) => number; sy: (y: number) => number; font: number }) => ReactNode;
};

const COLOR: Record<PointStatus, string> = { placed: "var(--ink)", right: "var(--green)", wrong: "var(--coral)" };
const PREVIEW = "rgba(82, 96, 122, 0.35)";
const same = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

export default function PointGraph({ xAxis, yAxis, points, onChange, maxPoints, disabled, formatNum, onTap, extra }: Props) {
  const formatNumber = (v: number) => (formatNum ? formatNum(v) : numText(v));
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{
    pointerId: number;
    from: number | null;
    at: { x: number; y: number };
    moved: boolean;
    touch: boolean; // a finger, not a mouse
    fx: number; // where the finger is, in SVG units
    fy: number;
  } | null>(null);
  const plotId = "gp" + useId().replace(/[^a-zA-Z0-9]/g, "");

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
  // A plain coordinate plane numbers every whole number. When they can't all
  // fit side by side (on a phone), they get smaller, and then only every
  // other one is numbered.
  const plainX = !xAxis.title;
  const plainY = !yAxis.title;
  const font = narrow ? 13 : 15;
  const xEvery1 = plainX ? Math.max(1, xAxis.step) : 0;
  const yGap1 = plainY ? (Math.max(1, yAxis.step) / (ex.y1 - ex.y0)) * ph : 0;
  const tooTight = (every: number) => {
    const gap = (every / (ex.x1 - ex.x0)) * pw;
    const w = Math.max(textWidthAt(formatNumber(xAxis.min), 11, 400), textWidthAt(formatNumber(xAxis.max), 11, 400));
    return w + 3 > gap;
  };
  const xEvery = xEvery1 && (tooTight(xEvery1) || (yGap1 && yGap1 < 13)) ? 2 * xEvery1 : xEvery1;
  const xGap = xEvery ? (xEvery / (ex.x1 - ex.x0)) * pw : 0; // room for each number
  const widest = xEvery ? Math.max(textWidthAt(formatNumber(xAxis.min), font + 1, 400), textWidthAt(formatNumber(xAxis.max), font + 1, 400)) : 0;
  // One size for the numbers on both axes, as big as fits.
  const f0 = font + 1;
  const yRoom = plainY ? ((xEvery || Math.max(1, yAxis.step)) / (ex.y1 - ex.y0)) * ph - 2 : f0;
  const xFont = Math.max(11, Math.min(f0, xEvery ? Math.floor((f0 * (xGap - 3)) / widest) : f0, Math.floor(yRoom)));
  const MB = (narrow ? 28 : 34) + (xAxis.title ? 28 : 0);
  const H = MT + ph + MB;
  const W = ML + pw + MR;
  const sx = (x: number) => ML + ((x - ex.x0) / (ex.x1 - ex.x0)) * pw;
  const sy = (y: number) => MT + ph - ((y - ex.y0) / (ex.y1 - ex.y0)) * ph;
  const xs = gridValues(xAxis); // where points can go
  const ys = gridValues(yAxis);
  const gridXs = gridValues({ ...xAxis, min: ex.x0, max: ex.x1 }); // every line drawn
  const gridYs = gridValues({ ...yAxis, min: ex.y0, max: ex.y1 });
  // labels only as close together as they can be read
  let xLabelStep = xEvery || labelStepFor(xAxis.min, xAxis.max, xAxis.step, Math.max(2, Math.floor(pw / (narrow ? 30 : 38)) + 1));
  let yLabelStep = plainY ? xEvery || Math.max(1, yAxis.step) : labelStepFor(yAxis.min, yAxis.max, yAxis.step, Math.max(2, Math.floor(ph / 24) + 1));
  if (square && !(plainX && plainY)) xLabelStep = yLabelStep = Math.max(xLabelStep, yLabelStep); // both axes count the same way
  const labeled = (v: number, s: number) => Math.abs(v / s - Math.round(v / s)) < 1e-9;
  const ox = sx(Math.min(Math.max(0, xAxis.min), xAxis.max)); // where the y-axis is drawn
  const oy = sy(Math.min(Math.max(0, yAxis.min), yAxis.max)); // where the x-axis is drawn
  // The 0 at the corner, only with clear room between it and the -1s
  const zeroW = textWidthAt("0", xFont, 400);
  const zeroFits =
    xAxis.min >= 0 || sx(-xLabelStep) + textWidthAt(formatNumber(-xLabelStep), xFont, 400) / 2 + xFont * 0.6 < ox - 6 - zeroW;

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
  // A press grabs a point only when it snaps to that point's own corner, so
  // on a small grid the corner right next to a point can still get a new one.
  function pointAt(x: number, y: number) {
    return points.findIndex((p) => same(p, { x, y }));
  }

  function onPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (disabled || e.button > 0) return;
    const c = corner(e, false);
    if (!c) return;
    const near = onTap ? -1 : pointAt(c.x, c.y);
    if (!onTap && near < 0 && points.length >= maxPoints) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* keep going without capture */ }
    e.preventDefault();
    setHover(null);
    setDrag({ pointerId: e.pointerId, from: near < 0 ? null : near, at: near < 0 ? { x: c.x, y: c.y } : points[near], moved: false, touch: e.pointerType !== "mouse", fx: c.px, fy: c.py });
  }
  function onPointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (disabled) return;
    if (drag && drag.pointerId === e.pointerId) {
      const c = corner(e, true)!;
      if (!same(c, drag.at)) setDrag({ ...drag, at: { x: c.x, y: c.y }, moved: true, fx: c.px, fy: c.py });
      else if (drag.touch) setDrag({ ...drag, fx: c.px, fy: c.py });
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
    if (onTap) {
      onTap({ x: at.x, y: at.y });
      return;
    }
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

  const full = !onTap && points.length >= maxPoints;
  // the magnifier: a circle above the finger (below it near the top),
  // showing the boxes around the corner three or more times bigger
  const LOUPE_R = 46;
  const boxPx = Math.min(pw / Math.max(1, nx), ph / Math.max(1, ny));
  const loupe =
    drag && drag.touch && boxPx < 22
      ? (() => {
          const zoom = Math.max(2, 26 / boxPx); // boxes about 26 across in the magnifier
          const above = drag.fy - 60 - 2 * LOUPE_R > 0;
          const cx = Math.min(Math.max(drag.fx, LOUPE_R + 2), W - LOUPE_R - 2);
          const cy = above ? drag.fy - 60 - LOUPE_R : drag.fy + 60 + LOUPE_R;
          return { cx, cy, zoom, px: sx(drag.at.x), py: sy(drag.at.y) };
        })()
      : null;
  // a spot on the graph, in the magnifier
  const LX = (x: number) => (loupe ? loupe.cx + loupe.zoom * (x - loupe.px) : 0);
  const LY = (y: number) => (loupe ? loupe.cy + loupe.zoom * (y - loupe.py) : 0);
  const hoverOnPoint = !onTap && hover && points.some((p) => same(p, hover));
  const preview = drag ? drag.at : hover && !full && !hoverOnPoint ? hover : null;
  const arrow = (x: number, y: number, dir: "r" | "l" | "u" | "d") => {
    const s = 7;
    const pts = { r: [[x, y], [x - s * 1.6, y - s], [x - s * 1.6, y + s]], l: [[x, y], [x + s * 1.6, y - s], [x + s * 1.6, y + s]], u: [[x, y], [x - s, y + s * 1.6], [x + s, y + s * 1.6]], d: [[x, y], [x - s, y - s * 1.6], [x + s, y - s * 1.6]] }[dir];
    return <polygon points={pts.map((p) => p.join(",")).join(" ")} fill="var(--ink)" />;
  };
  // Dots are 7 across the middle, smaller when the boxes are small (on a
  // phone) so two points side by side never touch.
  const box = Math.min(pw / Math.max(1, nx), ph / Math.max(1, ny));
  const DOT = Math.max(4.5, Math.min(7, box * 0.34));

  // Where each green "(x, y)" label goes: the first spot around its point
  // (above right, above left, below right, ...) that covers no point, no
  // other label, and stays on the grid. If every spot is crowded, the one
  // that covers the least.
  type Box = { l: number; t: number; r: number; b: number };
  const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const visible = points.filter((_, i) => drag?.from !== i);
  const D = DOT + 2;
  const dots: (Box & { of: PlacedPoint | null })[] = visible.map((p) => ({ of: p, l: sx(p.x) - D, t: sy(p.y) - D, r: sx(p.x) + D, b: sy(p.y) + D }));
  if (drag) dots.push({ of: null, l: sx(drag.at.x) - D - 1, t: sy(drag.at.y) - D - 1, r: sx(drag.at.x) + D + 1, b: sy(drag.at.y) + D + 1 });
  // the axis numbers and the axes themselves are in the way too
  const numbers: Box[] = [
    ...xs.filter((x) => labeled(x, xLabelStep) && x !== 0).map((x) => {
      const w = textWidthAt(formatNumber(x), xFont, 400) + 4;
      return { l: sx(x) - w / 2, t: oy + 4, r: sx(x) + w / 2, b: oy + xFont + 8 };
    }),
    ...ys.filter((y) => labeled(y, yLabelStep) && y !== 0).map((y) => {
      const w = textWidthAt(formatNumber(y), xFont, 400) + 4;
      return { l: ox - 6 - w, t: sy(y) - xFont * 0.6, r: ox - 4, b: sy(y) + xFont * 0.6 };
    }),
    { l: ox - 6 - textWidthAt("0", xFont, 400) - 4, t: oy + 4, r: ox - 4, b: oy + xFont + 8 },
  ];
  const axes: Box[] = [
    { l: ML - 10, t: oy - 1.5, r: ML + pw + 12, b: oy + 1.5 },
    { l: ox - 1.5, t: MT - 12, r: ox + 1.5, b: MT + ph + 10 },
  ];
  const area: Box = { l: ML, t: MT - 4, r: ML + pw + MR - 4, b: MT + ph + 4 };
  // Every spot each label could take, nearest first.
  const G = 3; // breathing room around each label
  // A label is pieces of text and stacked fractions: (−7½, 2).
  type Piece = { kind: "t"; s: string; x: number; w: number } | { kind: "f"; n: string; d: string; x: number; w: number };
  const fs = font * 0.9; // fraction digits
  const layout = (p: PlacedPoint) => {
    const parts: Piece[] = [];
    let x = 0;
    const text = (t: string) => {
      const w = textWidth(t, font);
      parts.push({ kind: "t", s: t, x, w });
      x += w;
    };
    const number = (v: number) => {
      const m = /^([−-]?)(?:(\d+) )?(\d+)\/(\d+)$/.exec(formatNumber(v));
      if (!m) return text(formatNumber(v));
      if (m[1] || m[2]) text(m[1] + (m[2] ?? ""));
      if (m[2]) x += 1;
      const w = Math.max(textWidth(m[3], fs), textWidth(m[4], fs)) + 4;
      parts.push({ kind: "f", n: m[3], d: m[4], x, w });
      x += w;
    };
    text("(");
    number(p.x);
    text(", ");
    number(p.y);
    text(")");
    const tall = parts.some((q) => q.kind === "f");
    return { parts, w: x + 6, h: tall ? fs * 2.2 + 4 : font * 1.3 };
  };
  const looks = new Map<PlacedPoint, ReturnType<typeof layout>>();
  const choices = new Map<PlacedPoint, Box[]>();
  for (const p of visible) {
    if (p.status !== "right") continue;
    const look = layout(p);
    looks.set(p, look);
    const { w, h } = look;
    const cx = sx(p.x);
    const cy = sy(p.y);
    const spots: Box[] = [];
    for (const d of [0, 10, 20]) {
      spots.push(
        { l: cx + 8 + d, t: cy - 6 - h - d, r: cx + 8 + w + d, b: cy - 6 - d }, // above right
        { l: cx - 8 - w - d, t: cy - 6 - h - d, r: cx - 8 - d, b: cy - 6 - d }, // above left
        { l: cx + 8 + d, t: cy + 6 + d, r: cx + 8 + w + d, b: cy + 6 + h + d }, // below right
        { l: cx - 8 - w - d, t: cy + 6 + d, r: cx - 8 - d, b: cy + 6 + h + d }, // below left
        { l: cx + 11 + d, t: cy - h / 2, r: cx + 11 + w + d, b: cy + h / 2 }, // right
        { l: cx - 11 - w - d, t: cy - h / 2, r: cx - 11 - d, b: cy + h / 2 }, // left
        { l: cx - w / 2, t: cy - 10 - h - d, r: cx + w / 2, b: cy - 10 - d }, // above
        { l: cx - w / 2, t: cy + 10 + d, r: cx + w / 2, b: cy + 10 + h + d }, // below
      );
    }
    choices.set(p, spots);
  }
  // how far a point is from the middle of a label
  const away = (b: Box, x: number, y: number) => Math.hypot((b.l + b.r) / 2 - x, (b.t + b.b) / 2 - y);
  const centers = visible.map((q) => ({ q, x: sx(q.x), y: sy(q.y) }));
  if (drag) centers.push({ q: null as unknown as PlacedPoint, x: sx(drag.at.x), y: sy(drag.at.y) });
  const pad = (b: Box): Box => ({ l: b.l - G, t: b.t - G, r: b.r + G, b: b.b + G });
  const cost = (p: PlacedPoint, b: Box, others: Box[], k: number) => {
    const q = pad(b);
    return (
      dots.reduce((n, d) => n + overlap(d.of === p ? b : q, d), 0) * 4 + // its own dot: no breathing room needed
      others.reduce((n, o) => n + overlap(q, o), 0) * 4 +
      numbers.reduce((n, o) => n + overlap(q, o), 0) * 8 +
      axes.reduce((n, o) => n + overlap(b, o), 0) * 2 +
      ((b.r - b.l) * (b.b - b.t) - overlap(b, area)) * 4 +
      // a label has to read as belonging to its own point: no other point
      // may be as close to it
      centers.reduce((n, c) => (c.q !== p && away(b, c.x, c.y) < away(b, sx(p.x), sy(p.y)) + 6 ? n + 2000 : n), 0) +
      Math.floor(k / 8) * 60 + k * 0.5 // the nearer, usual spots first
    );
  };
  // Place them one by one, then let each label move again now that it
  // knows where the others are, until nothing changes.
  const labels = new Map<PlacedPoint, Box>();
  const pick = (p: PlacedPoint): Box => {
    const others = [...labels.entries()].filter(([o]) => o !== p).map(([, b]) => b);
    let best = choices.get(p)![0];
    let bestCost = Infinity;
    choices.get(p)!.forEach((b, k) => {
      const c = cost(p, b, others, k);
      if (c < bestCost - 1e-6) { best = b; bestCost = c; }
    });
    return best;
  };
  for (const p of choices.keys()) labels.set(p, pick(p));
  for (let round = 0; round < 6; round++) {
    let changed = false;
    for (const p of choices.keys()) {
      const b = pick(p);
      if (b !== labels.get(p)) { labels.set(p, b); changed = true; }
    }
    if (!changed) break;
  }
  // A label that had to go farther out, or that still sits as near another
  // point, gets a thin line to its own point so it's clear whose it is.
  const leader = new Map<PlacedPoint, { x: number; y: number }>();
  for (const [p, b] of labels) {
    const k = choices.get(p)!.indexOf(b);
    const others = [...labels.entries()].filter(([o]) => o !== p).map(([, o]) => o);
    const unclear = centers.some((c) => c.q !== p && away(b, c.x, c.y) < away(b, sx(p.x), sy(p.y)) + 6);
    if (k >= 8 || unclear || cost(p, b, others, 0) > 2000) {
      const px = sx(p.x);
      const py = sy(p.y);
      leader.set(p, { x: Math.min(Math.max(px, b.l), b.r), y: Math.min(Math.max(py, b.t), b.b) });
    }
  }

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
            <text x={ML + pw + 16} y={oy - 12} fontFamily={VAR_FONT} fontStyle="italic" fontSize={font + 5} fill="var(--ink)">{xAxis.letter ?? "x"}</text>
          )}
          {!yAxis.title && (
            <text x={ox + 12} y={MT - 2} fontFamily={VAR_FONT} fontStyle="italic" fontSize={font + 5} fill="var(--ink)">{yAxis.letter ?? "y"}</text>
          )}
          {arrow(ML + pw + 14, oy, "r")}
          {arrow(ox, MT - 14, "u")}
          {xAxis.min < 0 && arrow(ML - 12, oy, "l")}
          {yAxis.min < 0 && arrow(ox, MT + ph + 12, "d")}

          {/* numbers */}
          <g fontFamily={NUM_FONT} fontSize={font + 1} fill="var(--ink)" stroke="#fff" strokeWidth={4} paintOrder="stroke">
            {xs.filter((x) => labeled(x, xLabelStep) && x !== 0).map((x) => (
              <text key={`lx${x}`} x={sx(x)} y={oy + xFont + 2} fontSize={xFont} textAnchor="middle">{formatNumber(x)}</text>
            ))}
            {ys.filter((y) => labeled(y, yLabelStep) && y !== 0).map((y) => (
              <text key={`ly${y}`} x={ox - 6} y={sy(y) + xFont * 0.35} fontSize={xFont} textAnchor="end">{formatNumber(y)}</text>
            ))}
            {zeroFits && <text x={ox - 6} y={oy + xFont + 2} fontSize={xFont} textAnchor="end">0</text>}
          </g>

          {/* axis titles */}
          {xAxis.title && (
            <text x={ML + pw / 2} y={MT + ph + MB - 8} textAnchor="middle" fontFamily="var(--font-body)" fontSize={font + 1} fill="var(--ink-soft)">{xAxis.title}</text>
          )}
          {yAxis.title && (
            <text transform={`translate(${16}, ${MT + ph / 2}) rotate(-90)`} textAnchor="middle" fontFamily="var(--font-body)" fontSize={font + 1} fill="var(--ink-soft)">{yAxis.title}</text>
          )}

          {extra?.({ sx, sy, font })}

          {/* the points */}
          {points.map((p, i) =>
            drag?.from === i ? null : (
              <g key={`p${i}`}>
                {leader.has(p) && (
                  <line
                    x1={sx(p.x)}
                    y1={sy(p.y)}
                    x2={leader.get(p)!.x}
                    y2={leader.get(p)!.y}
                    stroke="var(--green)"
                    strokeWidth={1.2}
                    pointerEvents="none"
                  />
                )}
                <circle cx={sx(p.x)} cy={sy(p.y)} r={DOT} fill={COLOR[p.status]} stroke="#fff" strokeWidth={2} />
                {labels.has(p) && (() => {
                  const b = labels.get(p)!;
                  const look = looks.get(p)!;
                  const mid = (b.t + b.b) / 2;
                  return (
                    <g fontFamily={NUM_FONT} fontWeight={700} fill="var(--green)" pointerEvents="none">
                      <rect x={b.l} y={b.t} width={b.r - b.l} height={b.b - b.t} rx={4} fill="#fff" fillOpacity={0.92} />
                      {look.parts.map((q, k) =>
                        q.kind === "t" ? (
                          <text key={k} x={b.l + 3 + q.x} y={mid + font * 0.35} fontSize={font} style={{ whiteSpace: "pre" }}>{q.s}</text>
                        ) : (
                          <g key={k}>
                            <line x1={b.l + 3 + q.x + 1} x2={b.l + 3 + q.x + q.w - 1} y1={mid} y2={mid} stroke="var(--green)" strokeWidth={1.4} />
                            <text x={b.l + 3 + q.x + q.w / 2} y={mid - 3} fontSize={fs} textAnchor="middle">{q.n}</text>
                            <text x={b.l + 3 + q.x + q.w / 2} y={mid + 3 + fs * 0.75} fontSize={fs} textAnchor="middle">{q.d}</text>
                          </g>
                        )
                      )}
                    </g>
                  );
                })()}
              </g>
            )
          )}


          {/* the grey preview */}
          {preview && <circle cx={sx(preview.x)} cy={sy(preview.y)} r={drag ? DOT + 2 : DOT} fill={PREVIEW} pointerEvents="none" />}

          {/* A finger covers small boxes, so while it's down a magnifier
              above it shows the corner the point will go on. */}
          {loupe && (
            <g pointerEvents="none">
              <defs>
                <clipPath id={`${plotId}-clip`}>
                  <circle cx={loupe.cx} cy={loupe.cy} r={LOUPE_R} />
                </clipPath>
              </defs>
              <circle cx={loupe.cx} cy={loupe.cy} r={LOUPE_R + 2} fill="#fff" stroke="var(--ink)" strokeWidth={2} />
              <g clipPath={`url(#${plotId}-clip)`}>
                {gridXs.map((x) => (
                  <line key={`mx${x}`} x1={LX(sx(x))} x2={LX(sx(x))} y1={LY(MT)} y2={LY(MT + ph)} stroke="#c3c9d2" strokeWidth={1} />
                ))}
                {gridYs.map((y) => (
                  <line key={`my${y}`} y1={LY(sy(y))} y2={LY(sy(y))} x1={LX(ML)} x2={LX(ML + pw)} stroke="#c3c9d2" strokeWidth={1} />
                ))}
                <line x1={LX(ML)} x2={LX(ML + pw)} y1={LY(oy)} y2={LY(oy)} stroke="var(--ink)" strokeWidth={2.5} />
                <line x1={LX(ox)} x2={LX(ox)} y1={LY(MT)} y2={LY(MT + ph)} stroke="var(--ink)" strokeWidth={2.5} />
                {points.map((q, i) =>
                  drag?.from === i ? null : (
                    <circle
                      key={i}
                      cx={LX(sx(q.x))}
                      cy={LY(sy(q.y))}
                      r={DOT}
                      fill={COLOR[q.status]}
                      stroke="#fff"
                      strokeWidth={2}
                    />
                  )
                )}
              </g>
              <circle cx={loupe.cx} cy={loupe.cy} r={DOT + 1} fill="rgba(82, 96, 122, 0.6)" stroke="#fff" strokeWidth={1.5} />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
