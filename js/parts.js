// parts.js builds pieces that more than one page uses: the depth guide and the size picture.

const PAGE_ROOT = new URL("../", document.currentScript.src).href;

// Makes an HTML element in one line.
//   make("a", { href: "index.html" }, "Home")
function make(tag, attributes, ...children) {
  const element = document.createElement(tag);
  for (const name in attributes) { element.setAttribute(name, attributes[name]); }
  element.append(...children);
  return element;
}

// ---------- The depth guide ----------

// Light zones, from the US National Ocean Service:
// https://oceanservice.noaa.gov/facts/light_travel.html
const ZONES = [
  { name: "Sunlight", top: 0, bottom: 200 },
  { name: "Twilight", top: 200, bottom: 1000 },
  { name: "Midnight", top: 1000, bottom: 4000 }
];
const DEEPEST = 4000;

// A chart of the sea from the surface to 4,000 m, drawn to scale.
// Each creature gets a bar from the top to the bottom of its usual range.
//   chosen   an id: that creature is highlighted. Leave it out to treat all the same
function buildDepthGuide(chosen) {
  const percent = (metres) => (metres / DEEPEST) * 100 + "%";
  const guide = make("div", { class: "depth-guide" });

  for (const zone of ZONES) {
    const band = make("div", { class: "zone" }, make("span", {}, zone.name));
    band.style.top = percent(zone.top);
    band.style.height = percent(zone.bottom - zone.top);
    guide.append(band);
  }
  for (const metres of [0, 1000, 2000, 3000, 4000]) {
    const mark = make("span", { class: "depth-mark" }, metres ? formatNumber(metres) + " m" : "0");
    mark.style.top = percent(metres);
    guide.append(mark);
  }

  const bars = make("ul", { class: "depth-bars" });
  for (const exhibit of EXHIBITS) {
    const [top, bottom] = exhibit.depth.usual;
    const link = make("a", { href: PAGE_ROOT + "creatures/" + exhibit.id + ".html" },
      make("span", { class: "depth-name" }, exhibit.name),
      make("span", { class: "unseen" }, ", " + depthText(exhibit)));
    link.style.top = percent(top);
    link.style.height = percent(bottom - top);
    if (exhibit.id === chosen) { link.setAttribute("aria-current", "page"); }
    bars.append(make("li", chosen && exhibit.id !== chosen ? { class: "faint" } : {}, link));
  }
  guide.append(bars);
  return guide;
}

// ---------- The size picture ----------

const PERSON = 1.7;   // metres tall

// Shows the creature next to a person, both drawn to the same scale.
// For small animals we move closer and show only the top half of the person.
function buildSizePicture(exhibit) {
  const small = exhibit.size.metres < 0.7;
  const view = small ? 1.02 : Math.max(2.1, exhibit.size.metres * 0.52);   // metres from top to bottom
  const widest = small ? 1.5 : exhibit.size.metres + 1.6; // and from side to side
  const picture = make("div", {
    class: small ? "size-picture close" : "size-picture",
    role: "img",
    "aria-label": exhibit.name + " next to a person " + PERSON + " metres tall. " + exhibit.size.label + "."
  });
  picture.style.aspectRatio = widest + " / " + view;

  const person = make("img", { class: "person", src: PAGE_ROOT + "assets/images/human.svg", alt: "" });
  person.style.height = (PERSON / view) * 100 + "%";
  const animal = make("img", { class: "animal", src: PAGE_ROOT + "assets/images/" + exhibit.id + "-side.webp", alt: "", loading: "lazy" });
  const across = (exhibit.size.metres / widest) * 100 + "%";
  if (exhibit.id === "jellyfish") {   // the only one measured from top to bottom
    animal.style.height = (exhibit.size.metres / view) * 100 + "%";
  } else {
    animal.style.width = across;
  }
  picture.append(person, animal);

  // A ruler, so the scale can be read as well as seen.
  const length = small ? 0.1 : 1;
  const ruler = make("span", { class: "ruler" }, small ? "10 cm" : "1 m");
  ruler.style.width = (length / widest) * 100 + "%";
  picture.append(ruler);
  return picture;
}
