# Decisions

Choices made while building the upgrade, and why.

| Decision | Why |
| --- | --- |
| Eight creatures, not more | Each one needed a believable free model, checked facts and a good old picture. Eight passed. Others were too cartoonish and were left out. |
| Replaced the three old models | They were low-detail. The new ones come from Sketchfab artists under CC BY 4.0, plus one 3D scan of a real giant isopod. |
| Added skeletons with a script | Only the anglerfish came with an animation. `tools/prepare-models.mjs` adds a chain of bones and a swimming movement to the rest. |
| Models saved at real size, in metres | "View in your room" can then show each animal at its true size. |
| Painted four models | The squid, goblin shark, fangtooth and gulper eel had no useful colour. Each creature page says what was changed. |
| Real museum plates for the cards | They are in the public domain, and their fine lines give the camera plenty of detail to track. |
| First three cards changed too | All eight needed to match. The pictures are the same, but the label strip is new. **Print the cards again.** |
| One accent colour, a coral red | Red is the first colour to vanish as you go deeper, so it belongs to the subject. |
| Narration by a computer voice | Kokoro is free and open source, so nothing was paid for. The site says the voice is computer-made. |
| The sea sound is made in the browser | No sound file to download or license. |
| Facts live in one file | `js/exhibits.js` holds every fact and its source, so there is one place to check. |
| Redrew the squid card | In testing, its thin lines took 6 seconds to recognise and the picture dropped out twice. Cropping closer and thickening the lines brought that to 0.25 seconds with no drop-outs. |
| Tracking filter: `filterMinCF` 0.001, `filterBeta` 0.1 | The best of nine settings in a simulated test. Shake fell from 4.9 to 1.3 pixels per frame, with the same delay of about 20 ms. An even smoother setting (0.01) shook less but tripled the delay. |
| A tap makes the animal react, and a separate button opens the facts | The facts panel used to cover the animal just as it moved. |
| The isopod stands on sand just under the card | It lives on the sea floor, and its legs do not move, so swimming would look wrong. |
| No sunbeams for the deepest animals | Little or no daylight reaches them. Light in the scene fades with depth. |
| Jellyfish depth cites Wikipedia | It quotes a 2014 book chapter that I could not open. The page says so. |
| Hosted on Vercel | The Vercel account was already signed in, so nothing new was needed. The old GitHub Pages address shows the same site. |
| No automatic tests on GitHub | The signed-in GitHub account does not have permission to add workflow files. The tests run with `npm test`. |
