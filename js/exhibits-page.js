// exhibits-page.js builds the depth guide and the catalogue on the Exhibits page.

document.querySelector("#guide").append(buildDepthGuide());

document.querySelector("#catalogue").append(...EXHIBITS.map((exhibit) => {
  return make("li", {},
    make("a", { href: "creatures/" + exhibit.id + ".html" },
      make("span", { class: "catalogue-name" }, make("strong", {}, exhibit.name), make("i", { class: "latin" }, exhibit.latin)),
      make("span", { class: "catalogue-data" },
        make("span", {}, exhibit.kind), make("span", {}, exhibit.size.label), make("span", {}, depthText(exhibit))),
      make("img", { src: "assets/images/" + exhibit.id + ".webp", alt: "", loading: "lazy" })));
}));
