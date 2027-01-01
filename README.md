# Deep Sea AR Museum

Point your phone at a printed card and a 3D sea creature appears on it. Tap the creature to read a few facts about it. It runs in the browser, so there is no app to install.

**Live site:** https://mohanbro.github.io/deep-sea-ar-museum/

**Demo video:** coming soon

| Welcome | Jellyfish | Giant squid | Facts |
| --- | --- | --- | --- |
| ![Welcome page with instructions and a Start button](docs/welcome.jpg) | ![A pink jellyfish floating above its card](docs/jellyfish.jpg) | ![A giant squid floating above its card](docs/giant-squid.jpg) | ![An anglerfish above its card, with a panel of facts below](docs/anglerfish-panel.jpg) |

These screenshots were taken in a desktop browser with a simulated camera.

## Try it

1. Open the [museum cards](https://mohanbro.github.io/deep-sea-ar-museum/cards.html) and print them, or leave them open on a computer screen.
2. Open the live site on your phone, tap **Start** and allow the camera.
3. Point the phone at a card.
4. Tap the creature.

## How it works

1. **Before the site goes live**, each card picture is turned into a list of its distinctive points, such as corners and texture. All three cards are stored in one file, `targets.mind`.
2. **On the phone**, MindAR looks for those points in the camera picture. When enough match, it works out where the card is and how it is tilted.
3. **A-Frame** draws the 3D creature in that position, on top of the camera video.
4. **A tap** sends an invisible line from the finger into the 3D scene. If it hits a creature's tap box, the fact panel opens.

All of this happens on the phone. The camera picture is not uploaded.

The anglerfish model came with its own swimming animation. The jellyfish and squid models did not, so `js/sway.js` moves their tentacles by pushing each point of the model sideways along a wave.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The welcome page and the AR scene |
| `cards.html` | The cards, ready to print |
| `js/exhibits.js` | The list of creatures: names, facts, sources, models |
| `js/app.js` | Starts the camera, builds the creatures, shows messages and facts |
| `js/sway.js` | The tentacle movement |
| `css/style.css` | The layout and colours |
| `assets/cards/` | Card pictures |
| `assets/models/` | 3D models (GLB) |
| `assets/targets/targets.mind` | What MindAR uses to recognise the cards |

## Run it on your computer

Browsers block the camera on pages opened as files, so start a small web server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 and use your webcam. Phones need an https address, so test on a phone with the live site.

## Add a creature

1. Put its card picture in `assets/cards/` and its GLB model in `assets/models/`.
2. Open the [MindAR compiler](https://hiukim.github.io/mind-ar-js-doc/tools/compile) and add **all** the cards together, in this order: anglerfish, jellyfish, giant squid, then the new one.
3. Download the result and replace `assets/targets/targets.mind`.
4. Add an entry to `js/exhibits.js`. The new card's `targetIndex` is 3, because counting starts at 0.
5. Add the card to `cards.html`, and the creator and licence to `CREDITS.md`.

## Built with

Plain HTML, CSS and JavaScript, with [MindAR 1.2.5](https://hiukim.github.io/mind-ar-js-doc/), [A-Frame 1.5.0](https://aframe.io/) and [A-Frame Extras 7.0.0](https://github.com/c-frame/aframe-extras).

## Credits

The models and card pictures are by other people. See [CREDITS.md](CREDITS.md) for creators and licences. The sources for each fact are listed in the app and in `js/exhibits.js`.
