/* What `npm run screenshots` can capture (dev/planning/screenshot-review.md). Pick them by name on the command line.
   PAGES: a name and the address on the new site. SCENARIOS: a page plus a few clicks first, for screens that need them.
   Names, not addresses, on the command line: Git Bash turns a leading "/" into a Windows path. */

export const PAGES = {
  home: "/",
  wiki: "/wiki.html",
  spells: "/spells.html",
  classes: "/classes.html",
  races: "/races.html",
  backgrounds: "/backgrounds.html",
  feats: "/feats.html",
  items: "/items.html",
  crafting: "/crafting.html",
  glossary: "/glossary.html",
  conditions: "/conditions.html",
  creator: "/creator.html",
  account: "/account.html",
  // prototypes, from the admin-only Testing menu
  sheet: "/testing/sheet",
  roll: "/testing/roll",
  dice: "/testing/dice.html",
};

/** Run with no names: the pages people use most, and every React screen. "all" means every page. */
export const DEFAULT = ["home", "wiki", "spells", "classes", "creator", "sheet", "roll", "dice"];

export const SCENARIOS = {
  "sheet-sample": {
    path: "/testing/sheet",
    note: "the play sheet with the sample character",
    run: async page => { await page.getByText("Try the sample character").click(); await page.waitForTimeout(800) },
  },
  "dice-roll": {
    path: "/testing/dice.html",
    note: "a 3D dice roll, after the dice settle",
    run: async page => {
      await page.getByRole("button", { name: "Roll", exact: true }).click();
      await page.getByText(/Settled in/).waitFor({ timeout: 20000 });
    },
  },
  "creator-start": {
    path: "/creator.html",
    note: "the Character Creator's first step",
    run: async page => { await page.getByText("Create a new character").click(); await page.waitForTimeout(800) },
  },
};
