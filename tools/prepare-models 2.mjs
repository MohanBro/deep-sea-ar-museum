// prepare-models.mjs turns the original downloaded models into the files the museum uses.
// It runs on a computer, not on the website. Run it with:
//
//   npm install
//   node tools/prepare-models.mjs            (all models)
//   node tools/prepare-models.mjs fangtooth  (just one)
//
// For each model it does five things:
//   1. turns it to face the same way (+Z) and sets its real size in metres
//   2. removes detail nobody can see, so phones download and draw less
//   3. paints models that came without colour
//   4. adds a row of bones and a looping "Swim" animation to models that came without one
//   5. compresses the result
//
// Where each original comes from, and its licence, is in CREDITS.md.

import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  metalRough, flatten, join, weld, simplify, prune, dedup, draco, textureCompress, resample,
  clearNodeTransform, transformMesh
} from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
import sharp from "sharp";
import { existsSync, mkdirSync, statSync } from "node:fs";

const HERE = new URL(".", import.meta.url).pathname;
const OUT = HERE + "../assets/models/";

// ---------- The recipe for each creature ----------
// turn       degrees to rotate around x, y, z so the head faces +Z and the back faces up
// length     real size in metres along "along" (see js/exhibits.js for the sources)
// triangles  how much detail to keep
// paint      base and spot colours, for models that had none (r, g, b from 0 to 1)
// swim       how the added bones move

const RECIPES = {
  "anglerfish": {
    turn: [0, 90, 0], length: 0.18, along: "x", triangles: 32000, keepAnimation: "Swim"
  },
  "giant-squid": {
    turn: [-72, 0, 180], unbend: { from: 0.58, to: 0.9, degrees: 58 }, length: 11, along: "z", triangles: 42000,
    paint: { base: [0.36, 0.06, 0.035], spots: [0.66, 0.24, 0.16], belly: [0.50, 0.17, 0.12], roughness: 0.42 },
    swim: { bones: 12, seconds: 6, axis: "x", from: 0.35, to: 1, angle: 7, waves: 0.8, pulse: 0.03 }
  },
  "giant-isopod": {
    turn: [0, -90, 0], length: 0.33, along: "z", triangles: 46000,
    swim: { bones: 8, seconds: 6, axis: "x", from: 0, to: 1, angle: 1.6, waves: 0.6 }
  },
  "goblin-shark": {
    turn: [0, 0, 0], length: 3.5, along: "z", triangles: 19000,
    paint: { base: [0.36, 0.17, 0.15], spots: [0.46, 0.25, 0.22], belly: [0.56, 0.36, 0.32], roughness: 0.55 },
    swim: { bones: 12, seconds: 4, axis: "y", from: 1, to: 0, angle: 6, waves: 0.9 }
  },
  "fangtooth": {
    turn: [0, 0, 0], length: 0.16, along: "z", triangles: 52000,
    paint: { base: [0.07, 0.042, 0.032], spots: [0.15, 0.095, 0.075], belly: [0.10, 0.06, 0.05], roughness: 0.5, only: "initialShadingGroup" },
    swim: { bones: 10, seconds: 3, axis: "y", from: 1, to: 0, angle: 5.5, waves: 0.8 }
  },
  "gulper-eel": {
    turn: [0, 0, 0], length: 0.8, along: "z", triangles: 34000,
    paint: { base: [0.075, 0.055, 0.055], spots: [0.16, 0.115, 0.11], belly: [0.10, 0.07, 0.07], roughness: 0.45, tailLight: [0.95, 0.35, 0.45] },
    swim: { bones: 16, seconds: 5, axis: "x", from: 1, to: 0, angle: 9, waves: 1.5 }
  },
  "nautilus": {
    turn: [0, 90, 0], length: 0.2, along: "z", triangles: 12000, metallic: 0, roughness: 0.38,
    swim: { bones: 8, seconds: 4, axis: "x", from: 0.62, to: 1, angle: 7, waves: 0.8 }
  },
  "jellyfish": {
    turn: [0, 0, -90], length: 0.45, along: "y", triangles: 38000, translucent: true,
    swim: { bones: 12, seconds: 4, axis: "x", from: 1, to: 0, angle: 6, waves: 0.9, pulse: 0.1, pulseFrom: 0.72 }
  }
};

// ---------- Small maths helpers ----------

const radians = (degrees) => degrees * Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

