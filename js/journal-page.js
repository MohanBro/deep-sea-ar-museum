// journal-page.js shows which creatures this visitor has found.

const list = document.querySelector("#journal");
const summary = document.querySelector("#summary");
const clearButton = document.querySelector("#clear");
let sure = false;   // the clear button asks once before it deletes

function drawJournal() {
  const journal = readJournal();
  const count = countDiscoveries();
  summary.textContent = count === 0
    ? "Nothing yet. Meet a creature in 3D or open a card in AR, and it appears here."
    : count === EXHIBITS.length
      ? "You have found all eight."
      : "You have found " + count + " of " + EXHIBITS.length + ".";

  list.replaceChildren(...EXHIBITS.map((exhibit) => {
    const entry = journal[exhibit.id];
    const date = entry && new Date(entry.found).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    const how = entry && (entry.how === "card" ? "Found on its card, " : "Seen in 3D, ");
    return make("li", { class: entry ? "found" : "missing" },
      make("a", { href: entry ? "creatures/" + exhibit.id + ".html" : "explore.html?creature=" + exhibit.id },
        make("img", { src: "assets/images/" + exhibit.id + ".webp", alt: "" }),
        make("strong", {}, entry ? exhibit.name : "Not found yet"),
        make("span", { class: "quiet small" }, entry ? how + date : "Look between " + depthText(exhibit).replace("Surface", "0").replace(" to ", " and "))));
  }));
  clearButton.hidden = count === 0;
}

clearButton.addEventListener("click", () => {
  if (!sure) {
    sure = true;
    clearButton.textContent = "Tap again to clear everything";
    return;
  }
  clearJournal();
  sure = false;
  clearButton.textContent = "Clear the journal";
  drawJournal();
  summary.focus();
});

drawJournal();
