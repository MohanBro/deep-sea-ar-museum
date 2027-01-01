// Things the tests share.
import { readFileSync } from "node:fs";

const code = readFileSync(new URL("../js/exhibits.js", import.meta.url), "utf8");
export const EXHIBITS = new Function(code + "; return EXHIBITS;")();

export const PAGES = [
  "index.html", "exhibits.html", "explore.html", "ar.html", "journal.html",
  "how-it-works.html", "cards.html", "credits.html",
  ...EXHIBITS.map((exhibit) => "creatures/" + exhibit.id + ".html")
];

// Collects everything that goes wrong on a page.
export function watchForProblems(page) {
  const problems = [];
  page.on("pageerror", (error) => problems.push("Error: " + error.message));
  page.on("console", (message) => { if (message.type() === "error") { problems.push("Console: " + message.text()); } });
  page.on("response", (response) => { if (response.status() >= 400) { problems.push(response.status() + " " + response.url()); } });
  return problems;
}

// Replaces the camera with a drawing of a table. showCard(page, id) puts a card on it.
// The card is drawn in thin strips, each wider than the last, so it looks like it lies flat.
export async function fakeCamera(page) {
  await page.addInitScript(() => {
    const picture = document.createElement("canvas");
    picture.width = 480;
    picture.height = 640;
    const pen = picture.getContext("2d");
    let card = null;
    let time = 0;
    window.showCard = async (id) => {
      if (!id) { card = null; return; }
      const image = new Image();
      image.src = "assets/cards/" + id + ".jpg";
      await image.decode();
      card = image;
    };
    setInterval(() => {
      time += 1;
      pen.fillStyle = "#8b6f52";
      pen.fillRect(0, 0, 480, 640);
      if (!card) { return; }
      const shake = Math.sin(time / 20) * 3;
      for (let row = 0; row < 150; row++) {
        const share = row / 150;
        const width = 235 + 40 * share;
        pen.drawImage(card, 0, share * 840, 1200, 840 / 150 + 1, 240 - width / 2 + shake, 300 + row, width, 1.5);
      }
    }, 33);
    // Where is the creature on the screen right now? Used to tap it.
    window.placeOfCreature = () => {
      const stage = [...document.querySelectorAll("[deep-sea]")]
        .map((entity) => entity.components["deep-sea"])
        .find((item) => item.root.visible && item.mixer);
      const point = stage.tapBox.getWorldPosition(new AFRAME.THREE.Vector3()).project(document.querySelector("a-scene").camera);
      return [(point.x + 1) / 2 * innerWidth, (1 - point.y) / 2 * innerHeight];
    };
    navigator.mediaDevices.getUserMedia = async () => picture.captureStream(30);
  });
}

export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