// A rotation around x, then y, then z, as a 4x4 matrix (the layout glTF uses).
function rotationMatrix([dx, dy, dz]) {
  const [a, b, c] = [dx, dy, dz].map(radians);
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [
    cb * cc, cb * sc, -sb, 0,
    sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb, 0,
    ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb, 0,
    0, 0, 0, 1
  ];
}

// Smooth random numbers, used to make skin look blotchy instead of flat.
function hash(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function noise(x, y, z) {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [smooth(x - ix), smooth(y - iy), smooth(z - iz)];
  let value = 0;
  for (let i = 0; i < 8; i++) {
    const [ox, oy, oz] = [i & 1, (i >> 1) & 1, (i >> 2) & 1];
    value += hash(ix + ox, iy + oy, iz + oz) *
      (ox ? fx : 1 - fx) * (oy ? fy : 1 - fy) * (oz ? fz : 1 - fz);
  }
  return value;
}

// ---------- Step 1: same direction, real size ----------

function boundsOf(primitives) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const position = primitive.getAttribute("POSITION");
    const point = [];
    for (let i = 0; i < position.getCount(); i++) {
      position.getElement(i, point);
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], point[k]);
        max[k] = Math.max(max[k], point[k]);
      }
    }
  }
  return { min, max };
}

const allPrimitives = (doc) => doc.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives());

// Multiplies every point by one scale and moves the middle of the model to 0, 0, 0.
function resizeAndCentre(doc, recipe) {
  const { min, max } = boundsOf(allPrimitives(doc));
  const k = { x: 0, y: 1, z: 2 }[recipe.along];
  const scale = recipe.length / (max[k] - min[k]);
  const middle = min.map((value, i) => (value + max[i]) / 2);
  for (const mesh of doc.getRoot().listMeshes()) {
    transformMesh(mesh, [
      scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0,
      -middle[0] * scale, -middle[1] * scale, -middle[2] * scale, 1
    ]);
  }
}

// The squid was sculpted with its arms hanging down. This lifts them to point forwards,
// turning each point a little more the further it is in front of the head.
function unbend(doc, { from, to, degrees }) {
  const { min, max } = boundsOf(allPrimitives(doc));
  const z = (t) => mix(min[2], max[2], t);
  const pivot = [0, mix(min[1], max[1], 0.82), z((from + to) / 2)];
  for (const primitive of allPrimitives(doc)) {
    const position = primitive.getAttribute("POSITION");
    const p = [];
    for (let i = 0; i < position.getCount(); i++) {
      position.getElement(i, p);
      const turn = -radians(degrees) * smooth((p[2] - z(from)) / (z(to) - z(from)));
      const [y, d] = [p[1] - pivot[1], p[2] - pivot[2]];
      position.setElement(i, [p[0], pivot[1] + y * Math.cos(turn) - d * Math.sin(turn), pivot[2] + y * Math.sin(turn) + d * Math.cos(turn)]);
    }
  }
}

// ---------- Smooth surface directions ("normals"), shared between touching triangles ----------

function recomputeNormals(doc) {
  for (const primitive of allPrimitives(doc)) {
    const position = primitive.getAttribute("POSITION");
    const indices = primitive.getIndices();
    const size = boundsOf([primitive]);
    const step = Math.max(...size.max.map((v, i) => v - size.min[i])) / 50000;
    const sums = new Map();
    const keys = [];
    const p = [];
    for (let i = 0; i < position.getCount(); i++) {
      position.getElement(i, p);
      const key = p.map((v) => Math.round(v / step)).join();
      keys.push(key);
      if (!sums.has(key)) sums.set(key, [0, 0, 0]);
    }
    const [a, b, c] = [[], [], []];
    const count = indices ? indices.getCount() : position.getCount();
    for (let i = 0; i < count; i += 3) {
      const corner = [0, 1, 2].map((o) => indices ? indices.getScalar(i + o) : i + o);
      position.getElement(corner[0], a); position.getElement(corner[1], b); position.getElement(corner[2], c);
      const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const v of corner) face.forEach((value, k) => { sums.get(keys[v])[k] += value; });
    }
    const normals = new Float32Array(position.getCount() * 3);
    keys.forEach((key, i) => {
      const n = sums.get(key);
      const size = Math.hypot(...n) || 1;
      normals.set(n.map((v) => v / size), i * 3);
    });
    primitive.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(normals).setBuffer(doc.getRoot().listBuffers()[0]));
  }
}

// ---------- Step 3: paint ----------

