// creature.js fills in a creature's page from its entry in exhibits.js.
// The page says which creature it is:  <body data-creature="anglerfish">

const exhibit = findExhibit(document.body.dataset.creature);
const $ = (id) => document.getElementById(id);

// ---------- The label ----------

$("name").textContent = exhibit.name;
$("latin").textContent = exhibit.latin;
$("line").textContent = exhibit.line;
$("intro").textContent = exhibit.intro;
$("explore-link").href = "../explore.html?creature=" + exhibit.id;

function sourceLink(number) {
  const source = exhibit.sources[number - 1];
  return make("a", { href: source.url }, source.label);
}

$("facts").append(...exhibit.facts.map((fact) => {
  const from = make("p", { class: "small quiet" }, "Source: ", sourceLink(fact.source));
  if (fact.also) { from.append(" and ", sourceLink(fact.also)); }
  return make("li", {}, make("p", {}, fact.text), from);
}));

// ---------- Size and depth ----------

$("size-label").textContent = exhibit.size.label + ".";
$("size-source").append("Source: ", sourceLink(exhibit.size.source));
$("size").append(buildSizePicture(exhibit));

$("depth-range").textContent = depthText(exhibit);
$("depth-note").textContent = exhibit.depth.note + ".";
$("depth-source").append("Source: ", sourceLink(exhibit.depth.source));
$("depth").append(buildDepthGuide(exhibit.id));

// ---------- The archive ----------

function archivePicture(item, file, credit) {
  return make("figure", { class: item.shape || "wide" },
    make("img", { src: "../assets/images/" + file + ".webp", alt: item.alt, loading: "lazy" }),
    make("figcaption", {}, item.caption + " ", make("a", { href: item.url }, credit)));
}
$("archive").append(archivePicture(exhibit.plate, exhibit.id + "-plate", "Public domain, Wikimedia Commons"));
if (exhibit.photo) { $("archive").append(archivePicture(exhibit.photo, exhibit.id + "-photo", "NOAA, public domain")); }

// ---------- About the model ----------

$("model-note").textContent = exhibit.modelNote;
$("model-credit").append(
  "Model: ", make("a", { href: exhibit.artist.url }, exhibit.artist.title), " by " + exhibit.artist.name + ", ",
  make("a", { href: "https://creativecommons.org/licenses/by/4.0/" }, "CC BY 4.0"),
  ". What we changed: " + exhibit.artist.changes + ".");

// ---------- The next creature ----------

const next = EXHIBITS[(EXHIBITS.indexOf(exhibit) + 1) % EXHIBITS.length];
$("next").href = next.id + ".html";
$("next-name").textContent = next.name;
$("next-picture").src = "../assets/images/" + next.id + ".webp";

// ---------- The 3D model ----------

// <model-viewer> is a ready-made tag from Google. It shows a 3D file, and on phones it can
// open the phone's own AR viewer. The page shows a picture first and loads the 3D after that.
const viewer = $("viewer");
viewer.addEventListener("load", () => {
  viewer.classList.add("ready");
  recordDiscovery(exhibit.id, "explorer");
});
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { viewer.removeAttribute("autoplay"); }

// The button is only useful where the phone can open an AR viewer.
customElements.whenDefined("model-viewer").then(() => viewer.updateComplete).then(() => {
  $("room-button").hidden = !viewer.canActivateAR;
  $("room-note").hidden = !viewer.canActivateAR;
});
$("room-button").addEventListener("click", () => viewer.activateAR());

// ---------- Narration ----------

$("listen").addEventListener("click", () => {
  if ($("listen").getAttribute("aria-pressed") === "true") {
    stopNarration();
    return;
  }
  setMuted(false);   // they asked to hear it
  playNarration(exhibit.id, (text) => { $("caption").textContent = text; }, (playing) => {
    $("listen").textContent = playing ? "Stop" : "Listen";
    $("listen").setAttribute("aria-pressed", String(playing));
  });
});
