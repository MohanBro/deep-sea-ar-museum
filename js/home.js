// home.js runs the descent on the home page: eight animals, shallowest first,
// with a gauge that counts the metres as you scroll.

const descent = document.querySelector("#descent");
const gauge = document.querySelector("#gauge");
const gaugeNumber = document.querySelector("#gauge-number");
const gaugeZone = document.querySelector("#gauge-zone");

// ---------- Build one stop for each animal ----------

const stops = EXHIBITS.map((exhibit) => {
  const link = make("a", { href: "creatures/" + exhibit.id + ".html" }, exhibit.name);
  const stop = make("article", { class: "stop " + exhibit.id },
    make("img", { src: "assets/images/" + exhibit.id + ".webp", alt: "", loading: "lazy" }),
    make("div", { class: "stop-text" },
      make("h2", {}, link),
      make("p", {}, exhibit.line),
      make("p", { class: "quiet small" }, depthText(exhibit))));
  descent.append(stop);
  return { element: stop, depth: exhibit.depth.usual[1] };
});

// ---------- The gauge ----------

// Each stop has a depth. Between two stops we blend from one depth to the next,
// so the number moves smoothly while you scroll.
function updateGauge() {
  const eye = window.innerHeight * 0.5;   // the middle of the screen is "where you are"
  const box = descent.getBoundingClientRect();
  gauge.classList.toggle("visible", box.top < eye && box.bottom > eye);

  let depth = 0;
  let above = { place: box.top, depth: 0 };
  for (const stop of stops) {
    const frame = stop.element.getBoundingClientRect();
    const here = { place: frame.top + frame.height / 2, depth: stop.depth };
    if (here.place > eye) {
      const share = Math.max(0, (eye - above.place) / (here.place - above.place));
      depth = above.depth + (here.depth - above.depth) * share;
      break;
    }
    above = here;
    depth = here.depth;
  }

  gaugeNumber.textContent = formatNumber(Math.round(depth / 10) * 10) + " m";
  const zone = ZONES.find((item) => depth <= item.bottom) || ZONES[ZONES.length - 1];
  gaugeZone.textContent = zone.name;
}

// Scrolling fires very often. Waiting for the next frame keeps it smooth.
let waiting = false;
function requestUpdate() {
  if (waiting) { return; }
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    updateGauge();
  });
}
window.addEventListener("scroll", requestUpdate, { passive: true });
window.addEventListener("resize", requestUpdate);
updateGauge();
