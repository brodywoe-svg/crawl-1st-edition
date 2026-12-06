# Screenshot review: prototype
**Status:** in progress  ·  **Who:** maddox, brody  ·  **Plan:** [../planning/screenshot-review.md](../planning/screenshot-review.md)  ·  **Outcome:** —

## What we're testing
Does letting Claude Code screenshot the site catch real problems before a PR, quickly enough and without noise
that we'd start ignoring it?

## What we built
On the branch `tooling/screenshots`:
- `npm install` once, then `npm run screenshots` (the default pages) or e.g. `npm run screenshots -- home sheet-sample --both`.
- In Claude Code: `/screenshot`, or `/screenshot classes --dark`.
- The images go to `.screenshots/<time>/`; open them in File Explorer to see what Claude saw.

## What we learned
- **2026-12-06, Maddox's laptop (Claude):**
  - It runs as one command: it starts and stops the dev server itself, takes the shots in headless Edge, and the 3D dice render even with no GPU in play.
  - The default set in light and dark (8 pages × 2 widths × 2 modes, 68 images) took 79 s, including starting the dev server.
  - The same checks by hand earlier that day found the four bugs in the plan.
- Try on Brody's machine: does it run, and how long does the default set take?
- Try in real use: do `/screenshot` reports point at real problems? Anything noisy?

## Recommendation
Not yet: both of us should try it first.
