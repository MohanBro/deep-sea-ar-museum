// stage.js builds the underwater scene for one creature.
// The AR page and the 3D explorer both use it, so a creature behaves the same in both.
//
// The scene is an A-Frame component. Put it on any entity like this:
//   <a-entity deep-sea="creature: anglerfish"></a-entity>
//
// Measurements are in "cards": the card is 1 wide and 0.7 tall. Z points up out of the card.
//
// How the opening in the card works:
//   1. A box of water hangs below the card.
//   2. An invisible sheet with a hole in it lies on the card. It draws no colour, but it
//      still tells the graphics card "something is here", so nothing behind it is drawn.
//   3. You can only see the water through the hole, so the card seems to open.

const HOLE = { width: 0.98, height: 0.585, y: 0.0468 };   // leaves the border and name uncovered
const WATER_DEPTH = 0.62;
const SAND_DEPTH = 0.1;        // the isopod stands on sand just below the card
const DRACO_FILES = "https://www.gstatic.com/draco/versioned/decoders/1.5.6/";
const SITE_ROOT = new URL("../", document.currentScript.src).href;

const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// ---------- Loading models ----------

const modelRequests = {};   // remembers each download, so no model is fetched twice

function loadModel(id) {
  if (!modelRequests[id]) {
    const draco = new AFRAME.THREE.DRACOLoader();   // unpacks the compressed shapes
    draco.setDecoderPath(DRACO_FILES);
    const loader = new AFRAME.THREE.GLTFLoader();
    loader.setDRACOLoader(draco);
    modelRequests[id] = loader.loadAsync(SITE_ROOT + "assets/models/" + id + ".glb");
    // If it fails, forget it, so the next try starts a new download.
    modelRequests[id].catch(() => { delete modelRequests[id]; });
  }
  return modelRequests[id];
}

// ---------- Small helpers ----------

// A number from 0 to 1 that starts fast and lands softly.
function easeOut(progress) {
  return 1 - Math.pow(1 - Math.min(progress, 1), 3);
}

function randomBetween(low, high) {
  return low + Math.random() * (high - low);
}

// Draws on a small hidden canvas and returns it as a texture.
function paintTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new AFRAME.THREE.CanvasTexture(canvas);
  texture.colorSpace = AFRAME.THREE.SRGBColorSpace;
  return texture;
}

// How much daylight reaches this animal: 1 near the surface, 0 from 1,000 metres down.
function daylightFor(exhibit) {
  const middle = (exhibit.depth.usual[0] + exhibit.depth.usual[1]) / 2;
  return Math.max(0, 1 - middle / 1000);
}

// ---------- Parts of the scene ----------

// Shiny skin needs something to reflect. This makes a tiny dark room with three
// glowing panels and turns it into a reflection map. It is never seen directly.
function makeReflections(renderer) {
  const THREE = AFRAME.THREE;
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(
    new THREE.SphereGeometry(20),
    new THREE.MeshBasicMaterial({ color: "#0a1a20", side: THREE.BackSide })
  ));
  const panels = [
    { color: "#d9f1ff", strength: 9, place: [1, 3, 8], size: [8, 5] },       // from above
    { color: "#5fb7c9", strength: 4, place: [-8, 5, 2], size: [5, 8] },      // cold, from behind
    { color: "#ffd9c0", strength: 1.2, place: [8, -5, -2], size: [5, 4] }    // warm, from the front
  ];
  for (const panel of panels) {
    const color = new THREE.Color(panel.color).multiplyScalar(panel.strength);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(panel.size[0], panel.size[1]),
      new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide })
    );
    mesh.position.set(...panel.place);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const reflections = maker.fromScene(room, 0.03).texture;
  maker.dispose();
  return reflections;
}

// A flat sheet with a hole in it, the same size as the opening in the card.
function makeSheet(material, width, height) {
  const THREE = AFRAME.THREE;
  const sheet = new THREE.Shape();
  sheet.moveTo(-width / 2, -height / 2);
  sheet.lineTo(width / 2, -height / 2);
  sheet.lineTo(width / 2, height / 2);
  sheet.lineTo(-width / 2, height / 2);
  const hole = new THREE.Path();
  const left = -HOLE.width / 2;
  const bottom = HOLE.y - HOLE.height / 2;
  hole.moveTo(left, bottom);
  hole.lineTo(left, bottom + HOLE.height);
  hole.lineTo(left + HOLE.width, bottom + HOLE.height);
  hole.lineTo(left + HOLE.width, bottom);
  sheet.holes.push(hole);
  return new THREE.Mesh(new THREE.ShapeGeometry(sheet), material);
}

