// credits-page.js lists the model artists and the old pictures, using exhibits.js.

document.querySelector("#models").append(...EXHIBITS.map((exhibit) =>
  make("li", {}, make("a", { href: exhibit.artist.url }, exhibit.artist.title), " by " + exhibit.artist.name +
    ". Shown as: " + exhibit.name.toLowerCase() + ". Changes: " + exhibit.artist.changes + ".")));

document.querySelector("#plates").append(...EXHIBITS.map((exhibit) =>
  make("li", {}, exhibit.name + ": ", make("a", { href: exhibit.plate.url }, exhibit.plate.caption))));
