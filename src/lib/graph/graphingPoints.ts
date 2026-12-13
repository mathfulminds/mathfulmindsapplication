// Graphing Points: the problems, hints and Why? text.
//
// A problem is given four ways (docs/graphing-points-design.md):
//   list   - "Plot these points: (3, -2), (0, 4), ..."
//   table  - an x column and a y column
//   story  - "Each potion gives 75 health points..." with a table to finish
//   domain - a domain and range: a mapping diagram, two sets matched in
//            order, or a relation to graph and then name its domain and range
//   io     - an input and output table typed on "Solve your own problem"
// The student plots every point; order doesn't matter.
//
// Text has math between $ signs (shown with KaTeX), the same as the other
// skills. Money is written in words ("dollars") so a $ is always math.

import { type Axis, type NumStyle, fitAxis, numTex } from "./scale";

export type Pt = { x: number; y: number };
export type ProblemKind = "list" | "table" | "story" | "domain" | "io";
export type DomainForm = "map" | "sets" | "relation";

export type GraphProblem = {
  kind: ProblemKind;
  prompt: string; // text with $math$
  points: Pt[]; // the answer
  xAxis: Axis;
  yAxis: Axis;
  // a story: how y is worked out from x, for hints and Why?
  story?: { xWord: (x: number) => string; yWord: string; rate: number; start: number; down?: boolean };
  // what the table shows (table and story kinds)
  table?: { xHead: string; yHead: string; showY: boolean };
  // inputs and outputs
  io?: boolean;
  // a domain and range problem, and how it's shown
  domain?: { form: DomainForm };
  // the two letters, when they aren't x and y ("t" and "d")
  vars?: { x: string; y: string };
  // how numbers that aren't whole are written (decimal if not given)
  style?: NumStyle;
  // typed problems: how each number was typed, when it differs ("1 1/2"
  // stays a mixed number and "3/2" a fraction in the same problem)
  forms?: Record<string, NumStyle>;
};

const formKey = (v: number) => String(+v.toFixed(6));
// how one number of a problem is written
export const styleAt = (p: GraphProblem, v: number): NumStyle | undefined => p.forms?.[formKey(v)] ?? p.style;
export const numOf = (p: GraphProblem, v: number) => numTex(v, styleAt(p, v));
export const pairOf = (p: GraphProblem, pt: Pt) => `(${numOf(p, pt.x)},\\ ${numOf(p, pt.y)})`;
export const formsFor = (values: number[], styles: (NumStyle | undefined)[]) => {
  const forms: Record<string, NumStyle> = {};
  values.forEach((v, i) => {
    const st = styles[i];
    if (st && !(formKey(v) in forms)) forms[formKey(v)] = st;
  });
  return forms;
};

const varsOf = (p: GraphProblem) => p.vars ?? { x: "x", y: "y" };

const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: readonly T[]): T => a[rnd(a.length)];
const tex = (v: number, style?: NumStyle) => numTex(v, style);
export const num = (v: number, style?: NumStyle) => tex(v, style);
export const pairTex = (p: Pt, style?: NumStyle) => `(${tex(p.x, style)},\\ ${tex(p.y, style)})`;

// Numbers that aren't whole are written as decimals, mixed numbers or
// improper fractions; a problem picks one way and keeps it.
const STYLES: NumStyle[] = ["decimal", "mixed", "improper"];
function styleFor(values: number[], styles: NumStyle[] = STYLES): NumStyle | undefined {
  return values.every(Number.isInteger) ? undefined : pick(styles);
}
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

