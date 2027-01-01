// exhibits.js is the museum's collection: one entry per creature.
// Every page reads this list, so this is the only place to change a name or a fact.
//
// id           used in file names: assets/models/ID.glb, creatures/ID.html and so on
// card         the card's place in targets.mind, counting from 0
// depth        usual: the range where it normally lives, in metres. Also: a note
// size         metres: how long the 3D model is in real life. label: what we say on the page
// facts        each one names its source by number, counting from 1 in "sources"
// motion       how it moves in the AR scene (see js/stage.js)
// narration    what the recorded voice says. Each sentence is also a caption
//
// The order here is the order of the exhibition: shallowest first, by the deepest
// point of each animal's usual range.

const EXHIBITS = [
  {
    id: "jellyfish",
    card: 1,
    name: "Mauve stinger",
    latin: "Pelagia noctiluca",
    kind: "Jellyfish",
    line: "A jellyfish that glows when it is touched.",
    intro: "Its scientific name comes from the Latin for open ocean, night and light. It lives up to that name: its glow is often seen at night.",
    facts: [
      { text: "If something disturbs it, it lights up. It can also leave glowing mucus behind.", source: 1 },
      { text: "It has eight thin stinging tentacles, and four frilled arms that hang from its mouth.", source: 1 },
      { text: "Like other jellyfish it is about 95 percent water, with no brain, no blood and no heart.", source: 2 },
      { text: "It is a drifter of the upper sea, but it has been recorded as deep as 1,400 metres.", source: 4 }
    ],
    depth: { usual: [0, 150], note: "Recorded to 1,400 m", source: 4 },
    size: { metres: 0.45, label: "Bell usually 6.5 cm across, sometimes 10 cm or more", source: 3 },
    sources: [
      { label: "Animal Diversity Web", url: "https://animaldiversity.org/accounts/Pelagia_noctiluca/" },
      { label: "NOAA National Ocean Service", url: "https://oceanservice.noaa.gov/facts/jellyfish.html" },
      { label: "Marine Invertebrates of Bermuda", url: "https://www.thecephalopodpage.org/MarineInvertebrateZoology/Pelagianoctiluca.html" },
      { label: "Wikipedia, citing Canepa and others, 2014", url: "https://en.wikipedia.org/wiki/Pelagia_noctiluca" }
    ],
    modelNote: "The artist did not name a species. This model has more tentacles than the eight of a real mauve stinger, and its bell is drawn about 10 cm wide.",
    plate: {
      alt: "A plate of red and cream jellyfish on a dark green background, arranged in a symmetrical pattern.",
      caption: "Ernst Haeckel drew jellyfish like jewels. This is plate 98 of his Kunstformen der Natur, 1904.",
      shape: "tall"
    },
    motion: { style: "drift", size: 0.62 },
    narration: [
      "This is the mauve stinger, a jellyfish of the open sea.",
      "Touch it in the dark, and it glows.",
      "It has no brain, no blood and no heart.",
      "Almost all of it is water."
    ]
  },
  {
    id: "nautilus",
    card: 3,
    name: "Chambered nautilus",
    latin: "Nautilus pompilius",
    kind: "Mollusc",
    line: "A relative of the octopus that lives in a shell.",
    intro: "Squid, octopuses and nautiluses are all cephalopods. Of the ones alive today, only the nautilus has a chambered shell on the outside of its body.",
    facts: [
      { text: "The shell is divided into more than 30 chambers. Moving gas around inside them lets the animal control how it floats.", source: 1, also: 2 },
      { text: "About 90 tentacles reach out of the shell. None of them has suckers. They grip with grooves and ridges instead.", source: 2 },
      { text: "It climbs the reef slope at sunset to feed, and sinks back to the depths by sunrise.", source: 2 },
      { text: "At around 800 metres the pressure would crush its shell.", source: 3 },
      { text: "It takes 10 to 15 years to grow up. In 2018 the United States listed it as a threatened species, mainly because of the trade in shells.", source: 4 }
    ],
    depth: { usual: [100, 500], note: "The shell would implode at around 800 m", source: 3 },
    size: { metres: 0.2, label: "Up to about 20 cm long", source: 5 },
    sources: [
      { label: "Australian Museum", url: "https://australian.museum/learn/animals/molluscs/chambered-nautilus/" },
      { label: "National Marine Sanctuary Foundation", url: "https://marinesanctuary.org/blog/sea-wonder-chambered-nautilus/" },
      { label: "NOAA, in the US Federal Register, 2020", url: "https://www.govinfo.gov/content/pkg/FR-2020-01-29/html/2020-01532.htm" },
      { label: "NOAA Fisheries", url: "https://www.fisheries.noaa.gov/species/chambered-nautilus" },
      { label: "Animal Diversity Web", url: "https://animaldiversity.org/accounts/Nautilus_pompilius/" }
    ],
    modelNote: "The model shows far fewer tentacles than the 90 or so of a real nautilus.",
    plate: {
      alt: "An engraving of a nautilus shell cut in half, showing the empty chambers and the animal sitting in the largest one.",
      caption: "A shell cut open, with the animal in its front room. From E. Ray Lankester's Extinct Animals, 1905.",
      shape: "wide"
    },
    motion: { style: "drift", size: 0.5 },
    narration: [
      "The nautilus is a cousin of the squid and the octopus, but it lives in a shell.",
      "The shell has more than thirty rooms.",
      "By moving gas between them, the animal can rise and sink.",
      "It comes up to feed at sunset, and goes back down before sunrise."
    ]
  },
  {
    id: "giant-squid",
    card: 2,
    name: "Giant squid",
    latin: "Architeuthis dux",
    kind: "Mollusc",
    line: "Known for centuries, mostly from bodies on beaches.",
    intro: "Almost everything we know about the giant squid comes from carcasses that washed ashore or were pulled up in fishing nets. Living ones are very hard to find.",
    facts: [
      { text: "Giant squid and their cousins, colossal squid, have the largest eyes of any animal: about 25 centimetres across.", source: 1 },
      { text: "It has eight arms and two much longer feeding tentacles, which shoot out to grab prey.", source: 2 },
      { text: "Most of the giant squid found so far measured about 11 to 14 metres, including the tentacles.", source: 2 },
      { text: "It eats deep-sea fish and other kinds of squid.", source: 2 }
    ],
    depth: { usual: [200, 1000], note: "An estimate. Few have been seen alive", source: 2 },
    size: { metres: 11, label: "Most measure 11 to 14 m, tentacles included", source: 2 },
    sources: [
      { label: "National Geographic", url: "https://www.nationalgeographic.com/animals/invertebrates/facts/giant-squid" },
      { label: "Animal Diversity Web", url: "https://animaldiversity.org/accounts/Architeuthis_dux/" }
    ],
    modelNote: "The model is a sculptor's study. Its feeding tentacles are shorter than in life, and we added the red colour.",
    plate: {
      alt: "A line drawing of a giant squid with its long arms and tentacles looping around it.",
      caption: "Addison Emery Verrill drew the giant squid in 1882, when few people had seen one.",
      shape: "wide"
    },
    motion: { style: "swim", size: 0.95, backwards: true },
    narration: [
      "This is the giant squid. Most measure eleven metres or more, tentacles included.",
      "Its eyes are about twenty five centimetres across, among the largest of any animal.",
      "Two long tentacles shoot out to catch its prey.",
      "Nearly all we know comes from animals that washed ashore."
    ]
  },
  {
    id: "goblin-shark",
    card: 5,
    name: "Goblin shark",
    latin: "Mitsukurina owstoni",
    kind: "Fish",
    line: "Its jaws leap out of its face.",
    intro: "A soft, slow-looking shark with a long flat snout. When food comes close, the whole jaw springs forward to catch it.",
    facts: [
      { text: "Filmed feeding, its jaws shot out at 3.1 metres per second. That is the fastest and furthest of any shark measured.", source: 1 },
      { text: "The underside of the snout is covered in pores that sense electricity. It most likely hunts by feeling the electric fields of its prey.", source: 2 },
      { text: "Its skin looks pinkish white because the blood vessels show through.", source: 3 },
      { text: "Most have been seen between 270 and 960 metres. The deepest on record was at 1,300 metres.", source: 3 }
    ],
    depth: { usual: [270, 960], note: "Deepest record 1,300 m", source: 3 },
    size: { metres: 3.5, label: "Adult females measure about 3.4 to 3.7 m", source: 3 },
    sources: [
      { label: "Scientific Reports, 2016", url: "https://www.nature.com/articles/srep27786" },
      { label: "Australian Museum", url: "https://australian.museum/learn/animals/fishes/goblin-shark-mitsukurina-owstoni/" },
      { label: "Florida Museum", url: "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/goblin-shark/" }
    ],
    modelNote: "The jaws are shown pulled in. The original model was grey, and we added the pink colour.",
    plate: {
      alt: "Two drawings of a goblin shark's head, one with its jaws pushed forward and one with them pulled back.",
      caption: "The same head twice, with the jaws pushed out and pulled in. Published in 1909.",
      shape: "wide"
    },
    motion: { style: "swim", size: 1 },
    narration: [
      "The goblin shark has a long flat snout, full of sensors that feel electricity.",
      "When prey is close, its jaws spring forward.",
      "No shark we have measured does this faster.",
      "Its pink colour is blood, showing through pale skin."
    ]
  },
  {
    id: "fangtooth",
    card: 6,
    name: "Fangtooth",
    latin: "Anoplogaster cornuta",
    kind: "Fish",
    line: "The biggest teeth in the sea, on a fish as long as your hand.",
    intro: "It looks like a monster and would fit in a lunch box. For its size, no other animal in the ocean has bigger teeth.",
    facts: [
      { text: "Its two longest lower teeth slide into pockets in the roof of its mouth. Even so, it cannot fully close its jaws.", source: 1 },
      { text: "Its skin is ultra-black. It absorbs about 99.5 percent of the light that reaches it, which helps it hide.", source: 2 },
      { text: "Young fangtooths live near the surface and eat plankton. They move down as they grow up.", source: 2 },
      { text: "The common fangtooth grows to about 16 centimetres.", source: 2 }
    ],
    depth: { usual: [500, 2100], note: "Young ones live nearer the surface", source: 3 },
    size: { metres: 0.16, label: "About 16 cm long", source: 2 },
    sources: [
      { label: "NOAA Ocean Exploration", url: "https://oceanexplorer.noaa.gov/ocean-fact/what-deep-sea-creature-has-the-biggest-teeth/" },
      { label: "Woods Hole Oceanographic Institution", url: "https://www.whoi.edu/ocean-learning-hub/ocean-facts/fangtooth/" },
      { label: "MBARI", url: "https://www.mbari.org/animal/fangtooth/" }
    ],
    modelNote: "A real fangtooth is almost black. We made the model a little lighter so you can see its shape.",
    plate: {
      alt: "A painting of a dark brown fangtooth fish with its mouth open and long teeth showing.",
      caption: "Painted by Emma Kissling for a 1911 report on the Prince of Monaco's deep-sea expeditions.",
      shape: "wide"
    },
    motion: { style: "swim", size: 0.72 },
    narration: [
      "The fangtooth is only about as long as your hand.",
      "But for its size, it has the biggest teeth in the ocean.",
      "The longest ones slide into pockets in the roof of its mouth.",
      "Its skin is so black that it swallows almost all the light that touches it."
    ]
  },
  {
    id: "giant-isopod",
    card: 4,
    name: "Giant isopod",
    latin: "Bathynomus giganteus",
    kind: "Crustacean",
    line: "A woodlouse the length of your forearm.",
    intro: "It is related to the woodlice under garden stones. On the deep sea floor it waits for food to fall from above, and sometimes it waits for years.",
    facts: [
      { text: "In captivity, giant isopods have lived for four years without food. One in Japan reportedly lasted five.", source: 1, also: 2 },
      { text: "A reflective layer at the back of each eye bounces light back, so the eyes seem to glow.", source: 1 },
      { text: "Its eggs are thought to be the largest of any marine invertebrate, up to 13 millimetres across.", source: 1 },
      { text: "Adults are 19 to 36 centimetres long.", source: 1 }
    ],
    depth: { usual: [170, 2140], note: "On the sea floor", source: 1 },
    size: { metres: 0.33, label: "19 to 36 cm long", source: 1 },
    sources: [
      { label: "Aquarium of the Pacific", url: "https://www.aquariumofpacific.org/onlinelearningcenter/species/giant_isopod" },
      { label: "Natural History Museum, London", url: "https://www.nhm.ac.uk/discover/giant-isopods-curious-crustaceans-on-the-ocean-floor.html" }
    ],
    modelNote: "This is a 3D scan of a real giant isopod, made by the Nature Lab at the Rhode Island School of Design. Its legs do not move.",
    plate: {
      alt: "An engraving of a giant isopod seen from above, showing the overlapping plates of its shell.",
      caption: "Plate 1 from Milne-Edwards and Bouvier's study of giant isopods, 1902.",
      shape: "wide"
    },
    photo: {
      alt: "A pale giant isopod on a sandy sea floor behind an orange coral.",
      caption: "A living giant isopod on the sea floor, behind a whip coral.",
      credit: "NOAA, public domain"
    },
    motion: { style: "crawl", size: 0.72 },
    narration: [
      "This is a scan of a real giant isopod, a deep-sea relative of the woodlouse.",
      "It waits on the sea floor for food to fall from above.",
      "It can wait a long time.",
      "In captivity, some have lived for four years without a meal."
    ]
  },
  {
    id: "gulper-eel",
    card: 7,
    name: "Gulper eel",
    latin: "Eurypharynx pelecanoides",
    kind: "Fish",
    line: "Mostly mouth, with a light on its tail.",
    intro: "Also called the pelican eel. A huge, loose jaw takes up the front of its body. The rest narrows to a whip with a light organ at the very end.",
    facts: [
      { text: "The tip of its tail is a light organ.", source: 1 },
      { text: "It is thought to swallow prey together with a mouthful of water, then push the water out through its gills.", source: 1 },
      { text: "It eats mostly crustaceans, and also fish, squid and other small animals.", source: 1 },
      { text: "When males become adults their sense of smell grows stronger, while their teeth and jaws waste away.", source: 1 }
    ],
    depth: { usual: [500, 3000], note: "Worldwide, in warm and mild seas", source: 1 },
    size: { metres: 0.8, label: "Up to 80 cm long", source: 1 },
    sources: [
      { label: "Australian Museum", url: "https://australian.museum/learn/animals/fishes/pelican-eel-eurypharynx-pelecanoides/" }
    ],
    modelNote: "The mouth is half open. The original model had no colour, so we painted it, including the pink tip of the tail.",
    plate: {
      alt: "An old plate of deep-sea fish. A large black gulper eel with its mouth open runs along the bottom.",
      caption: "The gulper eel is the long black fish with the open mouth. Painted by Emma Kissling, 1912.",
      shape: "wide"
    },
    motion: { style: "swim", size: 1 },
    narration: [
      "The gulper eel is mostly mouth.",
      "It swallows its prey along with a great gulp of water, then lets the water out through its gills.",
      "At the far end, its thin tail carries a light.",
      "It lives as deep as three thousand metres."
    ]
  },
  {
    id: "anglerfish",
    card: 0,
    name: "Deep-sea anglerfish",
    latin: "Melanocetus johnsonii",
    kind: "Fish",
    line: "She fishes with a light.",
    intro: "Little or no sunlight reaches the water where she hunts, so she brings her own: a small glowing lure that hangs in front of her mouth and draws animals in.",
    facts: [
      { text: "The light is made by bacteria that live inside the lure.", source: 1 },
      { text: "Only females have a lure. In this species they grow to 18 centimetres. Males reach 2.9 centimetres.", source: 2 },
      { text: "Her bones bend and her stomach stretches, so she can swallow animals twice her own size.", source: 1 },
      { text: "Deep-sea anglerfish live from about 300 to 4,000 metres down.", source: 3 }
    ],
    depth: { usual: [300, 4000], note: "For deep-sea anglerfish as a group", source: 3 },
    size: { metres: 0.18, label: "Females up to 18 cm, males 2.9 cm", source: 2 },
    sources: [
      { label: "Woods Hole Oceanographic Institution", url: "https://www.whoi.edu/ocean-learning-hub/ocean-facts/anglerfish" },
      { label: "Australian Museum", url: "https://australian.museum/learn/animals/fishes/humpback-blackdevil-melanocetus-johnsonii-gunther-1864/" },
      { label: "MBARI", url: "https://www.mbari.org/animal/deep-sea-anglerfish/" }
    ],
    modelNote: "The artist did not name a species. The glowing spots along the back are the artist's idea, not something we found in our sources.",
    plate: {
      alt: "An engraving of an anglerfish with a huge open mouth, a swollen belly and a thin lure above its head.",
      caption: "An engraving by A. L. Clément, 1887. The swollen belly hints at how far her stomach can stretch.",
      shape: "wide"
    },
    motion: { style: "swim", size: 0.66 },
    narration: [
      "There is almost no sunlight here, so the anglerfish brings her own.",
      "The glow comes from bacteria living inside her lure.",
      "Small animals swim closer to look.",
      "She can swallow prey twice her own size."
    ]
  }
];

// Looks one creature up by its id.
function findExhibit(id) {
  return EXHIBITS.find((exhibit) => exhibit.id === id);
}

// 2140 becomes "2,140".
function formatNumber(number) {
  return number.toLocaleString("en-GB");
}

// "100 to 500 m"
function depthText(exhibit) {
  const [top, bottom] = exhibit.depth.usual;
  return (top === 0 ? "Surface" : formatNumber(top)) + " to " + formatNumber(bottom) + " m";
}
