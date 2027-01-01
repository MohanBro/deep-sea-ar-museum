// Checks the AR page from start to finish, with a pretend camera.
// This proves the code works. It does not prove that a real phone in a real room will.
import { test, expect } from "@playwright/test";
import { EXHIBITS, PHONE, fakeCamera, watchForProblems } from "./helpers.mjs";

test.use(PHONE);

const visibleStage = () => [...document.querySelectorAll("[deep-sea]")]
  .map((entity) => entity.components["deep-sea"]).find((stage) => stage.root.visible && stage.mixer);

for (const exhibit of EXHIBITS) {
  test("card: " + exhibit.name, async ({ page }) => {
    const problems = watchForProblems(page);
    await fakeCamera(page);
    await page.goto("ar.html");
    await page.locator("#start").tap();
    await expect(page.locator("#hint")).toHaveText("Point your camera at a museum card", { timeout: 30000 });

    await page.evaluate((id) => showCard(id), exhibit.id);
    await expect(page.locator("#hint strong")).toHaveText(exhibit.name, { timeout: 15000 });
    await expect(page.locator("#found")).toHaveText("New in your journal: 1 of 8");
    await page.waitForTimeout(2600);

    // Tap the creature where it is on the screen.
    const place = await page.evaluate("(" + (() => {
      const stage = (FIND)();
      const point = stage.tapBox.getWorldPosition(new AFRAME.THREE.Vector3()).project(document.querySelector("a-scene").camera);
      return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
    }).toString().replace("FIND", visibleStage.toString()) + ")()");
    await page.touchscreen.tap(...place);
    await expect(page.locator("#hint")).toContainText(exhibit.line);

    await page.locator("#facts-button").tap();
    await expect(page.locator("#panel-name")).toHaveText(exhibit.name);
    await expect(page.locator("#panel-facts li")).toHaveCount(3);
    await page.locator("#panel-close").tap();
    await expect(page.locator("#panel")).toBeHidden();

    // The photo must contain the table (camera) and the creature (3D).
    await page.locator("#photo-button").tap();
    await expect(page.locator("#photo-dialog")).toBeVisible();
    const photo = await page.evaluate(async () => {
      const image = document.querySelector("#photo");
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const pen = canvas.getContext("2d");
      pen.drawImage(image, 0, 0);
      const pixel = (x, y) => [...pen.getImageData(x * canvas.width, y * canvas.height, 1, 1).data].slice(0, 3);
      return { width: canvas.width, table: pixel(0.5, 0.1), water: pixel(0.12, 0.52) };
    });
    expect(photo.width).toBe(780);
    expect(Math.abs(photo.table[0] - 139)).toBeLessThan(12);    // the brown of the pretend table
    expect(photo.water[0]).toBeLessThan(110);                   // no longer the table's colour
    await page.locator("#photo-close").tap();

    // Take the card away: the creature leaves after a short wait.
    await page.evaluate(() => showCard(null));
    await expect(page.locator("#hint")).toHaveText("Point your camera at a museum card", { timeout: 8000 });
    await expect(page.locator("#creature-buttons")).toBeHidden();
    expect(problems).toEqual([]);
  });
}

test("a refused camera gets a clear message and a way out", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("no", "NotAllowedError"); };
  });
  await page.goto("ar.html");
  await page.locator("#start").tap();
  await expect(page.locator("#problem-title")).toHaveText("The camera did not open");
  await page.getByRole("link", { name: "Explore in 3D instead" }).tap();
  await expect(page).toHaveURL(/explore/);
});

test("closing the camera goes back to the start", async ({ page }) => {
  await fakeCamera(page);
  await page.goto("ar.html");
  await page.locator("#start").tap();
  await expect(page.locator("#controls")).toBeVisible({ timeout: 30000 });
  await page.locator("#back").tap();
  await expect(page.locator("#start")).toBeVisible();
});
