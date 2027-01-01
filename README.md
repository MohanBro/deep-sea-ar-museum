# Deep Sea AR Museum

Eight deep-sea animals you can look around in 3D, or bring up out of a printed card with your phone. The card seems to open into deep water, and the animal swims up through it. It runs in the browser, so there is no app to install.

**Live site:** https://deep-sea-ar-museum.vercel.app

![The home page: a large anglerfish in the dark beside the museum's name](docs/home.jpg)

| On a card | In the 3D explorer |
| --- | --- |
| ![An anglerfish swimming above an opening in its card](docs/ar.jpg) | ![A giant squid above its card in the 3D explorer](docs/explorer.jpg) |

These pictures were taken in a desktop browser. The one on the left uses a simulated camera.

## Try it

1. Open the [cards](https://deep-sea-ar-museum.vercel.app/cards.html) and print them, or leave one open on a computer screen.
2. On your phone, open [the AR page](https://deep-sea-ar-museum.vercel.app/ar.html) and start the camera.
3. Point the phone at a card, then tap the animal.

No camera? Use the [3D explorer](https://deep-sea-ar-museum.vercel.app/explore.html).

## What is inside

- Eight animals, each with facts, sources, real size, depth and an old picture from the archive
- An AR scene with an opening into water, soft shadows, drifting specks, bubbles and light that fades with depth
- Photos that combine the camera picture and the animal
- "View in your room" at real size, on phones that support it
- Narration with captions, and a sea sound made by the browser
- A journal of the animals you have found, stored only on your device

## How it works

The [How it works](https://deep-sea-ar-museum.vercel.app/how-it-works.html) page explains it in plain words. In short: MindAR finds the card in the camera picture, A-Frame draws the 3D scene on it, and an invisible sheet with a hole hides everything below the card except through the opening.

## Files

| File | What it does |
| --- | --- |
| `js/exhibits.js` | Every animal: facts, sources, sizes, depths, credits. Start here |
| `js/stage.js` | The underwater scene, used by both AR and the explorer |
| `js/ar.js` | The camera page: found and lost cards, facts, photos |
| `js/explore.js` | The 3D explorer: looking around, choosing an animal |
| `js/sound.js` | Sea sound, bubbles, narration and captions |
| `js/journal.js` | Remembers what you have found |
| `js/parts.js` | The depth guide and the size picture |
| `js/creature.js`, `js/home.js` and others | One small file for each page |
| `css/style.css` | The design. The plan behind it is in [DESIGN.md](DESIGN.md) |
| `tools/` | Scripts that prepared the models, pictures and voice. The site does not need them to run |
| `tests/` | Automatic tests |

## Run it on your computer

You need [Node.js](https://nodejs.org).

```
npm start
```

Then open http://localhost:8000. There is nothing to build.

To run the tests (they use Google Chrome):

```
npm install
npm test
```

The tests use a simulated camera. They prove that the code works, not that every phone does.

## Add an animal

1. Put its card picture in `assets/cards/` and its model in `assets/models/`.
2. Open the [MindAR compiler](https://hiukim.github.io/mind-ar-js-doc/tools/compile) and add **all** the cards, in the order of their `card` numbers in `js/exhibits.js`. The new one goes last.
3. Save the result as `assets/targets/targets.mind`.
4. Add an entry to `js/exhibits.js`, and copy one of the files in `creatures/`, changing the id and name.
5. Record its creator and licence in `CREDITS.md`.

## Built with

HTML, CSS and JavaScript, with [A-Frame 1.5.0](https://aframe.io), [MindAR 1.2.5](https://github.com/hiukim/mind-ar-js) and [model-viewer 4.4.0](https://modelviewer.dev).

The models and pictures were made by other people. [CREDITS.md](CREDITS.md) names them all.
