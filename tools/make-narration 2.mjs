// make-narration.mjs reads each creature's narration aloud with Kokoro, a free, open-source
// voice (Apache 2.0 licence), and saves one sound file per creature.
//
// It also measures when each sentence starts, and saves those times in js/captions.js.
// That is how the captions stay in step with the voice.
//
// It needs a big download, so the package is not in package.json:
//   npm install --no-save kokoro-js && node tools/make-narration.mjs
// It uses "afconvert", which comes with macOS, to make small .m4a files.

import { KokoroTTS } from "kokoro-js";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";

const ROOT = new URL("../", import.meta.url).pathname;
const EXHIBITS = new Function(readFileSync(ROOT + "js/exhibits.js", "utf8") + "; return EXHIBITS;")();
const PAUSE = 0.55;  // seconds of silence between sentences
const RATE = 24000;  // sound samples per second

const voice = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
const captions = {};

for (const exhibit of EXHIBITS) {
  const pieces = [];
  let clock = 0;
  captions[exhibit.id] = [];
  for (const sentence of exhibit.narration) {
    const { audio } = await voice.generate(sentence, { voice: "af_heart", speed: 0.92 });
    captions[exhibit.id].push([Number(clock.toFixed(2)), sentence]);
    pieces.push(audio, new Float32Array(Math.round(PAUSE * RATE)));
    clock += audio.length / RATE + PAUSE;
  }

  // Join the pieces and write a plain .wav file: a 44-byte header, then the samples.
  const length = pieces.reduce((total, piece) => total + piece.length, 0);
  const wav = Buffer.alloc(44 + length * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + length * 2, 4); wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write("data", 36); wav.writeUInt32LE(length * 2, 40);
  let place = 44;
  for (const piece of pieces) {
    for (const sample of piece) {
      wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32000), place);
      place += 2;
    }
  }
  const base = ROOT + "assets/audio/" + exhibit.id;
  writeFileSync(base + ".wav", wav);
  execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "56000", base + ".wav", base + ".m4a"]);
  unlinkSync(base + ".wav");
  console.log(exhibit.id, clock.toFixed(1) + " seconds");
}

writeFileSync(ROOT + "js/captions.js",
  "// Made by tools/make-narration.mjs. Each line is [start time in seconds, sentence].\n" +
  "const CAPTIONS = " + JSON.stringify(captions, null, 2) + ";\n");