// The walls of the water box: blue-green at the top, black at the bottom.
function makeWalls(depth, daylight) {
  const THREE = AFRAME.THREE;
  const top = new THREE.Color("#0b2f3a").lerp(new THREE.Color("#1d8196"), daylight);
  const bottom = new THREE.Color("#010507").lerp(new THREE.Color("#06303d"), daylight);
  const shape = new THREE.BoxGeometry(HOLE.width, HOLE.height, depth, 1, 1, 6);
  const colors = [];
  const color = new THREE.Color();
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const height = points.getZ(i) / depth + 0.5;   // 0 at the bottom, 1 at the top
    color.copy(bottom).lerp(top, height * height);
    colors.push(color.r, color.g, color.b);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  // BackSide means we only draw the inside. The box's lid faces away, so it is never drawn.
  const walls = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, transparent: true, toneMapped: false
  }));
  walls.position.set(0, HOLE.y, -depth / 2);
  return walls;
}

// The sea floor: speckled sand that the creature's shadow falls on.
function makeFloor(depth, daylight) {
  const THREE = AFRAME.THREE;
  const sand = paintTexture(256, 160, (pen, width, height) => {
    pen.fillStyle = "#6d6a5c";
    pen.fillRect(0, 0, width, height);
    for (let i = 0; i < 5200; i++) {
      const shade = Math.round(randomBetween(60, 150));
      pen.fillStyle = "rgba(" + shade + "," + (shade - 4) + "," + (shade - 18) + ",0.45)";
      const grain = randomBetween(0.6, 2.2);
      pen.fillRect(Math.random() * width, Math.random() * height, grain, grain);
    }
  });
  const shape = new THREE.PlaneGeometry(HOLE.width, HOLE.height, 36, 22);
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {   // low dunes
    const x = points.getX(i);
    const y = points.getY(i);
    points.setZ(i, 0.012 * Math.sin(x * 17 + y * 6) + 0.008 * Math.sin(y * 31 - x * 9));
  }
  shape.computeVertexNormals();
  const tint = new THREE.Color("#5b7f86").lerp(new THREE.Color("#8fc3c9"), daylight);
  const floor = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({
    map: sand, color: tint, roughness: 1, envMapIntensity: 0.3, transparent: true
  }));
  floor.position.set(0, HOLE.y, -depth + 0.02);
  floor.receiveShadow = true;
  return floor;
}

// Moving nets of light on the sand, like the ones at the bottom of a pool.
// This is a small program that runs on the graphics card, once for every pixel.
function makeRipples(depth, daylight) {
  const THREE = AFRAME.THREE;
  const ripples = new THREE.Mesh(
    new THREE.PlaneGeometry(HOLE.width, HOLE.height),
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, strength: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader:
        "varying vec2 place;" +
        "void main() {" +
        "  place = position.xy;" +
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);" +
        "}",
      fragmentShader:
        "varying vec2 place; uniform float time; uniform float strength;" +
        "void main() {" +
        "  vec2 p = place * 15.0; vec2 q = p; float light = 0.0;" +
        "  for (int i = 1; i < 4; i++) {" +                 // three waves, each bent by the last
        "    float n = float(i);" +
        "    q = p + vec2(cos(time / n + q.x) + sin(time / n - q.y), sin(time / n - q.y) + cos(time / n + q.x));" +
        "    light += 1.0 / length(vec2(p.x / (sin(q.x + time) * 9.0), p.y / (cos(q.y + time) * 9.0)) + 0.35);" +
        "  }" +
        "  light = pow(clamp(light / 9.0, 0.0, 1.0), 2.2);" +
        "  vec2 edge = smoothstep(vec2(0.0), vec2(0.12), vec2(" + (HOLE.width / 2).toFixed(3) + ", " + (HOLE.height / 2).toFixed(3) + ") - abs(place));" +
        "  gl_FragColor = vec4(vec3(0.45, 0.85, 0.9) * light * strength * edge.x * edge.y, 1.0);" +
        "}"
    })
  );
  ripples.userData.strength = 0.1 + 0.6 * daylight;
  ripples.position.set(0, HOLE.y, -depth + 0.045);
  return ripples;
}

