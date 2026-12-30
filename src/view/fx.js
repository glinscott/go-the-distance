import * as THREE from 'three';
const N = 320, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
export class Fx {
  constructor(scene) {
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: '#333' }), N); this.m.frustumCulled = false; scene.add(this.m);
    this.p = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 0, g: 0, t: 1 })); this.i = 0;
    for (let i = 0; i < N; i++) this.m.setColorAt(i, C.set('#fff'));
  }
  one(x, y, z, a, b, c, size, life, color, g = 12) {
    const i = this.i++ % N, p = this.p[i]; Object.assign(p, { x, y, z, a, b, c, s: size, l: life, t: life, g });
    this.m.setColorAt(i, C.set(color)); this.m.instanceColor.needsUpdate = true;
  }
  burst(x, y, z, n, colors, sp = 7, size = 0.35, vz = 0, g = 12, life = 0.9) {
    for (let i = 0; i < n; i++) { const q = Math.random() * 6.28, r = sp * (0.3 + Math.random() * 0.7); this.one(x, y, z, Math.cos(q) * r, 2 + Math.random() * sp, Math.sin(q) * r + vz, size * (0.5 + Math.random()), life * (0.6 + Math.random() * 0.7), colors[i % colors.length], g); }
  }
  // Pieces right in front of the camera shrink away, so they never fill the screen.
  update(dt, cam) {
    this.p.forEach((p, i) => {
      if (p.l > 0) { p.l -= dt; p.b -= p.g * dt; p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt; }
      let k = p.l > 0 ? p.s * Math.min(1, (p.l / p.t) * 2) : 0; if (k && cam) k *= Math.min(1, Math.max(0, (Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) - 2.5) / 4.5));
      Q.setFromEuler(E.set(p.l * 7 + i, p.l * 5, 0)); this.m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q, S.setScalar(k)));
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
