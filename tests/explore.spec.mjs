// Checks the 3D explorer, the creature pages and the journal.
import { test, expect } from "@playwright/test";
import { EXHIBITS, watchForProblems } from "./helpers.mjs";

test("every creature loads, moves and reacts in the explorer", async ({ page }) => {
  const problems = watchForProblems(page);
  await page.goto("explore.html");
  for (const exhibit of EXHIBITS) {
    await page.getByRole("button", { name: exhibit.name, exact: true }).click();
    await expect(page.locator("#name")).toHaveText(exhibit.name);
    await page.waitForFunction(() => currentEntity.components["deep-sea"].mixer, null, { timeout: 15000 });
    const before = await page.evaluate(() => currentEntity.components["deep-sea"].swimmer.position.toArray());
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => currentEntity.components["deep-sea"].swimmer.position.toArray());
    expect(after).not.toEqual(before);
  }
  await page.locator("canvas").focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => currentEntity.components["deep-sea"].hurry)).toBeGreaterThan(0);
  const turn = await page.evaluate(() => goal.turn);
  await page.keyboard.press("ArrowRight");
  expect(await page.evaluate(() => goal.turn)).toBeGreaterThan(turn);
  expect(problems).toEqual([]);

  await page.goto("journal.html");
  await expect(page.locator("#summary")).toHaveText("You have found all eight.");
  await page.locator("#clear").click();
  await page.locator("#clear").click();
  await expect(page.locator("#summary")).toContainText("Nothing yet");
});

test("clicking the creature startles it", async ({ page }) => {
  await page.goto("explore.html?creature=giant-isopod");
  await page.waitForFunction(() => currentEntity && currentEntity.components["deep-sea"].mixer, null, { timeout: 15000 });
  await page.waitForTimeout(2600);
  const place = await page.evaluate(() => {
    const point = currentEntity.components["deep-sea"].tapBox.getWorldPosition(new AFRAME.THREE.Vector3()).project(scene.camera);
    return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
  });
  await page.mouse.click(...place);
  expect(await page.evaluate(() => currentEntity.components["deep-sea"].hurry)).toBeGreaterThan(0.5);
});

test("narration plays, and its captions follow", async ({ page }) => {
  await page.goto("creatures/anglerfish.html");
  await page.locator("#listen").click();
  await expect(page.locator("#caption")).toHaveText(EXHIBITS[7].narration[0]);
  await expect(page.locator("#caption")).toHaveText(EXHIBITS[7].narration[1], { timeout: 9000 });
  await page.locator("#listen").click();
  await expect(page.locator("#caption")).toBeEmpty();
});

test("every 3D file loads on its page, at its real size, with its movement", async ({ page }) => {
  for (const exhibit of EXHIBITS) {
    await page.goto("creatures/" + exhibit.id + ".html");
    await page.waitForFunction(() => viewer.loaded, null, { timeout: 15000 });
    const model = await page.evaluate(() => {
      const size = viewer.getDimensions();
      return { longest: Math.max(size.x, size.y, size.z), movements: viewer.availableAnimations };
    });
    expect(model.movements, exhibit.id).toContain("Swim");
    expect(Math.abs(model.longest - exhibit.size.metres) / exhibit.size.metres, exhibit.id).toBeLessThan(0.15);
  }
});

test("with reduced motion, the creature still moves only a little", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  await page.goto("explore.html?creature=goblin-shark");
  await page.waitForFunction(() => currentEntity && currentEntity.components["deep-sea"].mixer, null, { timeout: 15000 });
  const farthest = await page.evaluate(async () => {
    const swimmer = currentEntity.components["deep-sea"].swimmer;
    let far = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      far = Math.max(far, Math.abs(swimmer.position.x));
    }
    return far;
  });
  expect(farthest).toBeLessThan(0.08);
  await context.close();
});
