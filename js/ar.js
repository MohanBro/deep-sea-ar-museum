// ar.js runs the AR page: it starts the camera, reacts when a card is found or lost,
// and handles the facts, the narration and the photos.

const $ = (id) => document.getElementById(id);   // a short way to find one element

const scene = document.querySelector("a-scene");
const SEARCHING = "Point your camera at a museum card";
const LOST_DELAY = 3000;    // hands shake, so wait this long before tidying up (ms)
const SLOW_DELAY = 20000;   // when to admit that loading is taking a while (ms)

let inView = null;      // the creature on screen right now, or null
let lostTimer = null;
let slowTimer = null;
let foundTimer = null;
let photoFile = null;

// ---------- One target for each card ----------

for (const exhibit of EXHIBITS) {
  const target = document.createElement("a-entity");
  target.setAttribute("mindar-image-target", "targetIndex: " + exhibit.card);
  const water = document.createElement("a-entity");
  water.setAttribute("deep-sea", { creature: exhibit.id, playing: false });
  target.append(water);
  scene.append(target);

  target.addEventListener("targetFound", () => cardFound(exhibit, water));
  target.addEventListener("targetLost", () => cardLost(exhibit, water));
  water.addEventListener("creature-ready", () => { if (inView === exhibit) { creatureArrived(exhibit); } });
  water.addEventListener("creature-failed", () => {
    if (inView === exhibit) { $("hint").textContent = "This creature did not load. Check your connection, then look away and back."; }
  });
}

// ---------- Starting the camera ----------

function start() {
  startSea();   // sound is only allowed after a tap, and this is one
  $("ar").classList.add("active");
  $("main").inert = true;   // the page behind can no longer be reached with the keyboard
  slowTimer = setTimeout(() => {
    $("loading-text").textContent = "Still loading. If you have not allowed the camera yet, please do. " +
      "Otherwise check your connection, then try again.";
  }, SLOW_DELAY);

  // Browsers only offer the camera on secure (https) pages.
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showProblem("This browser cannot open the camera",
      "Use Safari on iPhone or Chrome on Android, and check that the address starts with https.");
    return;
  }
  const begin = () => scene.systems["mindar-image-system"].start();   // the phone asks for permission here
  if (scene.hasLoaded) { begin(); } else { scene.addEventListener("loaded", begin, { once: true }); }
}

scene.addEventListener("arReady", () => {
  clearTimeout(slowTimer);
  $("loading").hidden = true;
  $("controls").hidden = false;
  $("hint").textContent = SEARCHING;
  listenForTaps(scene, (stage) => {
    playBubbles();
    showHint(stage.exhibit, stage.exhibit.line);
  });
  fetchQuietly();
});

scene.addEventListener("arError", () => {
  showProblem("The camera did not open",
    "Allow camera access for this site in your browser settings, close other apps that use the camera, then try again.");
});

function showProblem(title, text) {
  clearTimeout(slowTimer);
  $("loading").hidden = true;
  $("problem-title").textContent = title;
  $("problem-text").textContent = text;
  $("problem").hidden = false;
}

// While the visitor looks for a card, download the models one at a time,
// so creatures appear faster. Skipped if the phone asks to save data.
async function fetchQuietly() {
  if (navigator.connection && navigator.connection.saveData) { return; }
  for (const exhibit of EXHIBITS) {
    try { await loadModel(exhibit.id); } catch (error) { return; }
  }
}

// ---------- Finding and losing cards ----------

function cardFound(exhibit, water) {
  clearTimeout(lostTimer);
  if (inView && inView !== exhibit) { leaveCreature(); }
  inView = exhibit;
  water.setAttribute("deep-sea", "playing", true);
  if (water.components["deep-sea"].mixer) {
    creatureArrived(exhibit);
  } else {
    $("hint").textContent = "Something is coming up…";
  }
}

function showHint(exhibit, text) {
  const name = document.createElement("strong");
  name.textContent = exhibit.name;
  $("hint").replaceChildren(name, text);
}

function creatureArrived(exhibit) {
  showHint(exhibit, "Tap it to see how it reacts");
  $("creature-buttons").hidden = false;

  if (recordDiscovery(exhibit.id, "card")) {
    $("found").textContent = "New in your journal: " + countDiscoveries() + " of " + EXHIBITS.length;
    $("found").hidden = false;
    clearTimeout(foundTimer);
    foundTimer = setTimeout(() => { $("found").hidden = true; }, 4000);
  }
}

