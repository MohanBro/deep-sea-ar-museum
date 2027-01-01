// explore.js runs the 3D explorer: the same scene as in AR, without a camera.
// Drag, pinch, scroll, or use the arrow keys to look around.

const scene = document.querySelector("a-scene");
const exhibitRoom = document.querySelector("#room");
const eye = document.querySelector("#eye");
const caption = document.querySelector("#caption");
const message = document.querySelector("#stage-message");
const listenButton = document.querySelector("#listen");
const choices = document.querySelector("#choices");

let current = null;      // the creature on show
let currentEntity = null;

// ---------- Looking around ----------

const EYE_HEIGHT = 0.12;   // the point we look at, just above the card
const view = { turn: 0.35, tilt: 0.62, distance: 1 };       // where the eye is now
const goal = { turn: 0.35, tilt: 0.62, distance: 1 };       // where it is going
const fingers = new Map();
let pinch = 0;

function limitView() {
  goal.tilt = Math.min(1.45, Math.max(0.16, goal.tilt));    // never under the table
  goal.distance = Math.min(1.5, Math.max(0.55, goal.distance));
}

// Slides the eye towards its goal and keeps it pointed at the creature.
AFRAME.registerComponent("look-around", {
  tick: function (now, milliseconds) {
    const share = 1 - Math.exp(-milliseconds / (lessMotion.matches ? 1 : 130));
    for (const key in view) { view[key] += (goal[key] - view[key]) * share; }
    const frame = scene.canvas;
    const narrow = Math.max(1, 1.25 / (frame.clientWidth / frame.clientHeight));   // step back on phones
    const distance = 1.75 * view.distance * Math.min(narrow, 1.9);
    const x = distance * Math.cos(view.tilt) * Math.sin(view.turn);
    const y = distance * Math.sin(view.tilt);
    const z = distance * Math.cos(view.tilt) * Math.cos(view.turn);
    this.el.object3D.position.set(x, EYE_HEIGHT + y, z);
    // Slide the picture sideways or up, so the creature is not behind the text.
    const wide = frame.clientWidth > 760;
    scene.camera.setViewOffset(
      frame.clientWidth, frame.clientHeight,
      wide ? -frame.clientWidth * 0.12 : 0, frame.clientHeight * (wide ? 0.04 : 0.1),
      frame.clientWidth, frame.clientHeight
    );
    // lookAt points the back of a camera entity at the target. So we aim at the point
    // exactly opposite, and the front faces the creature.
    this.el.object3D.lookAt(2 * x, EYE_HEIGHT + 2 * y, 2 * z);
  }
});

function connectControls() {
  const canvas = scene.canvas;
  canvas.addEventListener("pointerdown", (event) => {
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    canvas.setPointerCapture(event.pointerId);
    pinch = 0;
  });
  canvas.addEventListener("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) { return; }
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    if (fingers.size === 1) {
      goal.turn -= (event.clientX - before[0]) * 0.007;
      goal.tilt += (event.clientY - before[1]) * 0.006;
    } else {
      const [a, b] = [...fingers.values()];
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) { goal.distance *= pinch / gap; }
      pinch = gap;
    }
    limitView();
  });
  for (const name of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(name, (event) => {
      fingers.delete(event.pointerId);
      pinch = 0;
    });
  }
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    goal.distance *= 1 + event.deltaY * 0.0012;
    limitView();
  }, { passive: false });

  canvas.tabIndex = 0;   // lets the Tab key reach the 3D view
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "3D view. Arrow keys turn it, plus and minus zoom, Enter taps the creature.");
  canvas.addEventListener("keydown", (event) => {
    const keys = {
      ArrowLeft: () => { goal.turn -= 0.2; },
      ArrowRight: () => { goal.turn += 0.2; },
      ArrowUp: () => { goal.tilt += 0.12; },
      ArrowDown: () => { goal.tilt -= 0.12; },
      "+": () => { goal.distance *= 0.9; },
      "=": () => { goal.distance *= 0.9; },
      "-": () => { goal.distance *= 1.1; },
      Enter: () => { tapped(currentEntity.components["deep-sea"], true); }
    };
    if (!keys[event.key]) { return; }
    event.preventDefault();
    keys[event.key]();
    limitView();
  });
}

