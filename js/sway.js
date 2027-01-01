// sway.js adds a new attribute to A-Frame, called "sway".
// Our jellyfish and squid models are free but have no animation inside them,
// so this moves their tentacles with maths instead.
//
// A 3D model is a cloud of points joined by triangles. On every frame we push each
// point sideways by a wave. Points near the body barely move and points near the
// tips move most, which looks like a tentacle trailing through water.

AFRAME.registerComponent("sway", {

  // The settings we can write in HTML, with their types and default values.
  schema: {
    start: { type: "vec3" },                        // where the tentacles join the body
    direction: { type: "vec3", default: { x: 0, y: -1, z: 0 } }, // which way they point
    length: { default: 1 },                         // how long they are
    amount: { default: 0.1 },                       // how far the tips move
    speed: { default: 2 }                           // how fast they move
  },

  // Runs once, when the attribute is added. We wait for the GLB file to finish loading.
  init: function () {
    this.parts = [];
    this.el.addEventListener("model-loaded", () => this.prepare());
  },

  // Work out, once, how far along the tentacles every point is.
  prepare: function () {
    const THREE = AFRAME.THREE;
    const start = new THREE.Vector3().copy(this.data.start);
    const along = new THREE.Vector3().copy(this.data.direction).normalize();

    // Two directions at right angles to the tentacles: the ways the points will move.
    const notParallel = Math.abs(along.z) < 0.9
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(1, 0, 0);
    this.sideA = new THREE.Vector3().crossVectors(along, notParallel).normalize();
    this.sideB = new THREE.Vector3().crossVectors(along, this.sideA).normalize();

    this.el.getObject3D("mesh").traverse((object) => {
      if (!object.isMesh) return;

      const positions = object.geometry.attributes.position;
      const original = positions.array.slice();      // a copy of the resting shape
      const progress = new Float32Array(positions.count);
      const point = new THREE.Vector3();

      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).sub(start);
        // 0 = at the body or behind it, 1 = at the tip.
        progress[i] = Math.min(1, Math.max(0, point.dot(along) / this.data.length));
      }
      this.parts.push({ positions, original, progress });
    });
  },

  // Runs on every frame. "time" is in milliseconds.
  tick: function (time) {
    // Save battery: do nothing while this creature's card is out of view.
    if (!this.el.closest("[mindar-image-target]").object3D.visible) return;

    const seconds = time / 1000;
    for (const { positions, original, progress } of this.parts) {
      for (let i = 0; i < progress.length; i++) {
        const p = progress[i];
        if (p === 0) continue;                       // body points stay still

        const wave = seconds * this.data.speed - p * 5;  // "- p * 5" makes it travel to the tip
        const a = Math.sin(wave) * this.data.amount * p;
        const b = Math.cos(wave * 0.7) * this.data.amount * p * 0.6;

        // Each point has three numbers (x, y, z) stored one after another.
        const n = i * 3;
        positions.array[n]     = original[n]     + this.sideA.x * a + this.sideB.x * b;
        positions.array[n + 1] = original[n + 1] + this.sideA.y * a + this.sideB.y * b;
        positions.array[n + 2] = original[n + 2] + this.sideA.z * a + this.sideB.z * b;
      }
      positions.needsUpdate = true;                  // tell the graphics chip to redraw
    }
  }
});