// Colours each point by where it is: darker back, paler belly, blotches, and darker
// creases (a point is in a crease when its neighbours stick out further than it does).
function paint(doc, recipe) {
  const { base, spots, belly, roughness, only, tailLight } = recipe.paint;
  const whole = boundsOf(allPrimitives(doc));
  const size = whole.max.map((v, i) => v - whole.min[i]);
  const unit = Math.max(...size);

  for (const primitive of allPrimitives(doc)) {
    const material = primitive.getMaterial();
    if (only && material.getName() !== only) continue;
    const position = primitive.getAttribute("POSITION");
    const normal = primitive.getAttribute("NORMAL");
    const indices = primitive.getIndices();
    const count = position.getCount();

    // Crease depth: average the neighbours, then see how far that average is above the surface.
    const sum = new Float32Array(count * 3), neighbours = new Uint16Array(count);
    const p = [], q = [], n = [];
    for (let i = 0; i < indices.getCount(); i += 3) {
      for (let o = 0; o < 3; o++) {
        const from = indices.getScalar(i + o), to = indices.getScalar(i + (o + 1) % 3);
        position.getElement(from, p); position.getElement(to, q);
        for (let k = 0; k < 3; k++) { sum[from * 3 + k] += q[k]; sum[to * 3 + k] += p[k]; }
        neighbours[from]++; neighbours[to]++;
      }
    }
    const colours = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      position.getElement(i, p); normal.getElement(i, n);
      const lift = [0, 1, 2].reduce((t, k) => t + (sum[i * 3 + k] / neighbours[i] - p[k]) * n[k], 0);
      const crease = clamp01(lift / unit * 900);
      const u = p.map((v) => v / unit * 14);
      const blotch = smooth((noise(...u) * 0.65 + noise(u[0] * 3.1, u[1] * 3.1, u[2] * 3.1) * 0.35 - 0.35) * 2.4);
      const under = smooth(-n[1] * 0.9 + 0.1);
      const shade = 1 - crease * 0.6;
      for (let k = 0; k < 3; k++) {
        let value = mix(mix(base[k], spots[k], blotch * 0.75), belly[k], under * 0.7) * shade;
        if (tailLight) value = mix(value, tailLight[k], smooth((0.045 - (p[2] - whole.min[2]) / size[2]) / 0.03));
        colours[i * 4 + k] = value;
      }
      colours[i * 4 + 3] = 1;
    }
    primitive.setAttribute("COLOR_0", doc.createAccessor().setType("VEC4").setArray(colours).setBuffer(doc.getRoot().listBuffers()[0]));
    material.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(null)
      .setMetallicFactor(0).setRoughnessFactor(roughness).setMetallicRoughnessTexture(null);
  }
}

// Some originals use odd material settings, so put those right.
function fixMaterials(doc, name, recipe) {
  for (const material of doc.getRoot().listMaterials()) {
    material.setOcclusionTexture(null);
    if (name === "goblin-shark") {
      material.setExtension("KHR_materials_specular", null).setExtension("KHR_materials_ior", null);
    }
    if (recipe.metallic !== undefined) {
      material.setMetallicFactor(recipe.metallic).setRoughnessFactor(recipe.roughness).setMetallicRoughnessTexture(null);
    }
    if (name === "anglerfish") {
      material.setMetallicFactor(0).setRoughnessFactor(0.45);
    }
    if (name === "giant-isopod") {
      material.setRoughnessFactor(0.5);
    }
    if (name === "giant-squid" && material.getName() === "eyes") {
      material.setBaseColorFactor([0.03, 0.03, 0.035, 1]).setRoughnessFactor(0.12);
    }
    if (name === "fangtooth") {
      const look = {
        bones_matSG: [[0.20, 0.14, 0.11, 1], 0.6, "OPAQUE"],
        teeth_matSG: [[0.80, 0.77, 0.66, 1], 0.3, "OPAQUE"],
        skint_matSG: [[0.30, 0.20, 0.16, 0.55], 0.5, "BLEND"],
        Eyes_mat1SG: [[0.02, 0.03, 0.04, 1], 0.08, "OPAQUE"]
      }[material.getName()];
      if (look) material.setBaseColorFactor(look[0]).setRoughnessFactor(look[1]).setAlphaMode(look[2]);
    }
    if (recipe.translucent) {
      material.getExtension("KHR_materials_unlit") && material.setExtension("KHR_materials_unlit", null);
      material.setAlphaMode("BLEND").setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(0.25)
        .setBaseColorFactor([1, 0.80, 0.93, 1])
        .setEmissiveTexture(material.getBaseColorTexture()).setEmissiveFactor([0.30, 0.14, 0.26]);
    }
  }
}

