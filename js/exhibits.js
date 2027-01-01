// exhibits.js is the museum's collection: one entry per creature.
// To add a creature, add an entry here and recompile targets.mind with its card
// (the README explains how). No other code has to change.
//
// targetIndex  the card's position in targets.mind, counting from 0
// model        where the GLB file is, and how to fit it on the card:
//                scale     makes the model smaller or larger
//                position  moves the model so its middle sits on the card's middle
//                rotation  turns the model (degrees around x, y, z)
//              Distances are in card widths: 1 = as wide as the card.
// clip         name of an animation saved inside the GLB (* matches any text)
// sway         settings for our own tentacle movement, for models with no animation
// pulse        true = squeeze in and out like a swimming jellyfish

const EXHIBITS = [
  {
    id: "anglerfish",
    targetIndex: 0,
    name: "Deep-sea anglerfish",
    latin: "Order Lophiiformes",
    facts: [
      "A glowing lure hangs in front of its mouth to attract prey. The light is made by bacteria living inside the lure.",
      "Only females have the glowing lure. The males are tiny, just a few centimetres long.",
      "Deep-sea anglerfish are found roughly 300 to 4,000 metres down."
    ],
    sources: [
      { label: "MBARI", url: "https://www.mbari.org/animal/deep-sea-anglerfish/" },
      { label: "Woods Hole Oceanographic Institution", url: "https://www.whoi.edu/ocean-learning-hub/ocean-facts/anglerfish" }
    ],
    model: {
      src: "assets/models/anglerfish.glb",
      scale: 0.13,
      position: "0.02 -0.07 0.01",
      rotation: "0 -40 0"
    },
    clip: "*Swimming_Normal"
  },
  {
    id: "jellyfish",
    targetIndex: 1,
    name: "Jellyfish",
    latin: "Class Scyphozoa",
    facts: [
      "A jellyfish is about 95 percent water.",
      "It has no brain, no blood and no heart.",
      "Jellyfish live at many depths. The helmet jellyfish avoids sunlight and prefers the deep, and it can make its own light."
    ],
    sources: [
      { label: "NOAA", url: "https://oceanservice.noaa.gov/facts/jellyfish.html" },
      { label: "Woods Hole Oceanographic Institution", url: "https://www.whoi.edu/ocean-learning-hub/ocean-facts/helmet-jellyfish" }
    ],
    model: {
      src: "assets/models/jellyfish.glb",
      scale: 0.0018,
      position: "0 0.193 0",
      rotation: "0 0 0"
    },
    sway: "start: 0 0 0; direction: 0 -1 0; length: 310; amount: 30; speed: 2",
    pulse: true
  },
  {
    id: "giant-squid",
    targetIndex: 2,
    name: "Giant squid",
    latin: "Architeuthis dux",
    facts: [
      "Its eyes are among the largest of any animal, at about 25 centimetres across. They help it see in the dark, deep sea.",
      "It has eight arms and two much longer feeding tentacles, which shoot out to grab prey.",
      "Most of the giant squid found so far measured about 11 to 14 metres, including the tentacles."
    ],
    sources: [
      { label: "National Geographic", url: "https://www.nationalgeographic.com/animals/invertebrates/facts/giant-squid" },
      { label: "Animal Diversity Web", url: "https://animaldiversity.org/accounts/Architeuthis_dux/" }
    ],
    model: {
      src: "assets/models/giant-squid.glb",
      scale: 0.58,
      position: "0.02 -1.8 0.43",
      rotation: "0 0 0"
    },
    sway: "start: -0.47 3 -0.46; direction: 1 0.05 -0.25; length: 1.2; amount: 0.1; speed: 1.5"
  }
];
