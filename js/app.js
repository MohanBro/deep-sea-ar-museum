// app.js runs the museum: it builds the creatures, starts the camera,
// and decides which messages the visitor sees.

// ---------- Parts of the page we need ----------

const welcomeScreen = document.querySelector("#welcome-screen");
const arScreen = document.querySelector("#ar-screen");
const scene = document.querySelector("a-scene");

const loading = document.querySelector("#loading");
const loadingText = document.querySelector("#loading-text");
const cameraError = document.querySelector("#camera-error");
const hint = document.querySelector("#hint");
const infoPanel = document.querySelector("#info-panel");

const SEARCHING_TEXT = "Point your camera at a museum card";
const PANEL_DELAY = 3000;   // how long facts stay open after the card leaves the view (ms)
const SLOW_DELAY = 20000;   // when to say that loading is taking a while (ms)

// ---------- What is happening right now ----------

let cameraReady = false;
let modelsWaiting = EXHIBITS.length;   // how many 3D models are still loading
let exhibitInView = null;              // the creature on screen, or null
let closePanelTimer = null;
let slowTimer = null;

// ---------- Build the creatures ----------

// A small helper: make an A-Frame tag and give it attributes.
function createEntity(attributes) {
  const entity = document.createElement("a-entity");
  for (const name in attributes) {
    entity.setAttribute(name, attributes[name]);
  }
  return entity;
}

// Each creature is a few tags, one inside the other:
//   target   MindAR moves this to follow the card, and hides it when the card is gone
//     floater   lifts the creature off the card, tilts it, and bobs it up and down
//       model     the GLB file
//       tap box   an invisible box around it, so small or thin creatures are easy to tap
function buildExhibit(exhibit) {
  const target = createEntity({
    "mindar-image-target": "targetIndex: " + exhibit.targetIndex
  });

  const floater = createEntity({
    position: "0 0 0.25",
    rotation: "25 0 0",   // lean towards the visitor, who usually looks down at a card
    animation: "property: position; to: 0 0.05 0.3; dur: 2200; dir: alternate; loop: true; easing: easeInOutSine"
  });

  const scale = exhibit.model.scale;
  const model = createEntity({
    "gltf-model": "url(" + exhibit.model.src + ")",
    scale: scale + " " + scale + " " + scale,
    position: exhibit.model.position,
    rotation: exhibit.model.rotation
  });
  if (exhibit.clip) {
    model.setAttribute("animation-mixer", "clip: " + exhibit.clip);
  }
  if (exhibit.sway) {
    model.setAttribute("sway", exhibit.sway);
  }
  if (exhibit.pulse) {
    // Narrower and taller, then back again.
    const squeezed = [scale * 0.88, scale * 1.06, scale * 0.88].join(" ");
    model.setAttribute("animation", "property: scale; to: " + squeezed +
      "; dur: 1100; dir: alternate; loop: true; easing: easeInOutSine");
  }

  const tapBox = createEntity({
    class: "tappable",
    geometry: "primitive: box; width: 1; height: 0.9; depth: 0.6",
    material: "transparent: true; opacity: 0; depthWrite: false"
  });

  // If a model fails, count it as finished so one bad file can't block the whole museum.
  model.addEventListener("model-loaded", modelFinished, { once: true });
  model.addEventListener("model-error", modelFinished, { once: true });
  tapBox.addEventListener("click", () => tapCreature(exhibit));
  target.addEventListener("targetFound", () => cardFound(exhibit));
  target.addEventListener("targetLost", () => cardLost(exhibit));

  floater.append(model, tapBox);
  target.append(floater);
  scene.append(target);
}

// ---------- Starting up ----------