// Soft beams of light that reach down into the water. Deeper animals get fainter ones.
function makeBeams(depth, daylight) {
  const THREE = AFRAME.THREE;
  const picture = paintTexture(64, 128, (pen, width, height) => {
    const across = pen.createLinearGradient(0, 0, width, 0);
    across.addColorStop(0, "#000");
    across.addColorStop(0.5, "#fff");
    across.addColorStop(1, "#000");
    pen.fillStyle = across;
    pen.fillRect(0, 0, width, height);
    const down = pen.createLinearGradient(0, 0, 0, height);
    down.addColorStop(0, "rgba(0,0,0,1)");
    down.addColorStop(0.3, "rgba(0,0,0,0)");
    down.addColorStop(1, "rgba(0,0,0,1)");
    pen.fillStyle = down;
    pen.fillRect(0, 0, width, height);
  });
  const beams = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(randomBetween(0.1, 0.22), depth),
      new THREE.MeshBasicMaterial({
        map: picture, color: "#7fd6e2", transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
      })
    );
    beam.rotation.set(Math.PI / 2, randomBetween(-0.5, 0.5), 0);   // stand it up
    beam.position.set(-0.36 + i * 0.18, HOLE.y + randomBetween(-0.16, 0.2), -depth / 2);
    beam.userData = { strength: 0.05 + 0.28 * daylight, offset: i * 1.7 };
    beams.add(beam);
  }
  return beams;
}

// "Marine snow": specks that drift down from the water above.
function makeSnow(depth) {
  const THREE = AFRAME.THREE;
  const amount = 130;
  const places = new Float32Array(amount * 3);
  for (let i = 0; i < amount; i++) {
    places[i * 3] = randomBetween(-0.48, 0.48);
    places[i * 3 + 1] = HOLE.y + randomBetween(-0.28, 0.28);
    places[i * 3 + 2] = randomBetween(-depth, 0.5);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(places, 3));
  const dot = paintTexture(32, 32, (pen) => {
    const glow = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 32, 32);
  });
  const snow = new THREE.Points(shape, new THREE.PointsMaterial({
    map: dot, color: "#cfe6e6", transparent: true, opacity: 0, depthWrite: false, toneMapped: false
  }));
  snow.frustumCulled = false;
  return snow;
}

// Bubbles wait, unseen, until the creature is startled.
function makeBubbles() {
  const THREE = AFRAME.THREE;
  const amount = 26;
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshStandardMaterial({
      color: "#dff6ff", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.42, envMapIntensity: 1.6
    }),
    amount
  );
  bubbles.frustumCulled = false;
  bubbles.userData.list = [];
  for (let i = 0; i < amount; i++) {
    bubbles.userData.list.push({ age: 99, life: 1, x: 0, y: 0, z: 0, size: 0, wobble: Math.random() * 6 });
  }
  return bubbles;
}

// ---------- How each creature moves ----------

// Every style gets the time and returns where the creature is, and how it is turned.
//   along, across, up   its place, where "up" is away from the sea floor
//   heading             which way it faces, in radians. 0 is towards the visitor
//   bank, pitch         leaning into a turn, and nose up or down
const MOTIONS = {
  // Fish follow a lazy figure of eight. They turn towards the visitor and lean into each turn.
  swim(time) {
    const t = time * 0.3;
    const along = 0.22 * Math.sin(t);
    const across = -0.06 * Math.sin(2 * t);
    const speedAlong = 0.22 * Math.cos(t);       // how fast "along" and "across" are changing:
    const speedAcross = -0.12 * Math.cos(2 * t); // together they give the direction of travel
    return {
      along: along,
      across: across,
      up: 0.035 * Math.sin(time * 0.53),
      heading: Math.atan2(speedAlong, speedAcross),
      bank: 0.22 * Math.sin(t) * Math.cos(t),
      pitch: 0.07 * Math.cos(time * 0.53)
    };
  },
  // Jellyfish and nautiluses rise with each push, then sink a little.
  drift(time) {
    return {
      along: 0.1 * Math.sin(time * 0.21),
      across: 0.05 * Math.sin(time * 0.17 + 1),
      up: 0.07 * Math.sin(time * 0.45) + 0.015 * Math.sin(time * 2.1),
      heading: 1.15 + 0.5 * Math.sin(time * 0.19),
      bank: 0.1 * Math.sin(time * 0.37),
      pitch: 0.08 * Math.sin(time * 0.45 + 0.6)
    };
  },
  // The isopod walks in a slow curve, and stops now and then.
  crawl(time) {
    const t = 0.16 * time + 0.14 * Math.sin(time * 0.5);
    return {
      along: 0.11 * Math.sin(t),
      across: 0.05 * Math.cos(t),
      up: 0,
      heading: 1.25 + 0.5 * Math.sin(t + 0.8),
      bank: 0,
      pitch: 0.012 * Math.sin(time * 3)
    };
  }
};

