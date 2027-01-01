# Report, 2 January 2027

**Live site:** https://deep-sea-ar-museum.vercel.app

The old address, https://mohanbro.github.io/deep-sea-ar-museum/, shows the same new version.

**No real phone has been used yet.** Everything below was tested on a Mac, mostly in Chrome, with a simulated camera for AR.

## Do this first

1. **Print the cards again**, from the Cards page. The old printed ones have a different design and may not be recognised.
2. Go through the phone checklist below.

## What works

All 34 automatic tests pass on the live Vercel site.

| Tested | How |
| --- | --- |
| All 16 pages load without errors, and every link and picture inside the site works | Automatic test, live |
| Contrast, labels and headings on every page | axe accessibility checker, live |
| No page scrolls sideways on a 360-pixel-wide phone screen | Automatic test, live |
| AR: each of the 8 cards is found, and the creature appears, reacts to a tap, shows facts and leaves when the card goes | Automatic test with a simulated camera, live |
| The photo contains both the camera picture and the creature | Same test, live |
| A refused camera shows a clear message and a way to the 3D explorer | Automatic test, live |
| 3D explorer: all 8 creatures load, move, and react to a click or the keyboard | Automatic test, live |
| Journal saves, shows and clears discoveries | Automatic test, live |
| Narration plays and the captions follow | Automatic test, live. A speech-to-text program also understood all 8 recordings |
| All 8 models have a swimming movement and the right real size | Automatic test, live |
| Reduced motion makes the creatures move less | Automatic test, live |
| All outside links, including every fact source, open | Checked once, locally |
| The 8 cards print on one A4 or Letter page | Checked as PDF, not on paper |
| The 3D explorer runs in Safari's engine | One quick check on the Mac, not on an iPhone |

## Measured

| What | Result |
| --- | --- |
| Shaking, before and after tuning | 4.9 to 1.3 pixels per frame, with a simulated noisy camera |
| Delay when the card moves | About 20 ms, unchanged |
| AR speed | 61 frames per second on the Mac, not a phone |
| Time to recognise a card | Under 1 second for all 8, simulated |
| First load on a phone-sized screen | Home 0.7 MB, creature page about 1 MB, 3D explorer about 2 MB. Starting the camera downloads the tracking file and models as well |

## What does not work, or only partly

- **"View in your room" on iPhone has no movement.** The file made for Apple's viewer contains a still model. Its size is correct in the three models I checked. The page tells visitors about this.
- **The isopod's legs do not move.** The model is a scan, so only its body moves slightly.
- **Some models are not exact.** The jellyfish has too many tentacles, the nautilus too few, and four models were coloured by us. Each creature's page says so.
- **One fact rests on Wikipedia:** the jellyfish depths. It quotes a book chapter I could not open.
- **Tests do not run automatically on GitHub.** The signed-in account is not allowed to add workflow files. Run them with `npm test`.

## Problem found and fixed

The giant squid card took 6 seconds to recognise and dropped out twice. I redrew it with a closer crop and thicker lines. In the same test it now takes 0.25 seconds and does not drop out.

## Still needs a real phone

- [ ] Camera permission and AR on an Android phone (Chrome) and an iPhone (Safari)
- [ ] Recognising **printed** cards in normal room light
- [ ] Is the creature steady in your hand? If it shakes, lower `filterBeta` in `ar.html`. If it lags behind, raise it
- [ ] Is it smooth, and does the phone get hot?
- [ ] "View in your room": does it open, is the size right, and does the model move on Android?
- [ ] Saving and sharing a photo
- [ ] Sound: the sea, the bubbles and the voice. Nobody has listened to them yet
- [ ] A short screen recording for your portfolio

## Where to look

- [DECISIONS.md](DECISIONS.md): choices made overnight, and why
- [DESIGN.md](DESIGN.md): the design plan
- [CREDITS.md](CREDITS.md): who made the models, pictures, fonts and voice
- `js/exhibits.js` and `js/stage.js`: the best files to read first before an interview
