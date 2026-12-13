# Graphing Points: design (approved choices, December 2026)

Nothing is built yet. This is the plan we agreed on in conversation. Lines come later, as a separate skill that builds on this one.

## What the student does

1. Reads the problem on the right, then plots every point it asks for on the graph.
2. Presses **Check** once all the points are placed.
3. Points that are right stay, labeled with their coordinates, like (1, 75).
4. Points that are wrong are highlighted, and the message says "Not quite." A **Hint** button appears.
5. The student moves the wrong points and presses Check again, as many times as needed.
6. When every point is right, **Why?** explains how each one is found.

## Placing points

- **Mouse:** a light grey preview point follows the mouse and snaps to the nearest grid corner. Clicking places a solid point there.
- **iPad and phone:** the grey preview follows the finger while it's down, and the point is placed when the finger lifts.
- Points only ever sit on grid corners, never in between.
- **Tapping a placed point picks it up again** so it can be moved, before or after Check.
- A student can place as many points as the problem asks for. Check appears once they're all on the graph.
- Order doesn't matter: a placed point is right if it matches any point the problem asks for.

## Hints

- There are no hints before the first Check.
- After a Check with mistakes, Hint gives the next move for one point that isn't right yet. Example: "x is 1, so start at 0 and go right to the line labeled 1. y is 75, so go up three lines of 25."

## Why?

After all points are right, Why? reads like the other skills: a reason, not a command. Example: "x = 1, so the point is on the line labeled 1. y = 75, so it's three lines of 25 up."

## How a problem is given (four kinds)

| Kind | Example |
|---|---|
| List of coordinates | Plot (3, −2), (0, 4), (−5, 1). |
| Table of values | An x column and a y column. |
| Short story | A potion gives 75 health points. Plot points for 1 to 4 potions. |
| Inputs and outputs | When the input is 2, the output is 7. |

The current point isn't highlighted in the list or table, since students plot them all at once.

## The grid

- Up to 20 values across and 20 up.
- **Scaled to the problem.** The app picks friendly steps (1, 2, 5, 10, 25, …) so every point fits with a little room to spare.
- Plain coordinate problems get all four quadrants, counting by 1s.
- Story problems show only the quadrant that makes sense, usually the first, with axis labels like "potions" and "health points."
- **Halves and quarters:** when a point uses ½ or ¼, the grid adds half or quarter lines so that corner exists.

## Layout

- The graph is on the left and takes up most of the screen.
- The problem, Check, Hint and Why? are on the right.
- On phones, the graph is on top and the buttons are below, like the other skills.
- No multiple choice: placing the points is the answer.

## Decided

1. **Grid lines:** half and quarter lines look like normal grid lines. Every line is faint except the two axes.
2. **Colors:** wrong points are coral (`--coral`) and right points are green (`--green`).
3. **Story problems:** the app makes them from templates (potions, tickets, savings, and so on).
4. **"Solve your own problem":** students can type in their own points, a table or inputs and outputs, and graph them.