// ---------- Step 4: bones and a swimming animation ----------

// Puts a row of bones along the body. Each point of the model follows its two nearest
// bones. Then every bone rocks a little, one after another, so a wave travels down the body.
function addSwim(doc, recipe) {
  const { bones, seconds, axis, from, to, angle, waves, pulse = 0, pulseFrom = 0 } = recipe.swim;
  const k = { x: 0, y: 1, z: 2 }[recipe.along];
  const root = doc.getRoot();
  const buffer = root.listBuffers()[0];
  const scene = root.listScenes()[0];
  const { min, max } = boundsOf(allPrimitives(doc));
  const at = (t) => mix(min[k], max[k], t);   // t = 0 at one end of the body, 1 at the other

  // "from" is the end that stays still (usually the head) and "to" is the end that moves most.
  const joints = [];
  const inverse = new Float32Array(bones * 16);
  let parent = null;
  for (let i = 0; i < bones; i++) {
    const t = mix(from, to, i / (bones - 1));
    const previous = i === 0 ? 0 : at(mix(from, to, (i - 1) / (bones - 1)));
    const offset = [0, 0, 0];
    offset[k] = at(t) - previous;
    const joint = doc.createNode("bone-" + i).setTranslation(offset);
    if (parent) parent.addChild(joint);
    parent = joint;
    joints.push(joint);
    const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    matrix[12 + k] = -at(t);
    inverse.set(matrix, i * 16);
  }
  const skin = doc.createSkin("spine").setSkeleton(joints[0])
    .setInverseBindMatrices(doc.createAccessor().setType("MAT4").setArray(inverse).setBuffer(buffer));
  joints.forEach((joint) => skin.addJoint(joint));

  for (const primitive of allPrimitives(doc)) {
    const position = primitive.getAttribute("POSITION");
    const which = new Uint8Array(position.getCount() * 4);
    const howMuch = new Float32Array(position.getCount() * 4);
    const p = [];
    for (let i = 0; i < position.getCount(); i++) {
      position.getElement(i, p);
      const t = (p[k] - min[k]) / (max[k] - min[k]);
      const place = clamp01((t - from) / (to - from)) * (bones - 1);
      const near = Math.min(bones - 2, Math.floor(place));
      const share = smooth(place - near);
      which.set([near, near + 1, 0, 0], i * 4);
      howMuch.set([1 - share, share, 0, 0], i * 4);
    }
    primitive.setAttribute("JOINTS_0", doc.createAccessor().setType("VEC4").setArray(which).setBuffer(buffer));
    primitive.setAttribute("WEIGHTS_0", doc.createAccessor().setType("VEC4").setArray(howMuch).setBuffer(buffer));
  }

  const body = doc.createNode("creature").addChild(joints[0]);
  for (const node of root.listNodes()) {
    if (node.getMesh()) { node.setSkin(skin); body.addChild(node); }
  }
  scene.listChildren().forEach((child) => scene.removeChild(child));
  scene.addChild(body);

  // The animation: 24 moments, ending exactly where it began so it loops without a jump.
  const steps = 24;
  const times = new Float32Array(steps + 1).map((_, i) => i / steps * seconds);
  const input = doc.createAccessor().setType("SCALAR").setArray(times).setBuffer(buffer);
  const animation = doc.createAnimation("Swim");
  const addTrack = (joint, path, type, values) => {
    const output = doc.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer);
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation("LINEAR");
    animation.addSampler(sampler).addChannel(
      doc.createAnimationChannel().setTargetNode(joint).setTargetPath(path).setSampler(sampler));
  };
  joints.forEach((joint, i) => {
    const t = i / (bones - 1);
    const values = [];
    for (let s = 0; s <= steps; s++) {
      const phase = 2 * Math.PI * (s / steps - t * waves);
      const turn = radians(angle) * (0.12 + 0.88 * t) * Math.sin(phase) / 2;
      const quaternion = [0, 0, 0, Math.cos(turn)];
      quaternion[axis === "x" ? 0 : 1] = Math.sin(turn);
      values.push(...quaternion);
    }
    addTrack(joint, "rotation", "VEC4", values);
  });
  if (pulse) {
    // Squeezing in and out. Scaling the first bone also scales everything attached to it,
    // so the second moving bone undoes it: only the bell (or mantle) squeezes.
    const squeeze = (s) => { const w = (1 - Math.cos(2 * Math.PI * s / steps)) / 2; return Math.pow(w, 1.6); };
    const release = Math.max(1, Math.round((1 - pulseFrom) * (bones - 1)));
    const wide = [], back = [];
    for (let s = 0; s <= steps; s++) {
      const side = 1 - pulse * squeeze(s), long = 1 + pulse * 0.5 * squeeze(s);
      const scale = [side, side, side]; scale[k] = long;
      wide.push(...scale); back.push(...scale.map((v) => 1 / v));
    }
    addTrack(joints[0], "scale", "VEC3", wide);
    addTrack(joints[release], "scale", "VEC3", back);
  }
}