// ---------- The A-Frame component ----------

AFRAME.registerComponent("deep-sea", {
  schema: {
    creature: { type: "string" },
    upright: { default: false },   // true when we know the card lies flat (in the explorer)
    playing: { default: true }     // false keeps the scene hidden and still
  },

  init: function () {
    const THREE = AFRAME.THREE;
    const exhibit = findExhibit(this.data.creature);
    const crawls = exhibit.motion.style === "crawl";
    const daylight = daylightFor(exhibit);
    const depth = crawls ? SAND_DEPTH : WATER_DEPTH;

    this.exhibit = exhibit;
    this.depth = depth;
    this.clock = 3;                    // start where the animal is turning to face the visitor
    this.age = 0;                      // seconds since the card was found
    this.hurry = 0;                    // jumps to 1 when startled, then fades
    this.cardSize = 0;                 // how big one card is in the 3D world
    this.mixer = null;

    const root = new THREE.Group();
    this.root = root;
    this.el.object3D.add(root);

    // The sheet that hides everything below the card, except through the hole.
    const hider = makeSheet(new THREE.MeshBasicMaterial({ colorWrite: false }), 8, 8);
    hider.renderOrder = -10;   // must be drawn before anything else
    // The same sheet again, this time showing only the shadow that falls on the table.
    const shadowCatcher = makeSheet(new THREE.ShadowMaterial({ opacity: 0.3 }), 8, 8);
    shadowCatcher.position.z = 0.006;
    shadowCatcher.receiveShadow = true;

    this.walls = makeWalls(depth, daylight);
    this.floor = makeFloor(depth, daylight);
    this.ripples = makeRipples(depth, daylight);
    this.beams = makeBeams(depth, daylight);
    this.snow = makeSnow(depth);
    this.bubbles = makeBubbles();
    root.add(hider, shadowCatcher, this.walls, this.floor, this.ripples, this.beams, this.snow, this.bubbles);

    this.addLights(root, exhibit.motion.brightness || 1);

    // Three boxes inside each other, so each one has a single job:
    //   tank      decides which way is up
    //   swimmer   moves and turns
    //   model     the animal, added when its file has loaded
    this.tank = new THREE.Group();
    // A card on a table is seen from above, a card on a wall from the front.
    // Leaning halfway looks right for both. The isopod must stand on its sand.
    this.tank.rotation.x = crawls || this.data.upright ? Math.PI / 2 : THREE.MathUtils.degToRad(52);
    this.swimmer = new THREE.Group();
    this.swimmer.rotation.order = "YXZ";   // turn first, then nose up or down, then lean
    this.tank.add(this.swimmer);
    root.add(this.tank);

    if (!this.el.sceneEl.object3D.environment) {
      this.el.sceneEl.object3D.environment = makeReflections(this.el.sceneEl.renderer);
    }
    root.visible = this.data.playing;
    if (this.data.playing) { this.load(); }
  },

  // When "playing" is switched on or off.
  update: function (before) {
    if (before.playing === undefined || before.playing === this.data.playing) { return; }
    this.root.visible = this.data.playing;
    if (this.data.playing) {
      this.age = 0;   // play the opening again
      this.clock = 3;
      this.load();
    }
  },

  addLights: function (root, brightness) {
    const THREE = AFRAME.THREE;
    const lights = [
      { color: "#eaf7ff", strength: 1, place: [0.5, 0.5, 2], shadow: true },   // main light, above
      { color: "#4fb3c8", strength: 0.75, place: [-1.4, 1.2, 0.4] },            // cold light, behind
      { color: "#ffd2b8", strength: 0.3, place: [0.9, -1.6, 0.6] }             // warm light, in front
    ];
    for (const light of lights) {
      const lamp = new THREE.DirectionalLight(light.color, light.strength * brightness);
      lamp.position.set(...light.place);
      root.add(lamp, lamp.target);
      if (light.shadow) {
        lamp.castShadow = true;
        lamp.shadow.mapSize.set(512, 512);
        lamp.shadow.bias = -0.002;
        lamp.shadow.radius = 5;   // blurs the edge, so the shadow looks soft
        this.sun = lamp;
      }
    }
  },

  load: function () {
    if (this.loading) { return; }
    this.loading = true;
    loadModel(this.exhibit.id).then((file) => this.addModel(file)).catch((error) => {
      this.loading = false;
      console.warn("Could not load the " + this.exhibit.name, error);
      this.el.emit("creature-failed", { id: this.exhibit.id });
    });
  },

  addModel: function (file) {
    const THREE = AFRAME.THREE;
    const model = file.scene;
    model.updateMatrixWorld(true);   // the bones must be in place before we measure it
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const scale = this.exhibit.motion.size / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(scale);
    size.multiplyScalar(scale);

    this.materials = [];
    model.traverse((part) => {
      if (!part.isMesh) { return; }
      part.castShadow = true;
      part.frustumCulled = false;   // swimming can move it outside its saved outline
      part.material.envMapIntensity = 0.6 * (this.exhibit.motion.brightness || 1);
      this.materials.push(part.material);
    });

    // An invisible box around the animal, so that thin creatures are easy to tap.
    this.tapBox = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(size.x, 0.25), Math.max(size.y, 0.25), Math.max(size.z, 0.25)),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.swimmer.add(model, this.tapBox);
    this.height = size.y;

    this.mixer = new THREE.AnimationMixer(model);
    this.mixer.clipAction(file.animations[0]).play();
    this.age = 0;
    this.el.emit("creature-ready", { id: this.exhibit.id });
  },

  // Called when the visitor taps the creature.
  startle: function () {
    this.hurry = 1;
    const nose = new AFRAME.THREE.Vector3(0, 0, this.exhibit.motion.size * 0.35);
    this.root.worldToLocal(this.swimmer.localToWorld(nose));
    for (const bubble of this.bubbles.userData.list) {
      bubble.age = randomBetween(-0.7, 0);   // below zero means "not yet"
      bubble.life = randomBetween(1.1, 2.1);
      bubble.size = randomBetween(0.005, 0.017);
      bubble.x = nose.x + randomBetween(-0.06, 0.06);
      bubble.y = nose.y + randomBetween(-0.06, 0.06);
      bubble.z = nose.z + randomBetween(-0.03, 0.03);
    }
  },

  // MindAR makes the card hundreds of units wide, and the explorer makes it 1 unit wide.
  // Shadows and specks do not resize by themselves, so we adjust them here.
  fitToCard: function () {
    const size = this.root.getWorldScale(new AFRAME.THREE.Vector3()).x;
    if (Math.abs(size - this.cardSize) < size * 0.01) { return; }
    this.cardSize = size;
    const view = this.sun.shadow.camera;
    view.left = view.bottom = -0.9 * size;
    view.right = view.top = 0.9 * size;
    view.near = 0.5 * size;
    view.far = 4 * size;
    view.updateProjectionMatrix();
    this.snow.material.size = 0.011 * size;
  },

  // A-Frame calls this about 60 times a second. Times arrive in milliseconds.
  tick: function (now, milliseconds) {
    if (!this.root.visible) { return; }
    const step = Math.min(milliseconds, 100) / 1000;
    const calm = lessMotion.matches;
    this.age += step;
    this.hurry = Math.max(0, this.hurry - step * 0.75);
    this.clock += step * (calm ? 0.35 : 1) * (1 + (calm ? 0 : 5) * this.hurry * this.hurry);
    this.fitToCard();
    this.moveWater(step, calm);
    this.moveBubbles(step);
    if (!this.mixer) { return; }

    this.mixer.update(step * (calm ? 0.35 : 1) * (1 + 2 * this.hurry));
    this.moveCreature(calm);

    // A startled jellyfish lights up. That is what real mauve stingers do.
    if (this.exhibit.motion.glow) {
      for (const material of this.materials) {
        material.emissive.set(this.exhibit.motion.glow);
        material.emissiveIntensity = 0.08 + 1.5 * this.hurry * this.hurry;
      }
    }
  },

  moveCreature: function (calm) {
    const motion = this.exhibit.motion;
    const place = MOTIONS[motion.style](this.clock);
    const reach = calm ? 0.3 : 1;
    // It comes up from the deep when the card opens, growing as it gets nearer.
    const rise = calm ? 1 : easeOut(this.age / 2.4);
    const crawls = motion.style === "crawl";
    const restingHeight = crawls ? this.height / 2 - this.depth + 0.02 : motion.height || 0.24;
    const height = crawls ? restingHeight : restingHeight - (1 - rise) * 0.75;

    // The tank is tilted, so first find the middle of the scene on the card,
    // then add the swimming movement inside the tilted tank.
    this.tank.position.set(0, HOLE.y, height);
    this.swimmer.position.set(place.along * reach, place.up * reach + 0.1 * this.hurry * (crawls ? 0 : 1), place.across * reach);
    this.swimmer.rotation.set(
      place.pitch,
      (calm ? 1.2 : place.heading) + (motion.backwards ? Math.PI : 0),
      place.bank
    );
    this.swimmer.scale.setScalar(0.25 + 0.75 * rise);
  },

  moveWater: function (step, calm) {
    const open = easeOut(this.age / 1.1);
    const pace = calm ? 0 : 1;
    this.walls.material.opacity = open;
    this.floor.material.opacity = open;
    this.ripples.material.uniforms.time.value += step * 0.7 * pace;
    this.ripples.material.uniforms.strength.value = this.ripples.userData.strength * open;
    for (const beam of this.beams.children) {
      const sway = Math.sin(this.clock * 0.35 + beam.userData.offset);
      beam.material.opacity = beam.userData.strength * open * (0.7 + 0.3 * sway);
    }

    this.snow.material.opacity = 0.55 * open;
    const places = this.snow.geometry.attributes.position;
    for (let i = 0; i < places.count; i++) {
      let z = places.getZ(i) - step * pace * (0.012 + 0.01 * (i % 3));
      if (z < -this.depth) { z = 0.5; }
      places.setZ(i, z);
      places.setX(i, places.getX(i) + step * pace * 0.006 * Math.sin(this.clock * 0.4 + i));
    }
    places.needsUpdate = true;
  },

  moveBubbles: function (step) {
    const place = new AFRAME.THREE.Object3D();
    this.bubbles.userData.list.forEach((bubble, index) => {
      bubble.age += step;
      const alive = bubble.age > 0 && bubble.age < bubble.life;
      const share = alive ? bubble.age / bubble.life : 0;
      place.position.set(
        bubble.x + 0.014 * Math.sin(bubble.wobble + bubble.age * 7),
        bubble.y + 0.2 * share,
        bubble.z + 0.34 * share
      );
      // Grow quickly at the start, shrink away at the end.
      place.scale.setScalar(alive ? bubble.size * Math.min(1, share * 8, (1 - share) * 6) : 0);
      place.updateMatrix();
      this.bubbles.setMatrixAt(index, place.matrix);
    });
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
});

// ---------- Tapping ----------

// Calls onTap(component) when the visitor taps one of the creatures.
// A finger that slides is turning the view, so it does not count as a tap.
function listenForTaps(scene, onTap) {
  const canvas = scene.canvas;
  const aim = new AFRAME.THREE.Raycaster();   // an invisible line from the eye through the finger
  let start = null;
  canvas.addEventListener("pointerdown", (event) => { start = [event.clientX, event.clientY]; });
  canvas.addEventListener("click", (event) => {
    if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 12) { return; }
    const frame = canvas.getBoundingClientRect();
    const point = new AFRAME.THREE.Vector2(
      ((event.clientX - frame.left) / frame.width) * 2 - 1,
      1 - ((event.clientY - frame.top) / frame.height) * 2
    );
    aim.setFromCamera(point, scene.camera);
    for (const entity of scene.querySelectorAll("[deep-sea]")) {
      const stage = entity.components["deep-sea"];
      const seen = stage.root.visible && stage.el.object3D.visible && stage.el.object3D.parent.visible;
      if (seen && stage.tapBox && aim.intersectObject(stage.tapBox).length) {
        stage.startle();
        onTap(stage);
        return;
      }
    }
  });
}
