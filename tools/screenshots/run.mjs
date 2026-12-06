/* Screenshots of the new site, so Claude Code (and we) can see a change before a PR. dev/planning/screenshot-review.md
     npm run screenshots -- [names…] [--dark | --both] [--width 375,1280] [--tiles 3] [--base http://localhost:5199]
   names: pages and scenarios from pages.mjs ("all" for every page). None: the DEFAULT list.
   It starts the dev server if nothing answers at --base, and stops it at the end.
   The browser is the Microsoft Edge every Windows PC has, driven by playwright-core, so there's nothing to download.
   Output: .screenshots/<date-time>/ with the PNGs and manifest.json (errors, failed requests, sideways scrolling, heights).
   Each page gets its first screen plus up to --tiles screens in all, one image per screen: one tall image gets shrunk too far to read. */
import { chromium } from "playwright-core";
import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PAGES, DEFAULT, SCENARIOS } from "./pages.mjs";

const args = process.argv.slice(2);
const value = (name, def) => { const i = args.indexOf("--" + name); return i < 0 ? def : args.splice(i, 2)[1] };
const flag = name => { const i = args.indexOf("--" + name); if (i >= 0) args.splice(i, 1); return i >= 0 };
const base = value("base", "http://localhost:5199").replace(/\/$/, "");
const widths = value("width", "375,1280").split(",").map(Number);
const tiles = Number(value("tiles", "3"));
const modes = flag("both") ? ["light", "dark"] : flag("dark") ? ["dark"] : ["light"];
let names = args.filter(a => !a.startsWith("--"));
if (!names.length) names = DEFAULT;
if (names.includes("all")) names = [...Object.keys(PAGES), ...names.filter(n => n !== "all" && !(n in PAGES))];
const unknown = names.filter(n => !(n in PAGES) && !(n in SCENARIOS));
if (unknown.length) {
  console.error(`Unknown: ${unknown.join(", ")}\nPages: ${Object.keys(PAGES).join(", ")}\nScenarios: ${Object.keys(SCENARIOS).join(", ")}`);
  process.exit(2);
}

const root = path.resolve(import.meta.dirname, "../..");
const stamp = new Date().toISOString().slice(0, 19).replace("T", "_").replaceAll(":", ""); // UTC, e.g. 2026-12-06_152640
const out = path.join(root, ".screenshots", stamp);
fs.mkdirSync(out, { recursive: true });

/** Is the site answering? */
const up = async () => { try { return (await fetch(base, { signal: AbortSignal.timeout(2000) })).ok } catch { return false } };

/** Start `npm run dev` on --base's port when nothing answers there. Returns a function that stops it again. */
async function devServer() {
  if (await up()) return () => {};
  const url = new URL(base);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) { console.error(`Nothing answers at ${base}.`); process.exit(1) }
  console.log(`Starting the dev server on port ${url.port || 80}…`);
  const port = Number(url.port) || 80;
  const child = spawn(`npm run dev -- --port ${port} --strictPort`, { cwd: root, shell: true, stdio: "ignore" });
  // On Windows, killing npm leaves Vite running, so end the whole process tree.
  const stop = () => { try { process.platform === "win32" ? execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: "ignore" }) : child.kill() } catch { /* already gone */ } };
  for (let i = 0; i < 60; i++) { if (await up()) return stop; await new Promise(r => setTimeout(r, 1000)) }
  stop(); console.error("The dev server didn't start within 60 seconds."); process.exit(1);
}

const stopServer = await devServer();
let browser;
try { browser = await chromium.launch({ channel: "msedge", headless: true }) }
catch (e) {
  stopServer();
  console.error("Couldn't start Microsoft Edge. If it's missing, run `npx playwright install chromium` and use channel \"chromium\" in tools/screenshots/run.mjs.\n" + e.message);
  process.exit(1);
}

const manifest = { base, time: stamp, shots: [] };
let failed = 0;
for (const mode of modes) for (const width of widths) {
  const height = width < 600 ? 812 : 800;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  // the same key ui/theme.ts reads before first paint
  await ctx.addInitScript(m => { try { localStorage.setItem("crawl-mode", m) } catch { /* private mode */ } }, mode);
  for (const name of names) {
    const scenario = SCENARIOS[name], route = scenario ? scenario.path : PAGES[name];
    const page = await ctx.newPage(), errors = [], warnings = [], requests = [];
    page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); else if (m.type() === "warning") warnings.push(m.text().slice(0, 300)) });
    page.on("pageerror", e => errors.push("Uncaught: " + e.message.slice(0, 300)));
    page.on("response", r => { if (r.status() >= 400) requests.push(`${r.status()} ${r.url().replace(base, "")}`) });
    const shot = { name, mode, width, route, note: scenario?.note, files: [], errors, warnings, requests };
    try {
      await page.goto(base + route, { waitUntil: "networkidle", timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      if (scenario) await scenario.run(page);
      // no CSS motion or blinking caret, so screenshots show the settled page
      await page.addStyleTag({ content: "*,*::before,*::after{transition-duration:0s!important;animation-duration:0s!important;animation-delay:0s!important;caret-color:transparent!important}" });
      await page.waitForTimeout(400);
      Object.assign(shot, await page.evaluate(() => ({ pageHeight: document.documentElement.scrollHeight, sideways: document.documentElement.scrollWidth > innerWidth })));
      shot.screens = Math.ceil(shot.pageHeight / height);
      for (let i = 0; i < Math.min(tiles, shot.screens); i++) {
        await page.evaluate(y => scrollTo(0, y), i * height);
        await page.waitForTimeout(200);
        const file = `${name}-${width}-${mode}-${i + 1}.png`;
        await page.screenshot({ path: path.join(out, file) });
        shot.files.push(file);
      }
    } catch (e) { failed++; errors.push("Didn't finish: " + e.message.split("\n")[0]) }
    manifest.shots.push(shot);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
stopServer();
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));

// keep the last 10 runs
const runs = fs.readdirSync(path.join(root, ".screenshots")).filter(d => /^\d{4}-/.test(d)).sort();
for (const old of runs.slice(0, -10)) fs.rmSync(path.join(root, ".screenshots", old), { recursive: true, force: true });

console.log(`\nScreenshots: ${out}`);
for (const s of manifest.shots) {
  const issues = [s.errors.length && `${s.errors.length} error(s)`, s.requests.length && `${s.requests.length} failed request(s)`, s.sideways && "scrolls sideways"].filter(Boolean);
  console.log(`  ${s.name} @${s.width} ${s.mode}: ${s.files.length}/${s.screens ?? "?"} screens${issues.length ? "  ⚠ " + issues.join(", ") : ""}`);
}
console.log(`Details: ${path.join(out, "manifest.json")}`);
process.exit(failed ? 1 : 0);
