// render-images.mjs photographs the 3D models and saves the pictures used on the pages.
// Run it after prepare-models.mjs:  node tools/render-images.mjs [name]
//
// It opens a hidden browser, lights each model like a museum specimen, and takes two
// pictures with a see-through background:
//   NAME.webp       a dramatic view, for the pages
//   NAME-side.webp  a flat side view, for comparing sizes

import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const ROOT = new URL("../", import.meta.url).pathname;

// from: where the camera stands. moment: which point of the swim to freeze, in seconds.
const SHOTS = {
  "anglerfish": { from: [0.95, 0.12, 0.85], moment: 0.4, light: 1.5 },
  "jellyfish": { from: [0.5, -0.05, 1], moment: 1.2, light: 1.1, up: true },
  "giant-squid": { from: [1, 0.1, 0.55], moment: 1.4, light: 1 },
  "nautilus": { from: [1, 0.12, 0.5], moment: 1, light: 0.85 },
  "giant-isopod": { from: [0.75, 0.42, 0.8], moment: 0, light: 0.8 },
  "goblin-shark": { from: [1, -0.08, 0.6], moment: 1, light: 0.95 },
  "fangtooth": { from: [0.9, 0.08, 0.75], moment: 0.5, light: 1.9 },
  "gulper-eel": { from: [1, 0.16, 0.5], moment: 1.5, light: 2.2 }
};

// The big picture on the home page is an extra, closer shot with less light.
const HERO = { from: [0.62, -0.02, 1], moment: 0.9, light: 1.15, lens: 15 };

const page404 = (res) => { res.statusCode = 404; res.end(); };
const server = createServer((req, res) => {
  if (req.url === "/") { res.setHeader("content-type", "text/html"); return res.end("<!doctype html><body></body>"); }
  try { res.end(readFileSync(ROOT + decodeURIComponent(req.url.slice(1)))); } catch { page404(res); }
}).listen(0);
const base = "http://127.0.0.1:" + server.address().port + "/";

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
const page = await browser.newPage();
page.on("pageerror", (error) => console.log("page error:", error.message));
await page.goto(base);
await page.addScriptTag({ url: "https://aframe.io/releases/1.5.0/aframe.min.js" });

// This function runs inside the hidden browser.
const photograph = async ({ url, shot, side }) => {
  const THREE = AFRAME.THREE;
  const size = 2000;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();

  // Reflections: a dark room with a soft light panel above and a faint one behind.
  const room = new THREE.Scene();
  const panel = (colour, strength, x, y, z, w, h) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strength), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z); mesh.lookAt(0, 0, 0); room.add(mesh);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: "#0a1a20", side: THREE.BackSide })));
  panel("#d9f1ff", 9, 1, 8, 3, 8, 5);
  panel("#5fb7c9", 4, -8, 2, -5, 5, 8);
  panel("#ffd9c0", 1.2, 8, -2, 5, 5, 4);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;

  const loader = new THREE.GLTFLoader();
  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  loader.setDRACOLoader(draco);
  const file = await loader.loadAsync(url);
  const model = file.scene;
  scene.add(model);
  const mixer = new THREE.AnimationMixer(model);
  mixer.clipAction(file.animations[0]).play();
  mixer.setTime(shot.moment);
  model.updateMatrixWorld(true);

  const box = new THREE.Box3();
  model.traverse((object) => {
    if (!object.isSkinnedMesh) return;
    object.computeBoundingBox();
    box.union(object.boundingBox.clone().applyMatrix4(object.matrixWorld));
  });
  const middle = box.getCenter(new THREE.Vector3());
  const reach = box.getSize(new THREE.Vector3()).length();

  const k = shot.light * (side ? 1.5 : 1);
  const light = (colour, strength, x, y, z) => {
    const lamp = new THREE.DirectionalLight(colour, strength * k);
    lamp.position.copy(middle).add(new THREE.Vector3(x, y, z).multiplyScalar(reach));
    lamp.target.position.copy(middle);
    scene.add(lamp, lamp.target);
  };
  light("#eaf7ff", 3.2, 0.4, 1.4, 0.5);     // main light, from above
  light("#4fb3c8", 2.6, -1, 0.3, -1);       // cold edge light, from behind
  light("#ffcdb0", side ? 1.2 : 0.35, 1, -0.2, 0.8); // a little warmth from the front
  scene.traverse((o) => { if (o.material) o.material.envMapIntensity = 0.55 * k; });

  const camera = side
    ? new THREE.OrthographicCamera(-reach * 0.55, reach * 0.55, reach * 0.55, -reach * 0.55, 0.001, reach * 10)
    : new THREE.PerspectiveCamera(shot.lens || 26, 1, reach / 100, reach * 10);
  const from = side ? (shot.up ? [0, 0, 1] : [1, 0, 0]) : shot.from;
  camera.position.copy(middle).add(new THREE.Vector3(...from).normalize().multiplyScalar(reach * 2.3));
  camera.lookAt(middle);
  renderer.render(scene, camera);
  const data = renderer.domElement.toDataURL("image/png");
  renderer.dispose(); renderer.forceContextLoss();
  return data;
};

if (process.argv.length === 2 || process.argv.includes("hero")) {
  const data = await page.evaluate(photograph, { url: base + "assets/models/anglerfish.glb", shot: HERO, side: false });
  const picture = await sharp(Buffer.from(data.split(",")[1], "base64")).trim({ threshold: 2 })
    .webp({ quality: 82, alphaQuality: 90 }).toFile(ROOT + "assets/images/hero.webp");
  console.log("hero.webp", picture.width + "x" + picture.height, Math.round(picture.size / 1024) + " KB");
}

const wanted = process.argv.slice(2).filter((name) => name !== "hero");
for (const name of process.argv.length > 2 ? wanted : Object.keys(SHOTS)) {
  for (const side of [false, true]) {
    const data = await page.evaluate(photograph, { url: base + "assets/models/" + name + ".glb", shot: SHOTS[name], side });
    const out = ROOT + "assets/images/" + name + (side ? "-side" : "") + ".webp";
    const picture = await sharp(Buffer.from(data.split(",")[1], "base64")).trim({ threshold: 2 })
      .resize({ width: side ? 1000 : 1600, height: side ? 1000 : 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: side ? 78 : 84, alphaQuality: 90 }).toBuffer();
    writeFileSync(out, picture);
    const { width, height } = await sharp(picture).metadata();
    console.log(out.split("/").pop().padEnd(24), width + "x" + height, Math.round(picture.length / 1024) + " KB");
  }
}
await browser.close();
server.close();