// ---------- The table and the card ----------

// A dark table with a pool of light on it, and the printed card around the opening.
AFRAME.registerComponent("museum-table", {
  init: function () {
    const THREE = AFRAME.THREE;
    const light = paintTexture(512, 512, (pen) => {
      const pool = pen.createRadialGradient(256, 256, 10, 256, 256, 230);
      pool.addColorStop(0, "#22343b");
      pool.addColorStop(0.35, "#121d22");
      pool.addColorStop(1, "#060b0e");
      pen.fillStyle = pool;
      pen.fillRect(0, 0, 512, 512);
    });
    light.repeat.set(1 / 8, 1 / 8);
    light.offset.set(0.5, 0.5);
    const table = makeSheet(new THREE.MeshBasicMaterial({ map: light, toneMapped: false }), 8, 8);
    table.position.z = 0.002;

    this.picture = new THREE.MeshBasicMaterial({ color: "#8d8a83", toneMapped: false });
    const card = makeSheet(this.picture, 1, 0.7);
    card.position.z = 0.004;
    this.el.object3D.add(table, card);
  },
  show: function (id) {
    new AFRAME.THREE.TextureLoader().load("assets/cards/" + id + ".jpg", (texture) => {
      texture.colorSpace = AFRAME.THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.repeat.set(1, 1 / 0.7);
      texture.offset.set(0.5, 0.5);
      this.picture.map = texture;
      this.picture.needsUpdate = true;
    });
  }
});

// ---------- Changing creature ----------

function show(id) {
  stopNarration();
  current = findExhibit(id);
  if (currentEntity) { currentEntity.remove(); }
  currentEntity = document.createElement("a-entity");
  currentEntity.setAttribute("deep-sea", { creature: id, upright: true });
  exhibitRoom.append(currentEntity);
  exhibitRoom.components["museum-table"].show(id);
  message.textContent = "Loading the " + current.name.toLowerCase() + "…";

  document.querySelector("#name").textContent = current.name;
  document.querySelector("#latin").textContent = current.latin;
  document.querySelector("#line").textContent = current.line;
  document.querySelector("#more").href = "creatures/" + id + ".html";
  document.title = current.name + " in 3D | Deep Sea AR Museum";
  for (const choice of choices.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice.dataset.id === id));
    if (choice.dataset.id === id) { choice.scrollIntoView({ block: "nearest", inline: "center" }); }
  }
  history.replaceState(null, "", "?creature=" + id);   // so the address can be shared
}

function tapped(stage, fromKeyboard) {
  if (fromKeyboard) { stage.startle(); }
  startSea();
  playBubbles();
}

for (const exhibit of EXHIBITS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = exhibit.name;
  button.dataset.id = exhibit.id;
  button.addEventListener("click", () => {
    startSea();
    show(exhibit.id);
  });
  const item = document.createElement("li");
  item.append(button);
  choices.append(item);
}

exhibitRoom.addEventListener("creature-ready", (event) => {
  if (event.detail.id !== current.id) { return; }
  message.textContent = "";
  recordDiscovery(current.id, "explorer");
});
exhibitRoom.addEventListener("creature-failed", () => {
  message.textContent = "This creature did not load. Check your connection, then choose it again.";
});

listenButton.addEventListener("click", () => {
  if (listenButton.getAttribute("aria-pressed") === "true") {
    stopNarration();
    return;
  }
  startSea();
  playNarration(current.id, (text) => { caption.textContent = text; }, (playing) => {
    listenButton.textContent = playing ? "Stop" : "Listen";
    listenButton.setAttribute("aria-pressed", String(playing));
  });
});
connectMuteButton(document.querySelector("#mute"));

function begin() {
  connectControls();
  listenForTaps(scene, (stage) => tapped(stage, false));
  const asked = new URLSearchParams(location.search).get("creature");
  show(findExhibit(asked) ? asked : "anglerfish");
}
if (scene.hasLoaded) { begin(); } else { scene.addEventListener("loaded", begin); }
