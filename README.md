# Tower of Hanoi

Two solvers for the classic puzzle: a Python command-line script and an animated web app.

## Web app

Open `index.html` in any modern browser. No build step or server needed.

![Tower of Hanoi web app](docs/screenshot.png)

- **Solve** computes the shortest move sequence from the *current* board to the chosen target peg.
  From the starting position that is always 2ⁿ − 1 moves.
- **Play / step / scrub** through the solution with animated disk moves. Speed is adjustable while playing.
- **Play by hand**: click a peg to lift its top disk, click another peg to drop it. Illegal drops are rejected
  with a shake. Press Solve at any point and the solver finishes optimally from wherever you left off.
- Keyboard: `Space` play/pause, `←`/`→` step, `Home`/`End` jump.

Files: `index.html` (markup), `styles.css` (theme and animations), `hanoi.js` (solver, state, and Web Animations playback).

The solver is exposed as `window.HanoiSolver.solveFrom(pegs, targetPeg)` where `pegs` is three arrays of disk sizes
listed bottom to top, e.g. `[[3, 2, 1], [], []]`.

## Command line

```bash
python3 tower_of_hanoi.py
```

Prompts for a disk count and prints every move.
