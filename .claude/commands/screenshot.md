---
description: Screenshot pages of the new site (light and dark, phone and desktop) and review them
argument-hint: "[page or scenario names…] [--dark | --both] [--width 375,1280]"
allowed-tools: Bash(npm run screenshots:*), Read, Glob
---
Screenshot the new site and review what you see. dev/planning/screenshot-review.md explains the tool.

1. Run `npm run screenshots -- $ARGUMENTS`. With no arguments, add `--both` so light and dark are covered.
   Names are listed in `tools/screenshots/pages.mjs`. For a UI change, name the pages it touches.
   The script starts the dev server itself if it isn't running.
2. Read the `manifest.json` it prints. Note every console error, failed request and page that scrolls sideways.
3. Open the screenshots. If more than about 12 were taken, look at the first screen of each page first, then the rest where something looks wrong.
4. Report, worst first, each item naming its screenshot file:
   - errors from the manifest
   - things that look broken (overlaps, clipped or unreadable text, elements off screen)
   - inconsistencies with the rest of the site, and anything wrong in dark mode only
   For a careful second opinion, hand the run folder to the `design-reviewer` agent.
5. Don't change any code unless asked. If you're fixing something, run this again afterwards and compare.