// ---------- Run ----------

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.encoder": await draco3d.createEncoderModule(),
  "draco3d.decoder": await draco3d.createDecoderModule()
});
await MeshoptSimplifier.ready;

async function prepare(name) {
  const recipe = RECIPES[name];
  const source = HERE + "originals/" + name + ".glb";
  if (!existsSync(source)) {
    console.log(name + ": original missing. Download it from the link in CREDITS.md and save it as tools/originals/" + name + ".glb");
    return;
  }
  const doc = await io.read(source);
  const root = doc.getRoot();

  if (recipe.keepAnimation) {
    // This model already has a skeleton, so leave it alone and put it inside a resized parent.
    await doc.transform(metalRough(), weld(), simplifyTo(doc, recipe.triangles), resample(), prune());
    root.listAnimations()[0].setName(recipe.keepAnimation);
    const scene = root.listScenes()[0];
    const holder = doc.createNode("creature");
    scene.listChildren().forEach((child) => holder.addChild(child));
    scene.addChild(holder);
    const { min, max } = getBounds(holder);
    const k = { x: 0, y: 1, z: 2 }[recipe.along];
    holder.setMatrix(rotationMatrix(recipe.turn));
    holder.setScale([1, 1, 1].map(() => recipe.length / (max[k] - min[k])));
  } else {
    // Remove helper boxes left over from the 3D scanner.
    for (const mesh of root.listMeshes()) {
      if (mesh.listPrimitives().every((p) => p.getAttribute("POSITION").getCount() < 30)) mesh.dispose();
    }
    // Bake every move, turn and resize into the points themselves.
    for (const scene of root.listScenes()) {
      const holder = doc.createNode("holder").setMatrix(rotationMatrix(recipe.turn));
      scene.listChildren().forEach((child) => holder.addChild(child));
      scene.addChild(holder);
    }
    await doc.transform(metalRough(), flatten());
    root.listNodes().forEach((node) => node.getMesh() && clearNodeTransform(node));
    for (const primitive of allPrimitives(doc)) {
      for (const extra of ["NORMAL", "TANGENT", "COLOR_0"]) primitive.setAttribute(extra, null);
    }
    await doc.transform(join({ keepNamed: false }), weld());
    await doc.transform(simplifyTo(doc, recipe.triangles), prune());
    if (recipe.unbend) unbend(doc, recipe.unbend);
    resizeAndCentre(doc, recipe);
    recomputeNormals(doc);
    fixMaterials(doc, name, recipe);
    if (recipe.paint) paint(doc, recipe);
    addSwim(doc, recipe);
  }
  if (recipe.keepAnimation) fixMaterials(doc, name, recipe);

  root.listMaterials().forEach((material) => material.setName(name + "-" + material.getName()));
  await doc.transform(
    prune(), dedup(),
    textureCompress({ encoder: sharp, targetFormat: recipe.translucent ? "png" : "jpeg", resize: [1024, 1024], quality: 82 }),
    draco({ quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeTexcoord: 12 })
  );
  mkdirSync(OUT, { recursive: true });
  await io.write(OUT + name + ".glb", doc);
  const triangles = allPrimitives(doc).reduce((t, p) => t + p.getIndices().getCount() / 3, 0);
  console.log(name.padEnd(14), Math.round(triangles) + " triangles", Math.round(statSync(OUT + name + ".glb").size / 1024) + " KB");
}

function simplifyTo(doc, target) {
  const now = allPrimitives(doc).reduce((t, p) => t + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0);
  return simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, target / now), error: 0.01 });
}

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(RECIPES)) await prepare(name);
