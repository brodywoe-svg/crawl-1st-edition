# Screenshot review: Claude checks the site visually
**Status:** testing  ·  **Owner:** maddox  ·  **Roadmap:** none (dev tooling; supports [playtest-mvp](../roadmap/playtest-mvp.md))

## Goal
Let Claude Code (and us) *see* the new site before a PR: screenshots of the pages a change touches, at phone and
desktop width, in light and dark mode, plus a list of console errors, failed requests and pages that scroll sideways.
Claude looks at the images, reports what's wrong, and checks again after fixing.

Why: typecheck and tests can't see the page. A manual run on 2026-12-06 found bugs they can't catch:
- the footer links vanish in dark mode (black on black),
- the prototype pages use the browser's default blue links,
- the "Action Die" table header is red on black, below readable contrast,
- the 3D dice canvas doesn't fill its panel on desktop.

## Scope
- In:
  - `npm run screenshots`, a small Node script (`tools/screenshots/`) driving the Microsoft Edge every Windows PC has, through `playwright-core`.
    Both developers are on Windows, so there's no browser to download.
  - Named pages and three scripted scenarios (`tools/screenshots/pages.mjs`).
  - A `/screenshot` command and a `design-reviewer` agent for Claude Code (`.claude/`), and a line in `CLAUDE.md`.
- Out, maybe later:
  - comparing against saved "approved" screenshots (visual regression), or running in CI;
  - screenshots of Vercel previews behind Vercel's login;
  - admin-only screens (they need a sign-in);
  - a `DESIGN.md` that writes the site's look down (colors, type, widths). The 2026-12-06 run found 3 page widths, 2 header styles and about 100 hard-coded colors, so it's probably the next plan.

## How it works
- **`tools/screenshots/run.mjs`:**
  - If nothing answers at the address (default `http://localhost:5199`), it starts `npm run dev` on that port and stops it at the end.
    On Windows that means `taskkill /T`, because stopping npm alone leaves Vite running.
  - For each page × width × mode it waits for the network and fonts, turns off CSS motion and the caret, and saves the first screen plus up to two more.
    It saves one image per screen because a single tall image gets shrunk until text can't be read. Long pages (Spells is 40 screens) are cut off on purpose.
  - Dark mode is set the way `ui/theme.ts` reads it (`localStorage crawl-mode`) before the page loads.
  - It writes `.screenshots/<time>/` (gitignored, last 10 runs kept) with `manifest.json`, and prints a summary.
- **`tools/screenshots/pages.mjs`:**
  - Pages and scenarios have names. Git Bash turns a leading `/` on the command line into a Windows path, so the command line uses names, not addresses.
  - The three scenarios: `sheet-sample` (the play sheet with the sample character), `dice-roll` (waits until the 3D dice settle) and `creator-start`.
- **`.claude/`:**
  - `commands/screenshot.md`: `/screenshot [names] [--dark|--both]` runs the script, reads the manifest, opens the images and reports.
  - `agents/design-reviewer.md`: a reviewer that sees only the screenshots and manifest, never the code, and returns ranked findings, each tied to a screenshot with a concrete fix.
  - `settings.json`: lets `npm run screenshots` run without a permission prompt.
- **Touches:** `package.json` (dev dependency `playwright-core`, script `screenshots`), `.gitignore`, `CLAUDE.md`, `ARCHITECTURE.md`, `SETUP.md`.
  No site code, no game content.

## Steps
- [x] Script, pages and scenarios, `npm run screenshots`
- [x] `/screenshot` command, `design-reviewer` agent, permission allow-list
- [x] `CLAUDE.md`, `ARCHITECTURE.md`, `SETUP.md`
- [ ] Both try it on their own machine and fill in [../testing/screenshot-review.md](../testing/screenshot-review.md) (@maddox, @brody)
- [ ] Ship / iterate / remove, in `DECISIONS.md`
- [ ] First real use: fix the four bugs above, one small PR each, with before/after screenshots

## Open questions
- Run `/screenshot` on each PR's Vercel preview too (`--base <preview address>`)? That depends on whether previews are behind Vercel's login.
- Is phone (375) + desktop (1280) enough, or add a tablet width (768)? The play sheet switches layout at 980px.
- Do we want saved "approved" screenshots later, so a change shows up as a difference?