function startMuseum() {
  welcomeScreen.hidden = true;
  arScreen.classList.add("active");
  loading.hidden = false;
  slowTimer = setTimeout(showSlowMessage, SLOW_DELAY);

  // Browsers only offer the camera on secure (https) pages.
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showCameraError(
      "This browser can't open the camera",
      "Open this page in Safari on iPhone or Chrome on Android, and check that the address starts with https."
    );
    return;
  }

  // The 3D scene may still be setting itself up, so wait for it if we have to.
  if (scene.hasLoaded) {
    startCamera();
  } else {
    scene.addEventListener("loaded", startCamera, { once: true });
  }
}

// This is the moment the phone asks for camera permission.
function startCamera() {
  scene.systems["mindar-image-system"].start();
}

function modelFinished() {
  modelsWaiting = modelsWaiting - 1;
  finishLoading();
}

// Loading is over only when both the camera and all the models are ready.
function finishLoading() {
  if (!cameraReady || modelsWaiting > 0) return;
  clearTimeout(slowTimer);
  loading.hidden = true;
  hint.hidden = false;
}

function showSlowMessage() {
  loadingText.textContent = "Still loading. If you haven't allowed the camera yet, please do. " +
    "Otherwise check your connection, then go back and try again.";
}

function showCameraError(title, text) {
  clearTimeout(slowTimer);
  loading.hidden = true;
  document.querySelector("#error-title").textContent = title;
  document.querySelector("#error-text").textContent = text;
  cameraError.hidden = false;
}

// ---------- Finding and losing cards ----------

function cardFound(exhibit) {
  exhibitInView = exhibit;
  clearTimeout(closePanelTimer);
  hint.textContent = exhibit.name + " found. Tap it for facts";
  hint.disabled = false;
}

function cardLost(exhibit) {
  // Ignore this if another card has already taken over.
  if (exhibitInView !== exhibit) return;
  exhibitInView = null;
  hint.textContent = SEARCHING_TEXT;
  hint.disabled = true;
  // Hands shake, so wait a moment before closing the facts.
  closePanelTimer = setTimeout(closePanel, PANEL_DELAY);
}

// ---------- The fact panel ----------

function tapCreature(exhibit) {
  // The tap box still exists while a creature is hidden, so check it is really in view.
  if (exhibitInView === exhibit) {
    openPanel(exhibit);
  }
}

function openPanel(exhibit) {
  document.querySelector("#info-name").textContent = exhibit.name;
  document.querySelector("#info-latin").textContent = exhibit.latin;

  const factItems = exhibit.facts.map((fact) => {
    const item = document.createElement("li");
    item.textContent = fact;
    return item;
  });
  document.querySelector("#info-facts").replaceChildren(...factItems);

  const sourceLinks = exhibit.sources.map((source) => {
    const link = document.createElement("a");
    link.href = source.url;
    link.textContent = source.label;
    link.target = "_blank";   // open in a new tab so the AR view keeps running
    link.rel = "noopener";
    return link;
  });
  document.querySelector("#info-sources").replaceChildren(...sourceLinks);

  infoPanel.hidden = false;
  hint.hidden = true;
  document.querySelector("#info-name").focus();
}

function closePanel() {
  if (infoPanel.hidden) return;
  infoPanel.hidden = true;
  hint.hidden = false;
}

// Reloading is the most reliable way to switch the camera off and start fresh.
function restart() {
  location.reload();
}

// ---------- Connect everything ----------

EXHIBITS.forEach(buildExhibit);

document.querySelector("#start-button").addEventListener("click", startMuseum);
document.querySelector("#back-button").addEventListener("click", restart);
document.querySelector("#retry-button").addEventListener("click", restart);
document.querySelector("#close-button").addEventListener("click", closePanel);
hint.addEventListener("click", () => {
  if (exhibitInView) openPanel(exhibitInView);
});

// MindAR sends these two events to the scene.
scene.addEventListener("arReady", () => {
  cameraReady = true;
  finishLoading();
});
scene.addEventListener("arError", () => {
  showCameraError(
    "We couldn't open the camera",
    "The museum needs your camera to see the cards. Allow camera access for this site in your browser settings, " +
    "close other apps that use the camera, then try again."
  );
});