function cardLost(exhibit, water) {
  if (inView !== exhibit) {
    water.setAttribute("deep-sea", "playing", false);   // another card has already taken over
    return;
  }
  clearTimeout(lostTimer);
  lostTimer = setTimeout(() => {
    water.setAttribute("deep-sea", "playing", false);
    inView = null;
    leaveCreature();
    $("hint").textContent = SEARCHING;
  }, LOST_DELAY);
}

// Puts away everything that belongs to the last creature.
function leaveCreature() {
  stopNarration();
  closeFacts();
  $("creature-buttons").hidden = true;
}

// ---------- Facts and narration ----------

function openFacts(exhibit) {
  $("panel-name").textContent = exhibit.name;
  $("panel-latin").textContent = exhibit.latin;
  $("panel-facts").replaceChildren(...exhibit.facts.slice(0, 3).map((fact) => {
    const item = document.createElement("li");
    item.textContent = fact.text;
    return item;
  }));
  $("panel-more").href = "creatures/" + exhibit.id + ".html";
  $("panel").hidden = false;
  $("panel").scrollTop = 0;
  $("panel-name").focus();
}

function closeFacts() {
  if ($("panel").hidden) { return; }
  const hadFocus = $("panel").contains(document.activeElement);
  $("panel").hidden = true;
  if (hadFocus) { $("facts-button").focus(); }
}

$("listen").addEventListener("click", () => {
  if ($("listen").getAttribute("aria-pressed") === "true") {
    stopNarration();
    return;
  }
  playNarration(inView.id, (text) => { $("caption").textContent = text; }, (playing) => {
    $("listen").textContent = playing ? "Stop" : "Listen";
    $("listen").setAttribute("aria-pressed", String(playing));
  });
});

// ---------- Photos ----------

// The camera picture and the 3D scene are two layers. A photo needs both on one canvas.
function takePhoto() {
  const video = document.querySelector("#ar video");
  const view = $("ar").getBoundingClientRect();
  const sharpness = Math.min(2, window.devicePixelRatio || 1);
  const picture = document.createElement("canvas");
  picture.width = Math.round(view.width * sharpness);
  picture.height = Math.round(view.height * sharpness);
  const pen = picture.getContext("2d");

  // Draw the scene once more. The browser wipes the 3D canvas soon after each frame,
  // so we must copy it straight away.
  scene.renderer.render(scene.object3D, scene.camera);
  for (const layer of [video, scene.canvas]) {
    const box = layer.getBoundingClientRect();   // where this layer sits on the screen
    pen.drawImage(layer, (box.left - view.left) * sharpness, (box.top - view.top) * sharpness,
      box.width * sharpness, box.height * sharpness);
  }

  // A small label, like the ones in a museum.
  const size = Math.round(15 * sharpness);
  const text = (inView ? inView.name + ", " : "") + "Deep Sea AR Museum";
  pen.font = "600 " + size + "px 'Libre Franklin', sans-serif";
  pen.fillStyle = "#060b0e";
  pen.fillRect(0, picture.height - size * 2.4, pen.measureText(text).width + size * 2, size * 2.4);
  pen.fillStyle = "#efe7d6";
  pen.fillText(text, size, picture.height - size * 0.85);

  picture.toBlob((blob) => {
    const name = (inView ? inView.id : "deep-sea") + ".jpg";
    photoFile = new File([blob], name, { type: "image/jpeg" });
    const address = URL.createObjectURL(photoFile);
    $("photo").src = address;
    $("photo-save").href = address;
    $("photo-save").download = name;
    // Phones can share a picture straight to other apps. Most computers only download.
    $("photo-share").hidden = !(navigator.canShare && navigator.canShare({ files: [photoFile] }));
    $("photo-dialog").showModal();
  }, "image/jpeg", 0.92);
}

$("photo-share").addEventListener("click", () => {
  navigator.share({ files: [photoFile] }).catch(() => { /* the visitor closed the share menu */ });
});
$("photo-close").addEventListener("click", () => $("photo-dialog").close());
$("photo-dialog").addEventListener("close", () => URL.revokeObjectURL($("photo").src));

// ---------- Connect the buttons ----------

$("start").addEventListener("click", start);
$("photo-button").addEventListener("click", takePhoto);
$("facts-button").addEventListener("click", () => openFacts(inView));
$("panel-close").addEventListener("click", closeFacts);
connectMuteButton($("mute"));
// Reloading is the most reliable way to switch the camera off and start fresh.
$("back").addEventListener("click", () => location.reload());
$("retry").addEventListener("click", () => location.reload());
