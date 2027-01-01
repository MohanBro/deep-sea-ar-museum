// sound.js plays the sound of the deep, the bubbles, and the narration with its captions.
//
// The sea sound is not a recording. The browser makes it from random noise:
// "brown" noise with its high notes removed sounds like distant water.
// Browsers only allow sound after the visitor taps something, so call startSea() from a tap.

const MUTE_KEY = "deep-sea-muted";
const SOUND_ROOT = new URL("../", document.currentScript.src).href;

let soundMachine = null;   // the browser's audio engine
let seaVolume = null;
let narrator = null;       // the voice that is playing now
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === "yes"; } catch (error) { /* storage is blocked */ }

function startSea() {
  if (soundMachine) {
    soundMachine.resume();
    return;
  }
  const AudioMachine = window.AudioContext || window.webkitAudioContext;
  if (!AudioMachine) { return; }
  soundMachine = new AudioMachine();
  const rate = soundMachine.sampleRate;

  // Six seconds of brown noise: each value is the last one plus a small random step.
  const noise = soundMachine.createBuffer(1, rate * 6, rate);
  const samples = noise.getChannelData(0);
  let value = 0;
  for (let i = 0; i < samples.length; i++) {
    value = (value + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    samples[i] = value * 3;
  }
  // Blend the end into the start, so the loop has no click.
  const blend = rate / 2;
  for (let i = 0; i < blend; i++) {
    const share = i / blend;
    const end = samples.length - blend + i;
    samples[end] = samples[end] * (1 - share) + samples[i] * share;
  }

  const water = soundMachine.createBufferSource();
  water.buffer = noise;
  water.loop = true;
  water.loopStart = blend / rate;

  const muffle = soundMachine.createBiquadFilter();   // removes the high notes
  muffle.type = "lowpass";
  muffle.frequency.value = 320;

  const swell = soundMachine.createOscillator();      // opens and closes the filter slowly
  const swellSize = soundMachine.createGain();
  swell.frequency.value = 0.07;
  swellSize.gain.value = 140;
  swell.connect(swellSize).connect(muffle.frequency);

  seaVolume = soundMachine.createGain();
  seaVolume.gain.value = 0;
  water.connect(muffle).connect(seaVolume).connect(soundMachine.destination);
  water.start();
  swell.start();
  setSeaVolume();
}

// The sea gets quieter while the narrator speaks.
function setSeaVolume() {
  if (!soundMachine) { return; }
  const speaking = narrator && !narrator.paused;
  const volume = muted ? 0 : speaking ? 0.12 : 0.34;
  seaVolume.gain.setTargetAtTime(volume, soundMachine.currentTime, 0.5);
}

// A handful of short, rising notes.
function playBubbles() {
  if (!soundMachine || muted) { return; }
  for (let i = 0; i < 7; i++) {
    const start = soundMachine.currentTime + Math.random() * 0.7;
    const note = soundMachine.createOscillator();
    const volume = soundMachine.createGain();
    const pitch = 260 + Math.random() * 420;
    note.frequency.setValueAtTime(pitch, start);
    note.frequency.exponentialRampToValueAtTime(pitch * 2.1, start + 0.09);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.07, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
    note.connect(volume).connect(soundMachine.destination);
    note.start(start);
    note.stop(start + 0.13);
  }
}

// ---------- Narration ----------

// Plays the recording for one creature.
//   onCaption(text)   called with each sentence as it starts, and with "" at the end
//   onChange(playing) called when the voice starts and stops
function playNarration(id, onCaption, onChange) {
  stopNarration();
  const voice = new Audio(SOUND_ROOT + "assets/audio/" + id + ".m4a");
  const lines = CAPTIONS[id];
  let shown = "";
  narrator = voice;
  voice.muted = muted;

  voice.addEventListener("timeupdate", () => {
    const spoken = lines.filter((line) => line[0] <= voice.currentTime + 0.1);
    const text = spoken.length ? spoken[spoken.length - 1][1] : lines[0][1];
    if (text !== shown) {
      shown = text;
      onCaption(text);
    }
  });

  function finish() {
    if (narrator === voice) { narrator = null; }
    setSeaVolume();
    onCaption("");
    onChange(false);
  }
  voice.addEventListener("pause", finish);   // also happens when the recording ends
  voice.addEventListener("error", finish);

  onChange(true);
  onCaption(lines[0][1]);
  voice.play().then(setSeaVolume).catch(finish);
}

function stopNarration() {
  if (narrator) { narrator.pause(); }
}

// ---------- Mute ----------

function isMuted() {
  return muted;
}

// Muting silences the voice but lets it run on, so the captions can still be read.
function setMuted(value) {
  muted = value;
  try { localStorage.setItem(MUTE_KEY, value ? "yes" : "no"); } catch (error) { /* storage is blocked */ }
  if (narrator) { narrator.muted = value; }
  setSeaVolume();
}

// Connects a "Sound on / Sound off" button.
function connectMuteButton(button) {
  function label() {
    button.textContent = muted ? "Sound off" : "Sound on";
    button.setAttribute("aria-pressed", String(!muted));
  }
  button.addEventListener("click", () => {
    setMuted(!muted);
    label();
  });
  label();
}

// Be quiet when the visitor switches to another tab or app.
document.addEventListener("visibilitychange", () => {
  if (!soundMachine) { return; }
  if (document.hidden) {
    stopNarration();
    soundMachine.suspend();
  } else {
    soundMachine.resume();
  }
});
