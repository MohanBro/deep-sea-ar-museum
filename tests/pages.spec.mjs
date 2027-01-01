// Checks every page: does it load without errors, is it accessible, do its links work?
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { EXHIBITS, PAGES, PHONE, watchForProblems } from "./helpers.mjs";

for (const path of PAGES) {
  test("page " + path, async ({ page, request }) => {
    const problems = watchForProblems(page);
    await page.goto(path);
    await page.waitForLoadState("load");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).not.toBeEmpty();

    // The menu must be the same everywhere.
    await expect(page.locator(".site-header li")).toHaveText(["Exhibits", "In 3D", "In AR", "Journal", "How it works"]);

    // Every link and picture on our own site must exist.
    const addresses = await page.evaluate(() => [
      ...[...document.querySelectorAll("a[href]")].map((link) => link.href),
      ...[...document.images].map((image) => image.src)
    ].filter((address) => address.startsWith(location.origin)).map((address) => address.split("#")[0]));
    for (const address of new Set(addresses)) {
      const answer = await request.get(address);
      expect(answer.ok(), address).toBe(true);
    }

    // axe checks contrast, labels, headings and many other rules.
    const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(report.violations.map((rule) => rule.id + ": " + rule.nodes.map((node) => node.target).join(", "))).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("no page is wider than a phone", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...PHONE, viewport: { width: 360, height: 740 }, baseURL });
  const page = await context.newPage();
  for (const path of PAGES) {
    await page.goto(path);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(extra, path).toBeLessThanOrEqual(0);
  }
  await context.close();
});

test("every fact names a source that exists", () => {
  for (const exhibit of EXHIBITS) {
    const claims = [...exhibit.facts, exhibit.size, exhibit.depth];
    for (const claim of claims) {
      expect(exhibit.sources[claim.source - 1], exhibit.id).toBeTruthy();
      if (claim.also) { expect(exhibit.sources[claim.also - 1], exhibit.id).toBeTruthy(); }
    }
  }
});

test("the depth gauge on the home page counts down", async ({ page }) => {
  await page.goto("index.html");
  const depths = [];
  for (const id of ["jellyfish", "goblin-shark", "anglerfish"]) {
    await page.locator(".stop." + id).evaluate((stop) => {
      const box = stop.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height / 2 - window.innerHeight / 2);
    });
    await page.waitForTimeout(200);
    depths.push(await page.locator("#gauge-number").textContent());
  }
  expect(depths).toEqual(["150 m", "960 m", "4,000 m"]);
});