// "1, 2, 3 and 4"
function andList(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// --- plain coordinate points -------------------------------------------------

// 3 to 5 different points, in more than one quadrant, sometimes one on an
// axis. Mostly whole numbers; sometimes halves or quarters.
function coordinatePoints(differentInputs = false): Pt[] {
  const r = Math.random();
  const unit = r < 0.7 ? 1 : r < 0.88 ? 0.5 : 0.25;
  const reach = unit === 1 ? 9 : unit === 0.5 ? 9 : 9; // in steps of unit: 9, 4.5, 2.25
  const n = 3 + rnd(3);
  for (;;) {
    const pts: Pt[] = [];
    while (pts.length < n) {
      const v = () => (rnd(2 * reach + 1) - reach) * unit;
      const p = { x: v(), y: v() };
      if (pts.some((q) => same(p, q))) continue;
      // an input has only one output
      if (differentInputs && pts.some((q) => q.x === p.x)) continue;
      if (p.x === 0 && p.y === 0) continue;
      pts.push(p);
    }
    const quadrants = new Set(pts.filter((p) => p.x !== 0 && p.y !== 0).map((p) => `${p.x > 0}${p.y > 0}`));
    if (quadrants.size < Math.min(3, n - 1)) continue;
    if (unit < 1 && !pts.some((p) => !Number.isInteger(p.x) || !Number.isInteger(p.y))) continue;
    // no two points touching (they're hard to tell apart)
    if (pts.some((p, i) => pts.some((q, j) => j > i && Math.abs(p.x - q.x) <= unit && Math.abs(p.y - q.y) <= unit))) continue;
    return pts;
  }
}

// A plain coordinate plane is always the same size, ten steps each way:
// -10 to 10 by 1s, -5 to 5 by halves, -2.5 to 2.5 by quarters. The boxes
// are square and every whole number has a line.
function plainAxes(pts: Pt[]): { xAxis: Axis; yAxis: Axis } {
  const all = [...pts.map((p) => p.x), ...pts.map((p) => p.y)];
  const step = all.every(Number.isInteger) ? 1 : all.every((v) => Number.isInteger(v * 2)) ? 0.5 : 0.25;
  const a: Axis = { min: -10 * step, max: 10 * step, step, labelStep: step === 1 ? 2 : 1 };
  return { xAxis: a, yAxis: { ...a } };
}

const coords = (pts: Pt[]) => pts.flatMap((p) => [p.x, p.y]);

function listProblem(): GraphProblem {
  const points = coordinatePoints();
  const ax = plainAxes(points);
  return { kind: "list", prompt: "Plot these points:", points, ...ax, style: styleFor(coords(points)) };
}

// Letters a table can use besides x and y (the first one goes across).
const LETTER_PAIRS: [string, string][] = [["a", "b"], ["m", "n"], ["p", "q"], ["r", "s"], ["t", "d"], ["u", "v"], ["c", "d"], ["h", "k"]];

function tableProblem(): GraphProblem {
  const points = coordinatePoints();
  const ax = plainAxes(points);
  // usually x and y, sometimes other letters
  const [vx, vy] = Math.random() < 0.6 ? ["x", "y"] : pick(LETTER_PAIRS);
  return withLetters(
    { kind: "table", prompt: "Plot the points from the table:", points, ...ax, table: { xHead: vx, yHead: vy, showY: true }, style: styleFor(coords(points)) },
    vx,
    vy
  );
}

// A problem whose two letters are vx and vy: the axes, hints and Why? use them.
export function withLetters(p: GraphProblem, vx: string, vy: string): GraphProblem {
  if (vx === "x" && vy === "y") return p;
  return { ...p, vars: { x: vx, y: vy }, xAxis: { ...p.xAxis, letter: vx }, yAxis: { ...p.yAxis, letter: vy } };
}

function ioProblem(): GraphProblem {
  const points = coordinatePoints(true);
  const ax = plainAxes(points);
  const lines = points.map((p) => `When the input is $${tex(p.x)}$, the output is $${tex(p.y)}$.`);
  return {
    kind: "io",
    prompt: `Plot each input and output as a point (input, output):\n${lines.join("\n")}`,
    points,
    ...ax,
    io: true,
  };
}

// --- domain and range ----------------------------------------------------------

// Each number once, smallest first: the domain or the range.
export const setOf = (vs: number[]) => [...new Set(vs.map((v) => +v.toFixed(6)))].sort((a, b) => a - b);
export const setTex = (vs: number[], style?: NumStyle) => `\\{${vs.map((v) => tex(v, style)).join(",\\ ")}\\}`;
export const domainOf = (p: GraphProblem) => setOf(p.points.map((q) => q.x));
export const rangeOf = (p: GraphProblem) => setOf(p.points.map((q) => q.y));

const DOMAIN_FORMS: DomainForm[] = ["map", "sets", "relation"];

export function domainProblem(form: DomainForm = pick(DOMAIN_FORMS)): GraphProblem {
  let points = coordinatePoints(form === "sets");
  // matched in order: no number repeats in either set
  while (form === "sets" && new Set(points.map((q) => q.y)).size < points.length) points = coordinatePoints(true);
  const ax = plainAxes(points);
  const style = styleFor(coords(points));
  const base = { kind: "domain" as const, points, ...ax, domain: { form }, style };
  if (form === "map") return { ...base, prompt: "Plot each point from the mapping diagram:" };
  if (form === "sets")
    return {
      ...base,
      prompt:
        "Plot the points. The first number in the domain goes with the first number in the range, the second with the second, and so on.\n" +
        `Domain: $${setTex(points.map((q) => q.x), style)}$\nRange: $${setTex(points.map((q) => q.y), style)}$`,
    };
  return { ...base, prompt: `Plot the relation, then write its domain and range:\n$\\{${points.map((q) => pairTex(q, style)).join(",\\ ")}\\}$` };
}

// --- stories -----------------------------------------------------------------

type Template = {
  xTitle: string; // across: "potions"
  yTitle: string; // up: "health points"
  rates: number[]; // how much y changes for each 1 of x
  starts: number[]; // y when x is 0 (0 = no starting amount)
  down?: boolean; // y goes down by the rate (a battery draining)
  text: (rate: string, start: string, xs: string) => string;
  xWord: (x: number) => string; // "3 potions"
  yWord: string; // "health points"
};

const plural = (one: string, many: string) => (x: number) => `$${tex(x)}$ ${x === 1 ? one : many}`;
const T = (t: Template) => t;

// Every story the app can tell. The numbers come from rates and starts, and
// a story is only used when its points fit a friendly grid.
export const TEMPLATES: Template[] = [
  // --- so much for each one --------------------------------------------------
  T({ xTitle: "potions", yTitle: "health points", rates: [25, 50, 75, 100], starts: [0],
    text: (r, _s, xs) => `Each potion gives ${r} health points. Plot the health points for ${xs} potions.`,
    xWord: plural("potion", "potions"), yWord: "health points" }),
  T({ xTitle: "tickets", yTitle: "cost (dollars)", rates: [5, 6, 8, 10, 15], starts: [0],
    text: (r, _s, xs) => `Movie tickets cost ${r} dollars each. Plot the cost of ${xs} tickets.`,
    xWord: plural("ticket", "tickets"), yWord: "dollars" }),
  T({ xTitle: "days", yTitle: "pages read", rates: [10, 15, 20, 25, 30], starts: [0],
    text: (r, _s, xs) => `A student reads ${r} pages each day. Plot the pages read after ${xs} days.`,
    xWord: plural("day", "days"), yWord: "pages" }),
  T({ xTitle: "hours", yTitle: "miles", rates: [40, 50, 60, 75], starts: [0],
    text: (r, _s, xs) => `A train travels ${r} miles each hour. Plot the miles traveled after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "miles" }),
  T({ xTitle: "batches", yTitle: "cups of sugar", rates: [0.5, 0.25, 1.5], starts: [0],
    text: (r, _s, xs) => `Each batch of cookies uses ${r} cups of sugar. Plot the cups of sugar for ${xs} batches.`,
    xWord: plural("batch", "batches"), yWord: "cups" }),
  T({ xTitle: "pizzas", yTitle: "slices", rates: [6, 8, 10], starts: [0],
    text: (r, _s, xs) => `Each pizza is cut into ${r} slices. Plot the number of slices for ${xs} pizzas.`,
    xWord: plural("pizza", "pizzas"), yWord: "slices" }),
  T({ xTitle: "tricycles", yTitle: "wheels", rates: [3], starts: [0],
    text: (r, _s, xs) => `Each tricycle has ${r} wheels. Plot the number of wheels for ${xs} tricycles.`,
    xWord: plural("tricycle", "tricycles"), yWord: "wheels" }),
  T({ xTitle: "spiders", yTitle: "legs", rates: [8], starts: [0],
    text: (r, _s, xs) => `Each spider has ${r} legs. Plot the number of legs for ${xs} spiders.`,
    xWord: plural("spider", "spiders"), yWord: "legs" }),
  T({ xTitle: "hours worked", yTitle: "pay (dollars)", rates: [10, 15, 20, 25], starts: [0],
    text: (r, _s, xs) => `A lifeguard earns ${r} dollars each hour. Plot the pay for ${xs} hours of work.`,
    xWord: plural("hour", "hours"), yWord: "dollars" }),
  T({ xTitle: "laps", yTitle: "meters", rates: [100, 200, 400], starts: [0],
    text: (r, _s, xs) => `One lap around the track is ${r} meters. Plot the meters run for ${xs} laps.`,
    xWord: plural("lap", "laps"), yWord: "meters" }),
  T({ xTitle: "minutes", yTitle: "pages printed", rates: [10, 20, 25, 30], starts: [0],
    text: (r, _s, xs) => `A printer prints ${r} pages each minute. Plot the pages printed after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "pages" }),
  T({ xTitle: "minutes", yTitle: "water (gallons)", rates: [2, 3, 4, 5], starts: [0],
    text: (r, _s, xs) => `A hose fills a tub with ${r} gallons of water each minute. Plot the gallons after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "gallons" }),
  T({ xTitle: "levels", yTitle: "coins", rates: [25, 50, 100], starts: [0],
    text: (r, _s, xs) => `A video game gives ${r} coins for each level. Plot the coins for ${xs} levels.`,
    xWord: plural("level", "levels"), yWord: "coins" }),
  T({ xTitle: "packs", yTitle: "stickers", rates: [4, 5, 6, 8, 10], starts: [0],
    text: (r, _s, xs) => `Each pack has ${r} stickers. Plot the number of stickers in ${xs} packs.`,
    xWord: plural("pack", "packs"), yWord: "stickers" }),
  T({ xTitle: "cartons", yTitle: "eggs", rates: [6], starts: [0],
    text: (r, _s, xs) => `Each carton holds ${r} eggs. Plot the number of eggs in ${xs} cartons.`,
    xWord: plural("carton", "cartons"), yWord: "eggs" }),
  T({ xTitle: "songs", yTitle: "minutes", rates: [2, 3, 4, 5], starts: [0],
    text: (r, _s, xs) => `Each song on a playlist is ${r} minutes long. Plot the minutes of music for ${xs} songs.`,
    xWord: plural("song", "songs"), yWord: "minutes" }),
  T({ xTitle: "buses", yTitle: "students", rates: [25, 30, 40, 50], starts: [0],
    text: (r, _s, xs) => `Each bus holds ${r} students. Plot the number of students on ${xs} buses.`,
    xWord: plural("bus", "buses"), yWord: "students" }),
  T({ xTitle: "gallons of gas", yTitle: "miles", rates: [20, 25, 30, 40], starts: [0],
    text: (r, _s, xs) => `A car goes ${r} miles on each gallon of gas. Plot the miles for ${xs} gallons.`,
    xWord: plural("gallon", "gallons"), yWord: "miles" }),
  T({ xTitle: "granola bars", yTitle: "calories", rates: [100, 150, 200, 250], starts: [0],
    text: (r, _s, xs) => `Each granola bar has ${r} calories. Plot the calories in ${xs} bars.`,
    xWord: plural("bar", "bars"), yWord: "calories" }),
  T({ xTitle: "minutes", yTitle: "jumping jacks", rates: [10, 15, 20, 25, 30], starts: [0],
    text: (r, _s, xs) => `A student does ${r} jumping jacks each minute. Plot the jumping jacks after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "jumping jacks" }),
  T({ xTitle: "hours", yTitle: "snow (inches)", rates: [0.5, 1, 2, 3], starts: [0],
    text: (r, _s, xs) => `Snow falls ${r} inches each hour. Plot the inches of snow after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "inches" }),
  T({ xTitle: "minutes", yTitle: "words typed", rates: [30, 40, 50, 60], starts: [0],
    text: (r, _s, xs) => `A student types ${r} words each minute. Plot the words typed after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "words" }),
  T({ xTitle: "bags", yTitle: "cans", rates: [20, 25, 50], starts: [0],
    text: (r, _s, xs) => `Each recycling bag holds ${r} cans. Plot the number of cans in ${xs} bags.`,
    xWord: plural("bag", "bags"), yWord: "cans" }),
  T({ xTitle: "minutes", yTitle: "heartbeats", rates: [60, 75, 80], starts: [0],
    text: (r, _s, xs) => `A heart beats ${r} times each minute. Plot the heartbeats after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "heartbeats" }),
  T({ xTitle: "trays", yTitle: "muffins", rates: [6], starts: [0],
    text: (r, _s, xs) => `Each tray holds ${r} muffins. Plot the number of muffins on ${xs} trays.`,
    xWord: plural("tray", "trays"), yWord: "muffins" }),
  T({ xTitle: "chores", yTitle: "money (dollars)", rates: [2, 3, 5, 10], starts: [0],
    text: (r, _s, xs) => `A student earns ${r} dollars for each chore. Plot the money earned for ${xs} chores.`,
    xWord: plural("chore", "chores"), yWord: "dollars" }),
  T({ xTitle: "baskets", yTitle: "points", rates: [2, 3], starts: [0],
    text: (r, _s, xs) => `Each basket is worth ${r} points. Plot the points scored for ${xs} baskets.`,
    xWord: plural("basket", "baskets"), yWord: "points" }),
  T({ xTitle: "seconds", yTitle: "height (feet)", rates: [5, 10, 20], starts: [0],
    text: (r, _s, xs) => `An elevator rises ${r} feet each second. Plot how high it has risen after ${xs} seconds.`,
    xWord: plural("second", "seconds"), yWord: "feet" }),
  T({ xTitle: "hours", yTitle: "miles", rates: [10, 15, 20], starts: [0],
    text: (r, _s, xs) => `A cyclist rides ${r} miles each hour. Plot the miles ridden after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "miles" }),
  T({ xTitle: "boxes", yTitle: "crayons", rates: [8], starts: [0],
    text: (r, _s, xs) => `Each box has ${r} crayons. Plot the number of crayons in ${xs} boxes.`,
    xWord: plural("box", "boxes"), yWord: "crayons" }),
  T({ xTitle: "hours", yTitle: "minutes", rates: [60], starts: [0],
    text: (r, _s, xs) => `Each hour has ${r} minutes. Plot the number of minutes in ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "minutes" }),
  T({ xTitle: "teams", yTitle: "players", rates: [5], starts: [0],
    text: (r, _s, xs) => `Each basketball team has ${r} players. Plot the number of players on ${xs} teams.`,
    xWord: plural("team", "teams"), yWord: "players" }),
  T({ xTitle: "hours", yTitle: "cars washed", rates: [4, 5, 6, 8], starts: [0],
    text: (r, _s, xs) => `A car wash cleans ${r} cars each hour. Plot the cars washed after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "cars" }),
  T({ xTitle: "bags", yTitle: "apples", rates: [5, 6, 8, 10], starts: [0],
    text: (r, _s, xs) => `Each bag holds ${r} apples. Plot the number of apples in ${xs} bags.`,
    xWord: plural("bag", "bags"), yWord: "apples" }),

  // --- a starting amount, then so much more each time ---------------------------
  T({ xTitle: "weeks", yTitle: "savings (dollars)", rates: [5, 10, 20, 25], starts: [10, 20, 50],
    text: (r, s, xs) => `A class has ${s} dollars saved and adds ${r} dollars each week. Plot the savings after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "dollars" }),
  T({ xTitle: "weeks", yTitle: "height (inches)", rates: [1, 2, 3], starts: [2, 4, 5],
    text: (r, s, xs) => `A plant is ${s} inches tall and grows ${r} inches each week. Plot its height after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "inches" }),
  T({ xTitle: "months", yTitle: "cost (dollars)", rates: [10, 15, 20, 25], starts: [20, 25, 50],
    text: (r, s, xs) => `A gym charges ${s} dollars to join and ${r} dollars each month. Plot the total cost after ${xs} months.`,
    xWord: plural("month", "months"), yWord: "dollars" }),
  T({ xTitle: "miles", yTitle: "fare (dollars)", rates: [2, 3, 4], starts: [3, 4, 5],
    text: (r, s, xs) => `A taxi charges ${s} dollars to start and ${r} dollars for each mile. Plot the fare for ${xs} miles.`,
    xWord: plural("mile", "miles"), yWord: "dollars" }),
  T({ xTitle: "games", yTitle: "cost (dollars)", rates: [5, 6], starts: [4, 5],
    text: (r, s, xs) => `Bowling shoes cost ${s} dollars and each game costs ${r} dollars. Plot the total cost for ${xs} games.`,
    xWord: plural("game", "games"), yWord: "dollars" }),
  T({ xTitle: "weeks", yTitle: "weight (pounds)", rates: [1, 2, 3], starts: [4, 5, 6],
    text: (r, s, xs) => `A puppy weighs ${s} pounds and gains ${r} pounds each week. Plot its weight after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "pounds" }),
  T({ xTitle: "weeks", yTitle: "stamps", rates: [5, 10], starts: [10, 20, 30],
    text: (r, s, xs) => `A collector has ${s} stamps and adds ${r} stamps each week. Plot the number of stamps after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "stamps" }),
  T({ xTitle: "minutes", yTitle: "water (gallons)", rates: [25, 50], starts: [50, 100],
    text: (r, s, xs) => `A pool has ${s} gallons of water and fills ${r} gallons each minute. Plot the gallons after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "gallons" }),
  T({ xTitle: "years", yTitle: "height (feet)", rates: [1, 2, 3], starts: [4, 6, 8],
    text: (r, s, xs) => `A tree is ${s} feet tall and grows ${r} feet each year. Plot its height after ${xs} years.`,
    xWord: plural("year", "years"), yWord: "feet" }),
  T({ xTitle: "games", yTitle: "cost (dollars)", rates: [1, 2], starts: [5, 10],
    text: (r, s, xs) => `An arcade card costs ${s} dollars and each game costs ${r} dollars more. Plot the total cost for ${xs} games.`,
    xWord: plural("game", "games"), yWord: "dollars" }),
  T({ xTitle: "days", yTitle: "followers", rates: [10, 20, 25], starts: [50, 100],
    text: (r, s, xs) => `A school club page has ${s} followers and gains ${r} followers each day. Plot the followers after ${xs} days.`,
    xWord: plural("day", "days"), yWord: "followers" }),

  // --- a starting amount that goes down -------------------------------------------
  T({ xTitle: "hours", yTitle: "battery (percent)", rates: [10, 20, 25], starts: [100], down: true,
    text: (r, s, xs) => `A phone battery is at ${s} percent and drops ${r} percent each hour. Plot the battery after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "percent" }),
  T({ xTitle: "hours", yTitle: "height (inches)", rates: [1, 2, 3], starts: [10, 12], down: true,
    text: (r, s, xs) => `A candle is ${s} inches tall and burns down ${r} inches each hour. Plot its height after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "inches" }),
  T({ xTitle: "smoothies", yTitle: "money left (dollars)", rates: [5, 10], starts: [40, 50, 60], down: true,
    text: (r, s, xs) => `A gift card has ${s} dollars, and each smoothie costs ${r} dollars. Plot the money left after ${xs} smoothies.`,
    xWord: plural("smoothie", "smoothies"), yWord: "dollars" }),
  T({ xTitle: "hours", yTitle: "water left (ounces)", rates: [2, 4, 5], starts: [16, 20, 24], down: true,
    text: (r, s, xs) => `A water bottle holds ${s} ounces, and a hiker drinks ${r} ounces each hour. Plot the water left after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "ounces" }),
  T({ xTitle: "days", yTitle: "pages left", rates: [20, 25, 50], starts: [150, 200, 250], down: true,
    text: (r, s, xs) => `A book has ${s} pages left, and a student reads ${r} pages each day. Plot the pages left after ${xs} days.`,
    xWord: plural("day", "days"), yWord: "pages" }),
  T({ xTitle: "hours", yTitle: "height (inches)", rates: [5, 10], starts: [50, 60], down: true,
    text: (r, s, xs) => `A snowman is ${s} inches tall and melts ${r} inches each hour. Plot its height after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "inches" }),
  T({ xTitle: "hours", yTitle: "gas left (gallons)", rates: [2, 3], starts: [12, 15], down: true,
    text: (r, s, xs) => `A car has ${s} gallons of gas and uses ${r} gallons each hour. Plot the gas left after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "gallons" }),
  T({ xTitle: "hours", yTitle: "height (feet)", rates: [250, 500], starts: [2000, 2500, 3000], down: true,
    text: (r, s, xs) => `A hiker is ${s} feet up a mountain and walks down ${r} feet each hour. Plot the hiker's height after ${xs} hours.`,
    xWord: plural("hour", "hours"), yWord: "feet" }),
  T({ xTitle: "weeks", yTitle: "money left (dollars)", rates: [5, 10, 20], starts: [60, 80, 100], down: true,
    text: (r, s, xs) => `A student has ${s} dollars and spends ${r} dollars each week. Plot the money left after ${xs} weeks.`,
    xWord: plural("week", "weeks"), yWord: "dollars" }),
  T({ xTitle: "days", yTitle: "cookies left", rates: [2, 3, 4], starts: [12, 20, 24], down: true,
    text: (r, s, xs) => `A jar has ${s} cookies, and a family eats ${r} cookies each day. Plot the cookies left after ${xs} days.`,
    xWord: plural("day", "days"), yWord: "cookies" }),
  T({ xTitle: "minutes", yTitle: "water (gallons)", rates: [5, 10], starts: [40, 50, 60], down: true,
    text: (r, s, xs) => `A tub has ${s} gallons of water and drains ${r} gallons each minute. Plot the water left after ${xs} minutes.`,
    xWord: plural("minute", "minutes"), yWord: "gallons" }),
];

function storyProblem(): GraphProblem {
  for (;;) {
    const p = storyFrom(pick(TEMPLATES));
    if (p) return p;
  }
}

// A problem from one story, or null if its numbers didn't fit a grid after
// many tries.
export function storyFrom(t: Template): GraphProblem | null {
  for (let tries = 0; tries < 200; tries++) {
    const rate = pick(t.rates);
    const start = pick(t.starts);
    const n = 3 + rnd(3);
    const first = start > 0 ? 0 : 1;
    const xs = Array.from({ length: n }, (_, i) => first + i);
    const points = xs.map((x) => ({ x, y: +(start + (t.down ? -1 : 1) * rate * x).toFixed(6) }));
    if (points.some((p) => p.y < 0)) continue; // nothing left to take away
    const xAxis = fitAxis(xs, { firstQuadrant: true, title: t.xTitle });
    const yAxis = fitAxis(points.map((p) => p.y), { firstQuadrant: true, title: t.yTitle });
    if (!xAxis || !yAxis) continue;
    if ((yAxis.max - yAxis.min) / yAxis.step > 16) continue; // keep it readable
    const style = styleFor([rate, start, ...points.map((q) => q.y)], ["decimal", "mixed"]);
    const m = (v: number) => `$${tex(v, style)}$`;
    return {
      style,
      kind: "story",
      prompt: t.text(m(rate), m(start), andList(xs.map((x) => m(x)))),
      points,
      xAxis,
      yAxis,
      story: { xWord: t.xWord, yWord: t.yWord, rate, start, down: !!t.down },
      table: { xHead: t.xTitle, yHead: t.yTitle, showY: false },
    };
  }
  return null;
}

// Every story, with sample numbers (for the review list).
export function storySamples(): string[] {
  return TEMPLATES.map((t) => t.text(`$${tex(t.rates[0])}$`, `$${tex(t.starts[t.starts.length - 1])}$`, andList((t.starts.some((v) => v > 0) ? [0, 1, 2, 3] : [1, 2, 3, 4]).map((x) => `$${x}$`))));
}

// --- one problem -------------------------------------------------------------

const MAKERS: Record<ProblemKind, () => GraphProblem> = { list: listProblem, table: tableProblem, story: storyProblem, domain: () => domainProblem(), io: ioProblem };
// the kinds the practice page makes (io is only for typed tables)
export const KINDS: ProblemKind[] = ["list", "table", "domain", "story"];

// A problem of one kind (the examples on "Solve your own problem").
export function makeGraphingProblem(kind: ProblemKind): GraphProblem {
  return MAKERS[kind]();
}

// A new problem, a different kind from the last one.
export function generateGraphingProblem(last?: ProblemKind): GraphProblem {
  const kinds = KINDS.filter((k) => k !== last);
  return MAKERS[pick(kinds)]();
}

// --- hints and Why? ----------------------------------------------------------

// "Each box is $0.5$" or, when the two axes count differently, "Each box
// up is $25$". Only for an axis that doesn't count by 1.
function boxSize(p: GraphProblem, axis: "x" | "y") {
  const step = axis === "x" ? p.xAxis.step : p.yAxis.step;
  const same = p.xAxis.step === p.yAxis.step;
  return `Each box${same ? "" : axis === "x" ? " across" : " up"} is $${tex(step, p.style)}$`;
}
const boxes = (n: number) => `$${tex(n)}$ ${n === 1 ? "box" : "boxes"}`;

// how a story's y is worked out: "$3$ potions: $3 \cdot 75 = 225$ health points"
function storyWork(p: GraphProblem, pt: Pt) {
  const s = p.story!;
  const t = (v: number) => numOf(p, v);
  const product = `${t(pt.x)} \\cdot ${t(s.rate)}`;
  const sum = s.start ? `${t(s.start)} ${s.down ? "-" : "+"} ${product}` : product;
  return `${s.xWord(pt.x)}: $${sum} = ${t(pt.y)}$ ${s.yWord}`;
}

// The hint for one row of a story's table: the work, without the answer.
// "$3$ hours: $100 - 3 \cdot 10 = ?$"
export function tableHint(p: GraphProblem, pt: Pt): string {
  const s = p.story!;
  const t = (v: number) => numOf(p, v);
  const product = `${t(pt.x)} \\cdot ${t(s.rate)}`;
  const sum = s.start ? `${t(s.start)} ${s.down ? "-" : "+"} ${product}` : product;
  return `${s.xWord(pt.x)}: $${sum} = ?$ ${s.yWord}`;
}

// The hint (Leo's three steps) for one point that isn't right yet, with its
// own numbers. A story first works out the point. On an axis that doesn't
// count by 1 the move is counted in boxes: "Each box is $0.5$, so move
// right $3$ boxes."
export function hintSteps(p: GraphProblem, pt: Pt): string[] {
  const t = (v: number) => numOf(p, v);
  const move = (axis: "x" | "y", letter: string, v: number, step: number, pos: string, neg: string, still: string) => {
    if (v === 0) return `$${letter}$ is $0$, so don't move ${still}.`;
    const sign = v > 0 ? "positive" : "negative";
    const dir = v > 0 ? pos : neg;
    if (step === 1) return `$${letter}$ is $${t(v)}$, which is ${sign}, so move ${dir} $${t(Math.abs(v))}$.`;
    return `$${letter}$ is $${t(v)}$, which is ${sign}. ${boxSize(p, axis)}, so move ${dir} ${boxes(Math.abs(v) / step)}.`;
  };
  const v = varsOf(p);
  const steps = [
    "Start at the origin, $(0,\\ 0)$.",
    move("x", v.x, pt.x, p.xAxis.step, "right", "left", "left or right"),
    move("y", v.y, pt.y, p.yAxis.step, "up", "down", "up or down"),
  ];
  const pair = `$${pairOf(p, pt)}$`;
  if (p.story) steps.unshift(`Find the point. ${cap(storyWork(p, pt))}, so the point is ${pair}.`);
  if (p.domain?.form === "map") steps.unshift(`Find the point. Follow the arrow from $${t(pt.x)}$ to $${t(pt.y)}$, so the point is ${pair}.`);
  if (p.domain?.form === "sets") {
    const k = p.points.findIndex((q) => same(q, pt)) + 1;
    steps.unshift(`Find the point. $${t(pt.x)}$ is number $${k}$ in the domain, and number $${k}$ in the range is $${t(pt.y)}$, so the point is ${pair}.`);
  }
  return steps;
}

const cap = (t: string) => (t.startsWith("$") ? t : t[0].toUpperCase() + t.slice(1));

// Why? for one point, in one short line (Leo's wording):
// "For (2, -6) x = 2 and y = -6 so you go right 2 and down 6."
// On a grid that doesn't count by 1, the moves are in boxes:
// "For (1.5, -2), x = 1.5 and y = -2. Each box is 0.5, so you go right 3
// boxes and down 4 boxes."
export function whyPoint(p: GraphProblem, pt: Pt): string {
  const v = varsOf(p);
  const t = (n: number) => numOf(p, n);
  const pair = `$${pairOf(p, pt)}$`;
  const ones = p.xAxis.step === 1 && p.yAxis.step === 1;
  let line: string;
  if (ones) {
    const go = (n: number, pos: string, neg: string) => (n === 0 ? null : `${n > 0 ? pos : neg} $${t(Math.abs(n))}$`);
    const moves = [go(pt.x, "right", "left"), go(pt.y, "up", "down")].filter(Boolean);
    const so = moves.length ? `you go ${moves.join(" and ")}` : "it's the origin";
    line = `For ${pair} $${v.x} = ${t(pt.x)}$ and $${v.y} = ${t(pt.y)}$ so ${so}.`;
  } else {
    const go = (n: number, step: number, pos: string, neg: string) => (n === 0 ? null : `${n > 0 ? pos : neg} ${boxes(Math.abs(n) / step)}`);
    const moves = [go(pt.x, p.xAxis.step, "right", "left"), go(pt.y, p.yAxis.step, "up", "down")].filter(Boolean);
    const size =
      p.xAxis.step === p.yAxis.step
        ? `Each box is $${t(p.xAxis.step)}$`
        : `Each box across is $${t(p.xAxis.step)}$ and each box up is $${t(p.yAxis.step)}$`;
    line = `For ${pair}, $${v.x} = ${t(pt.x)}$ and $${v.y} = ${t(pt.y)}$. ${size}, so you go ${moves.join(" and ")}.`;
  }
  return p.story ? `${cap(storyWork(p, pt))}. ${line}` : line;
}

// The note above a grid that doesn't count by 1: "Each box is $0.5$."
export function boxNote(p: GraphProblem): string | null {
  if (p.xAxis.step === 1 && p.yAxis.step === 1) return null;
  const t = (n: number) => numOf(p, n);
  if (p.xAxis.step === p.yAxis.step) return `Each box is $${t(p.xAxis.step)}$.`;
  return `Each box across is $${t(p.xAxis.step)}$. Each box up is $${t(p.yAxis.step)}$.`;
}

// Said once, above the points' Why? lines.
export function whyIntro(p: GraphProblem): string | null {
  if (p.io) return "Each point is (input, output), so the input is $x$ and the output is $y$.";
  if (p.domain?.form === "map") return "Each arrow goes from a number in the domain, $x$, to a number in the range, $y$.";
  if (p.domain?.form === "sets") return "The domain gives each $x$ and the range gives each $y$, matched in order.";
  if (p.domain?.form === "relation")
    return `The domain is every $x$, listed once: $\\{${domainOf(p).map((v) => numOf(p, v)).join(",\\ ")}\\}$. The range is every $y$, listed once: $\\{${rangeOf(p).map((v) => numOf(p, v)).join(",\\ ")}\\}$.`;
  return null;
}

// Which answers are still missing, given the student's right points.
export function missing(p: GraphProblem, right: Pt[]): Pt[] {
  const left = [...p.points];
  right.forEach((r) => {
    const k = left.findIndex((a) => same(a, r));
    if (k >= 0) left.splice(k, 1);
  });
  return left;
}
export { same as samePoint };
