// What the power-ups look like: parachute, flag, and the car glowing red hot or rainbow.
import * as THREE from 'three';
import { paint, metal } from './build.js';

const lamb = (o) => new THREE.MeshLambertMaterial({ flatShading: true, ...o });
function canopy() {
  const g = new THREE.Group(), R = 3.4, N = 12;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(R, 2, 5, (i / N) * Math.PI * 2, (Math.PI * 2) / N, 0, 1.25), lamb({ color: i % 2 ? '#ffffff' : '#e23b2e', emissive: i % 2 ? '#444444' : '#4a0f0a', side: THREE.DoubleSide }));
    m.scale.y = 0.72; m.castShadow = true; g.add(m);
  }
  const p = [], rim = R * Math.sin(1.25), y = R * Math.cos(1.25) * 0.72;
  for (let i = 0; i < N; i += 2) { const a = (i / N) * Math.PI * 2; p.push(-Math.cos(a) * rim, y, Math.sin(a) * rim, -Math.cos(a) * 0.6, -4.2, Math.sin(a) * 0.9); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#2b2d31' })));
  return g;
}
function banner() {
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), lamb({ color: '#f4f1e8' })); pole.position.y = 1.3; g.add(pole);
  const c = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.34), lamb({ color: (i + j) % 2 ? '#ffc917' : '#15161a', emissive: (i + j) % 2 ? '#5a4200' : '#000' })); m.position.set(0, 2.4 - j * 0.34, -0.2 - i * 0.34); m.userData.i = i; g.add(m); c.push(m); }
  g.userData.cloth = c; return g;
}
export class Boosts {
  constructor(scene, holder) {
    this.chute = canopy(); this.flag = banner(); this.flag.position.set(0.7, 0.8, -1.7); this.open = 0; this.lit = null;
    this.chute.visible = this.flag.visible = false; scene.add(this.chute); holder.add(this.flag);
    this.paint = paint.clone(); this.metal = metal.clone(); this.c = new THREE.Color();
  }
  skin(car, on) {
    if (this.lit === (on ? car : null)) return;
    const put = (c, a, b, x, y) => c.group.traverse((o) => { if (o.material === a) o.material = x; else if (o.material === b) o.material = y; });
    if (this.lit) put(this.lit, this.paint, this.metal, paint, metal);
    if (on) put(car, paint, metal, this.paint, this.metal); this.lit = on ? car : null;
  }
  update(dt, t, run, pos, car, fx) {
    const r = run && !run.done ? run : null, star = r?.star > 0, hot = r?.chili > 0;
    // The last second and a half of a superstar blinks, so nobody is caught out.
    this.skin(car, hot || (star && (r.star > 1.5 || Math.sin(t * 26) > 0)));
    if (this.lit) for (const m of [this.paint, this.metal]) { if (star) { m.color.setHSL((t * 0.9) % 1, 0.75, 0.72); m.emissive.setHSL((t * 0.9) % 1, 1, 0.32); } else { const k = Math.min(1, r.chili / 0.5); m.color.set('#ffffff').lerp(this.c.set('#ff3a24'), k); m.emissive.set('#e01c04').multiplyScalar(0.55 * k * (0.85 + 0.15 * Math.sin(t * 40))); } }
    if (star) { const a = t * 9; fx.one(pos.x + Math.cos(a) * 2, pos.y + 1.2 + Math.sin(a * 1.7), pos.z + Math.sin(a) * 2, 0, 1.5, r.speed * 0.7, 0.3, 0.6, ['#ffe14a', '#ff6ad5', '#5ae8ff', '#8dff6a'][Math.floor(t * 20) % 4], 2); }
    if (hot) for (const s of [-1, 1]) fx.one(pos.x + s * 0.9, pos.y + 0.6, pos.z - 1.4, s * 1.5, 2, r.speed * 0.25, 0.45, 0.45, Math.random() < 0.5 ? '#ff3a14' : '#ffb21f', -4);
    const up = r?.chute === 'open' ? 1 : 0; this.open += (up - this.open) * (1 - Math.exp(-(up ? 9 : 6) * dt)); this.chute.visible = this.open > 0.03;
    if (this.chute.visible) { this.chute.position.set(pos.x, pos.y + 5.4, pos.z - 0.2); this.chute.scale.set(this.open, 0.4 + 0.6 * this.open, this.open); this.chute.rotation.set(Math.sin(t * 1.7) * 0.06, 0, Math.sin(t * 1.3) * 0.09); }
    this.flag.visible = !!run?.flag; if (this.flag.visible) for (const m of this.flag.userData.cloth) m.position.x = Math.sin(t * 11 - m.userData.i * 0.9) * 0.06 * (m.userData.i + 1);
  }
}
