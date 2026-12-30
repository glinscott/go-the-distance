import * as THREE from 'three';
import { makeGem, spinGem } from './gem.js';
import { coinGeo } from './coins.js';
import { THEMES } from './themes.js';
import { part, mesh, box, cyl, cone, ico, lambert, leafy, lump, merge, shade, grain, wind, paint, metal } from './build.js';
import { HALF_W, ROAD_W, RAMP_W, LOG_W } from '../sim/terrain.js';
import { noise2 } from '../sim/rng.js';
import { ghostX } from '../sim/world.js';

const RX = [-ROAD_W - 0.7, -ROAD_W, -ROAD_W + 0.35, -3.4, -2, -0.16, 0.16, 2, 3.4, ROAD_W - 0.35, ROAD_W, ROAD_W + 0.7];
const RC = [3, 1, 0, 4, 0, 2, 0, 4, 0, 1, 3]; // shoulder, edge line, tarmac, tyre track, tarmac, centre line, and back out
const roadMat = grain(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 2.6, 0.13);
const groundMat = grain(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.9, 0.2);
const jellyMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: '#ffffff', transparent: true, opacity: 0.88, emissive: '#3a1020' });
const stripMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
const ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.86, emissive: '#5a5a90' });
const NEAR = 170;
const twoSided = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const CH = 50, ROWS = 20, VIEW = 620, BACK = 60;
const XS = (() => { const a = []; for (let x = -54; x <= 54; x += 3) a.push(x); for (let x = 63; x <= 160; x += 12) { a.push(x); a.unshift(-x); } return a; })();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();

export function signTexture(text, bg = '#00693e', w = 512, h = 200, ink = '#fff') {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = 10; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 26); g.stroke();
  g.font = `900 ${h * 0.5}px Overpass, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.54, w - 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function checker(nx, ny) {
  const c = document.createElement('canvas'); c.width = nx * 16; c.height = ny * 16; const g = c.getContext('2d');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#15161a'; g.fillRect(i * 16, j * 16, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

export class Stage {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#fff', 180, 600);
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.5, 1500);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -55; sc.right = sc.top = 55; sc.near = 1; sc.far = 260; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.35;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, stars: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, low, sun, dir; uniform float stars; varying vec3 d;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.72))) * 43758.5); }
        void main(){ vec3 n = normalize(d); float t = pow(clamp(n.y * 1.25 + .02, 0., 1.), .62);
        vec3 c = mix(low, top, t); float s = max(dot(n, dir), 0.);
        c += sun * (smoothstep(.9985, .9992, s) + .28 * pow(s, 60.) * (1. - stars * .7));
        vec3 q = floor(n * 190.); if (stars > 0. && h(q) > .9965) c += vec3(.9) * smoothstep(.5, .1, length(fract(n * 190.) - .5));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }`,
    }));
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.scene.add(this.sky);
    this.pm = new THREE.PMREMGenerator(this.r);
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.tail = BACK; this.slow = 0; this.maxRatio = Math.min(devicePixelRatio || 1, 2); this.ratio = this.maxRatio;
  }
  // The game only draws what lies ahead. When the camera turns round at the end of a run, fill in what is behind.
  lookBack(on) { this.tail = on ? 420 : BACK; this.propZ = -1e9; if (this.back2) this.back2.visible = on; }
  resize(w, h) {
    this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h;
  }
  // Drop resolution if the device cannot keep up.
  watch(dt) {
    this.slow = this.slow * 0.97 + dt * 0.03;
    if (this.steady) return;
    if (this.trial) {
      // Did the last cut help? If not, the limit is elsewhere (low power mode, say), so go back to sharp.
      if ((this.trial.t += dt) < 2.5) return;
      if (this.slow > this.trial.was * 0.88) { this.ratio = this.maxRatio; this.steady = true; this.resize(this.w, this.h); }
      this.trial = null; return;
    }
    if (this.slow > 0.024 && this.ratio > 1) { this.trial = { was: this.slow, t: 0 }; this.ratio = Math.max(1, this.ratio - 0.35); this.resize(this.w, this.h); }
  }
  load(world) {
    this.world.traverse((o) => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material?.map) o.material.map.dispose(); });
    this.world.clear();
    this.W = world; const th = (this.th = THEMES[world.level.id]);
    const u = this.sky.material.uniforms;
    u.top.value.set(th.skyTop); u.low.value.set(th.skyLow); u.sun.value.set(th.sun); u.dir.value.set(...th.sunDir).normalize(); u.stars.value = th.stars ? 1 : 0;
    this.scene.fog.color.set(th.fog); this.hemi.color.set(th.hemi[0]); this.hemi.groundColor.set(th.hemi[1]); this.hemi.intensity = th.hemi[2];
    this.sun.color.set(th.sun); this.sun.intensity = th.light; this.sunOff = new THREE.Vector3(...th.sunDir).normalize().multiplyScalar(120);

    // Terrain chunks, recycled as the car moves.
    this.pal = th.ground.map((c) => new THREE.Color(c)); this.steep = new THREE.Color(th.steep); this.bank = new THREE.Color(th.bank);
    { const [a, , ] = th.road.map((c) => new THREE.Color(c)); this.roadPal = [...th.road.map((c) => new THREE.Color(c)), a.clone().lerp(new THREE.Color(th.bank), 0.55), a.clone().multiplyScalar(0.84)]; }
    this.chunks = new Map(); this.free = [];
    // Props: one instanced mesh per kind and variant.
    this.sets = {}; const kinds = th.make();
    const plants = { tree: 1, bush: 1, tuft: 1 };
    for (const [k, list] of Object.entries(kinds)) this.sets[k] = list.map((g) => {
      const [near, far] = Array.isArray(g) ? g : [g, g];
      return [near, far].map((q, i) => {
        const m = new THREE.InstancedMesh(q, plants[k] ? leafy : lambert, k === 'tuft' ? (i ? 1 : 520) : k === 'tree' ? (i ? 420 : 160) : i ? 200 : 110);
        m.castShadow = !i && k !== 'tuft'; m.receiveShadow = !i && k === 'house'; m.frustumCulled = false; m.count = 0; this.world.add(m); return m;
      });
    });
    this.hidden = new Set(); this.propZ = -1e9;

    this.coinM = new THREE.InstancedMesh(coinGeo(), new THREE.MeshPhongMaterial({ vertexColors: true, color: '#ffc21a', shininess: 90 }), 160);
    this.coinM.frustumCulled = false; this.world.add(this.coinM);
    this.gemMs = world.gems.map((q) => { const m = makeGem(); m.position.set(q.x, q.y + 0.6, q.z); m.userData.id = q.id; m.userData.y = q.y + 0.6; this.world.add(m); return m; });
    this.prize = makeGem(1.1); this.prize.visible = false; this.world.add(this.prize); this.prizeT = -9;
    this.signs(); this.finishLine(); this.crossings();
    this.tricks();
    if (th.planet) {
      const rings = th.planet === 'rings', e = new THREE.Mesh(ico(rings ? 52 : 40, 3), new THREE.MeshBasicMaterial({ color: rings ? '#ffb86a' : '#fff6d5', fog: false })), k = new THREE.Mesh(rings ? new THREE.TorusGeometry(86, 9, 2, 60) : ico(40.5, 1), new THREE.MeshBasicMaterial({ color: rings ? '#ff8fd8' : '#e9dcae', fog: false })); if (rings) { k.scale.z = 0.1; k.rotation.x = 1.25; } else k.scale.set(0.9, 1, 0.95); e.add(k); this.world.add(e); this.earth = e;
    } else if (th.stars) {
      const e = new THREE.Mesh(ico(46, 3), new THREE.MeshBasicMaterial({ color: '#3f8fe0', fog: false }));
      const land = new THREE.Mesh(ico(46.6, 1), new THREE.MeshBasicMaterial({ color: '#57b86a', fog: false })); land.scale.set(0.93, 1.005, 0.96); e.add(land); this.world.add(e); this.earth = e;
    } else this.earth = null;
    if (th.flakes || th.ash) {
      const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.flakeSeed = p;
      this.flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: th.ash ? '#ffb35a' : '#fff', size: th.ash ? 0.2 : 0.28, transparent: true, opacity: 0.9 })); this.flakes.frustumCulled = false; this.world.add(this.flakes);
    } else this.flakes = null;
    this.best = null; this.backdrop();
    // Let the sky light the paintwork.
    const env = new THREE.Scene(), ball = new THREE.Mesh(this.sky.geometry, this.sky.material); env.add(ball);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(th.road[0]).lerp(new THREE.Color(th.ground[1]), 0.18) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -30; env.add(floor);
    this.env?.dispose(); this.env = this.pm.fromScene(env, 0.02, 1, 2000); paint.envMap = metal.envMap = this.env.texture; paint.needsUpdate = metal.needsUpdate = true;
  }
  // What makes a later world different: jellies, geysers and speed strips on the road, ghosts across it.
  tricks() {
    const { pads, ghosts, T } = this.W;
    this.padMs = pads.map((p) => {
      let m;
      if (p.kind === 'jelly') { const c = ['#ff3f8f', '#4fd06a', '#a05cff', '#ffb52e'][Math.floor(p.z) % 4]; m = new THREE.Mesh(merge([part(new THREE.SphereGeometry(2.4, 18, 8, 0, 6.2832, 0, 1.5708), c, [0, 0, 0], [0, 0, 0], [1, 0.55, 1])]), jellyMat); m.userData.jelly = 1; }
      else if (p.kind === 'geyser') { const P = [part(cyl(1.5, 2.3, 0.35, 12), '#6a5248', [0, 0.1, 0]), part(cyl(1.25, 1.25, 0.1, 12), '#ffd060', [0, 0.27, 0])]; for (let i = 0; i < 9; i++) P.push(part(lump(0.42, 0, 0.2, i), i % 2 ? '#7d6257' : '#58443c', [Math.cos(i * 0.698) * 1.9, 0.22, Math.sin(i * 0.698) * 1.9])); m = mesh(P); m.userData.steam = 1; }
      else { // chevrons laid along the slope of the road
        const pos = [], col = [], quad = (x0, x1, z0, z1, d, c) => { const v = (x, z) => [x, T.height(p.x + x, p.z + z) - p.y + 0.1, z], a = v(x0, z0), b = v(x1, z0 + d), e = v(x1, z1 + d), f = v(x0, z1); for (const q of [a, f, e, a, e, b]) { pos.push(...q); col.push(c.r, c.g, c.b); } }, W = new THREE.Color('#ffffff'), Y = new THREE.Color('#ff2f7d'), K = new THREE.Color('#2a1a6a');
        for (let i = 0; i < 6; i++) { const z0 = -3 + i, c = i % 2 ? Y : W; quad(-2.4, 0, z0, z0 + 1, 1, c); quad(0, 2.4, z0 + 1, z0 + 2, -1, c); } for (const x of [-2.7, 2.4]) for (let i = 0; i < 6; i++) quad(x, x + 0.3, -3 + i, -2 + i, 0, K);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m = new THREE.Mesh(g, stripMat);
      }
      m.position.set(p.x, p.y, p.z); m.visible = false; this.world.add(m); return m;
    });
    const sheet = ghosts.length && merge([shade(merge([part(new THREE.SphereGeometry(1.05, 14, 8, 0, 6.2832, 0, 1.5708), '#ffffff', [0, 1.9, 0]), part(cyl(1.05, 1.3, 1.5, 14), '#ffffff', [0, 1.15, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => part(cone(0.42, 0.75, 6), '#ffffff', [Math.cos(i * 1.047) * 0.9, 0.2, Math.sin(i * 1.047) * 0.9], [3.14, 0, 0]))]), 0.78, 1.05), part(ico(0.2, 1), '#2a1a3a', [-0.38, 2.15, -0.92], [0, 0, 0], [1, 1.5, 0.6]), part(ico(0.2, 1), '#2a1a3a', [0.38, 2.15, -0.92], [0, 0, 0], [1, 1.5, 0.6]), part(ico(0.24, 1), '#2a1a3a', [0, 1.55, -1.05], [0, 0, 0], [0.9, 1.2, 0.5]), part(ico(0.3, 0), '#ffffff', [-1.2, 1.5, -0.3]), part(ico(0.3, 0), '#ffffff', [1.2, 1.5, -0.3])]);
    this.ghostMs = ghosts.map(() => { const m = new THREE.Mesh(sheet, ghostMat); m.visible = false; m.userData.gone = 0; this.world.add(m); return m; });
  }
  squish(p) { const m = this.padMs[this.W.pads.indexOf(p)]; if (m) m.userData.hit = this.now; }
  scare(i) { this.ghostMs[i].userData.gone = this.now || 0.001; }
  updateTricks(pos, t, runT) {
    this.padMs.forEach((m, i) => { m.visible = m.position.z > pos.z - 15 && m.position.z < pos.z + 380; if (!m.visible) return; const q = t - (m.userData.hit ?? -9);
      if (m.userData.jelly) { const w = Math.sin(t * 4 + i) * 0.04 + (q < 1.5 ? -Math.cos(q * 22) * 0.5 * Math.exp(-q * 4) : 0); m.scale.set(1 - w * 0.4, 1 + w, 1 - w * 0.4); }
      if (m.userData.steam && this.puff && m.position.z < pos.z + 190 && Math.random() < 0.35) this.puff(m.position.x + Math.random() - 0.5, m.position.y + 0.4, m.position.z + Math.random() - 0.5, q < 0.6); });
    this.W.ghosts.forEach((g, i) => { const m = this.ghostMs[i], q = m.userData.gone ? t - m.userData.gone : 0; m.visible = g.z > pos.z - 10 && g.z < pos.z + 260 && q < 0.7; if (!m.visible) return; const x = ghostX(g, runT); m.position.set(x, this.W.T.height(x, g.z) + 0.5 + Math.sin(t * 2.6 + i) * 0.25 + q * 9, g.z); m.rotation.set(0, Math.cos(runT * g.w + g.ph) * 0.5, Math.sin(t * 3 + i) * 0.1); m.scale.setScalar(1.15 * (1 - q * 1.3)); });
  }
  // Far ridges and clouds, which travel with the camera.
  backdrop() {
    const th = this.th, tri = [], col = [], L = new THREE.Vector3(...th.sunDir).normalize(), A = new THREE.Vector3(), B = new THREE.Vector3(), c = new THREE.Color(), base = this.W.T.ground(0, this.W.level.length * 0.5);
    const face = (a, b, d, color) => { A.subVectors(b, a); B.subVectors(d, a); A.cross(B).normalize(); if (A.z > 0) A.negate(); c.set(color).multiplyScalar(0.86 + 0.2 * A.dot(L)); for (const v of [a, b, d]) { tri.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), rn = (i) => { const s = Math.sin(i * 91.7 + this.W.level.seed) * 9999; return s - Math.floor(s); };
    [[980, th.peaks[1], 150, 175], [820, th.peaks[0], 95, 130]].forEach(([dist, color, hi, w], q) => {
      for (let i = -9; i <= 9; i++) {
        const s = i * 31 + q * 700, x = i * w * 0.62 + (rn(s) - 0.5) * 60, z = dist - Math.abs(x) * 0.22, h = hi * (0.55 + rn(s + 1) * 0.75), hw = w * (0.55 + rn(s + 2) * 0.35), y0 = base - 40;
        if (th.mesa) { const tw = hw * 0.55, y = base + h * 0.8, l = V(x - hw, y0, z), r = V(x + hw, y0, z), a = V(x - tw, y, z + 10), b = V(x + tw, y, z + 10), m = V(x - hw * 0.1, y0, z - 45), n = V(x + tw * 0.1, y, z - 20); face(l, a, m, color); face(a, n, m, color); face(m, n, b, color); face(m, b, r, color); face(a, b, n, th.peaks[1]); continue; }
        const top = V(x + (rn(s + 3) - 0.5) * 30, base + h, z), l = V(x - hw, y0, z), r = V(x + hw, y0, z), m = V(x + (rn(s + 4) - 0.5) * hw * 0.6, y0, z - 50);
        face(l, top, m, color); face(m, top, r, color);
        if (th.peakTop) { const k = 0.34, f = V(0, -0.8, -2), a = top.clone().lerp(l, k).add(f), b = top.clone().lerp(m, k * 0.75).add(f), d = top.clone().lerp(r, k).add(f), t2 = top.clone().add(V(0, 1, -2)); face(a, t2, b, th.peakTop); face(b, t2, d, th.peakTop); }
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.back = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); this.back.frustumCulled = false; this.world.add(this.back); this.back2 = new THREE.Mesh(g, this.back.material); this.back2.frustumCulled = false; this.back2.rotation.y = Math.PI; this.back2.visible = false; this.world.add(this.back2);
    this.clouds = null;
    if (th.cloud) {
      const puff = shade(merge([[0, 0, 0, 13], [13, -2, 2, 9.5], [-13, -2, -1, 10], [5, 5, -3, 9], [-6, 4, 3, 8], [23, -4, 0, 6], [-23, -4, 1, 6]].map(([x, y, z, r], i) => part(lump(r, 1, 0.1, i + 40), th.cloud, [x, y, z], [0, i, 0], [1.15, 0.62, 1]))), 0.82, 1.06);
      this.clouds = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: th.cloud, emissiveIntensity: 0.28 }), 15); this.clouds.frustumCulled = false; this.world.add(this.clouds);
      this.cloudAt = [...Array(15)].map((_, i) => [rn(i + 300) * 1400, base + 125 + rn(i + 320) * 130, 260 + rn(i + 340) * 480, 0.7 + rn(i + 360) * 1.1, 2 + rn(i + 380) * 3, rn(i + 400) * 0.6 - 0.3]);
    }
  }
  signs() {
    const L = this.W.level.length, H = this.W.T.ground;
    for (let i = 1; i < 10; i++) for (const s of [-1, 1]) {
      const z = (L * i) / 10, x = s * (HALF_W + 3), y = H(x, z);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.5), new THREE.MeshLambertMaterial({ map: signTexture(`${(L * i / 10).toLocaleString()} m`), emissive: '#2a2a2a' }));
      b.position.set(x, y + 6.4, z); b.rotation.y = Math.PI - s * 0.35; this.world.add(b);
      const posts = mesh([part(cyl(0.16, 0.16, 6, 6), '#c8ccd0', [-2.6, 2.6, 0]), part(cyl(0.16, 0.16, 6, 6), '#c8ccd0', [2.6, 2.6, 0]), part(box(9.1, 3.6, 0.12), '#8d9499', [0, 6.4, 0.12])]);
      posts.position.set(x, y, z); posts.rotation.y = -s * 0.35; this.world.add(posts);
    }
  }
  finishLine() {
    const L = this.W.level.length, H = this.W.T.ground, w = 64, y = H(0, L), g = new THREE.Group();
    const tower = (x) => [part(box(3, 17, 3), '#d6232b', [x, 7, 0]), part(box(3.5, 1.4, 3.5), '#ffffff', [x, 4, 0]), part(box(3.5, 1.4, 3.5), '#ffffff', [x, 10, 0]), part(ico(1.6), '#ffc917', [x, 17, 0])];
    g.add(mesh([...tower(-w / 2), ...tower(w / 2)]));
    const ban = new THREE.Mesh(new THREE.BoxGeometry(w, 4.6, 0.6), new THREE.MeshLambertMaterial({ map: checker(28, 2), emissive: '#222' })); ban.position.y = 13; ban.castShadow = true; g.add(ban);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.4), new THREE.MeshBasicMaterial({ map: signTexture('Finish', '#d6232b', 740, 200) })); f.position.set(0, 13, -0.5); f.rotation.y = Math.PI; g.add(f);
    g.position.set(0, y, L); this.world.add(g); this.crowd(L);
    const geo = new THREE.PlaneGeometry(104, 7, 52, 3); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), L + p.getZ(i)) + 0.12);
    this.world.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: checker(52, 3), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
  }
  // People waiting past the finish line. They bounce, and go wild when you cross it.
  crowd(L) {
    const T = this.W.T, rn = (i) => { const s = Math.sin(i * 57.3 + 4.1) * 43758.5; return s - Math.floor(s); }, n = 84; this.cheer = 0; this.fans = [];
    const body = merge([part(box(0.62, 0.95, 0.4), '#ffffff', [0, 0.95, 0]), part(box(0.5, 0.5, 0.34), '#5a6272', [0, 0.25, 0]), part(box(0.17, 0.8, 0.17), '#ffffff', [-0.45, 1.6, 0], [0, 0, 0.35]), part(box(0.17, 0.8, 0.17), '#ffffff', [0.45, 1.6, 0], [0, 0, -0.35])]), head = part(ico(0.34, 1), '#ffffff', [0, 1.78, 0]);
    this.fanMs = [body, head].map((g) => { const m = new THREE.InstancedMesh(g, lambert, n); m.frustumCulled = false; m.castShadow = true; m.visible = false; this.world.add(m); return m; });
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, z = L + 5 + rn(i) * 66, x = T.roadX(z) + s * (ROAD_W + 4 + Math.floor(rn(i + 200) * 4) * 1.7); this.fans.push([x, T.ground(x, z), z, -s * 1.57 + (rn(i + 300) - 0.5) * 0.7, rn(i + 400) * 6.28, 0.85 + rn(i + 500) * 0.4]);
      this.fanMs[0].setColorAt(i, C.set(['#d6232b', '#2f8fff', '#ffc917', '#2fb56a', '#ff7a1a', '#a86bff', '#ffffff'][Math.floor(rn(i + 600) * 7)])); this.fanMs[1].setColorAt(i, C.set(['#f4c9a0', '#d99b6c', '#a86a42', '#6f4427'][Math.floor(rn(i + 700) * 4)]));
    }
  }
  // Rivers with their bridges, ramps and warning signs.
  crossings() {
    const T = this.W.T, th = this.th, [A, B, D] = th.bridge; this.waters = []; this.foams = []; const hwFoam = (r, j) => r.hw - 0.75 + Math.sin(j * 1.9) * 0.22;
    const board = (x, z, text) => {
      const y = T.ground(x, z), b = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.5), new THREE.MeshLambertMaterial({ map: signTexture(text, '#ffc917', 480, 200, '#15161a'), emissive: '#332800' }));
      b.position.set(x, y + 2.7, z - 0.08); b.rotation.y = Math.PI; const p = mesh([part(cyl(0.09, 0.09, 2.8, 6), '#8d9499', [0, 1.2, 0]), part(box(3.7, 1.6, 0.08), '#8d9499', [0, 2.7, 0])]); p.position.set(x, y, z); this.world.add(b, p);
    };
    const deck = (x, z, half, len, y, thin) => {
      const P = [], n = Math.round(len / 1.25);
      for (let i = 0; i < n; i++) P.push(part(box(half * 2, 0.4 - (i % 3) * 0.02, len / n - 0.05), i % 2 ? A : B, [x, y - 0.17, z - len / 2 + (i + 0.5) * (len / n)]));
      P.push(part(box(half * 2 - 0.3, 0.2, len - 0.3), '#4a3524', [x, y - 0.4, z])); // beams under the planks
      for (const s of [-1, 1]) {
        if (!thin) { P.push(part(box(0.14, 0.14, len), D, [x + s * (half + 0.25), y + 1.15, z])); for (let q = 1; q < 8; q++) P.push(part(box(0.12, 0.9, 0.12), D, [x + s * (half + 0.25), y + 0.7, z - len / 2 + (len * q) / 8])); }
        P.push(part(box(0.3, 0.5, len), D, [x + s * half, y + 0.12, z]));
        if (!thin) for (const e of [-1, 0, 1]) P.push(part(box(0.6, e ? 2.4 : 1.4, 0.6), D, [x + s * (half + 0.25), y + 0.5, z + e * (len / 2 - 0.5)]), part(cyl(0.45, 0.6, 5, 7), B, [x + s * (half - 1.2), y - 2.8, z + e * len * 0.27]));
      }
      const m = mesh(P); m.receiveShadow = true; this.world.add(m);
    };
    for (const r of T.rivers) {
      const g = new THREE.PlaneGeometry(330, r.w + 5, 60, 6); g.rotateX(-Math.PI / 2); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + T.midZ(r, p.getX(i)) - r.z); } const w = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: th.water, flatShading: true, shininess: 140, specular: th.lava ? '#ffd060' : th.blueGlow ? '#ffffff' : th.glow ? '#e9ffb0' : '#ffffff', transparent: true, opacity: 0.93, vertexColors: true, emissive: th.lava ? '#c22a00' : th.blueGlow ? '#0f6fb0' : th.glow ? '#2f8f1f' : '#000' }));
      { // Deep in the middle, pale at the edges.
        const p = g.attributes.position, c = new Float32Array(p.count * 3), hw = r.hw; for (let i = 0; i < p.count; i++) { const e = Math.min(1, Math.abs(p.getZ(i) + r.z - T.midZ(r, p.getX(i))) / hw), k = 0.62 + 0.5 * e * e; c[i * 3] = k + e ** 4 * 0.25; c[i * 3 + 1] = k + e ** 4 * 0.2; c[i * 3 + 2] = k + e ** 4 * 0.1; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      w.position.set(0, r.water, r.z); this.world.add(w); this.waters.push(w);
      // Foam along both banks.
      const fp = [], N = 90; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const at = (j, o) => { const X = -110 + (220 * j) / N; return [X, r.water + 0.2, T.midZ(r, X) + s * (hwFoam(r, j) + o)]; }, a = at(i, 0), b = at(i + 1, 0), c = at(i + 1, 0.55), d = at(i, 0.55); fp.push(...a, ...b, ...c, ...a, ...c, ...d); }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
      const foam = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: th.lava ? '#ffd23f' : th.blueGlow ? '#ffffff' : th.glow ? '#e4ffb8' : '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); this.world.add(foam); this.foams.push(foam);
      if (!r.ramp) { deck(r.x, r.z, ROAD_W + 0.4, r.w + 10, r.bank + 0.1); for (const s of [-1, 1]) { const z = r.z - r.hw - 55; board(T.roadX(z) + s * (ROAD_W + 3), z, 'Bridge'); } }
      if (r.log) { deck(r.log.x, T.midZ(r, r.log.x), LOG_W, r.w + 10, r.bank + 0.1, true); board(r.log.x + 4.5, r.z - r.hw - 26, 'Slow bridge'); }
    }
    for (const q of T.ramps) {
      const pos = [], col = [], n = 10, C1 = new THREE.Color('#ffc917'), C2 = new THREE.Color('#1b1d22'), C3 = new THREE.Color('#d6232b');
      const quad = (a, b, c, d, k) => { for (const v of [a, b, c, a, c, d]) { pos.push(...v); col.push(k.r, k.g, k.b); } };
      for (let i = 0; i < n; i++) {
        const za = q.z0 + (q.len * i) / n, zb = q.z0 + (q.len * (i + 1)) / n - (i === n - 1 ? 0.01 : 0), ya = T.height(q.x, za) + 0.06, yb = T.height(q.x, zb) + 0.06, W = RAMP_W + 0.3, l = q.x - W, r = q.x + W, k = i % 2 ? C2 : C1;
        quad([l, ya, za], [l, yb, zb], [q.x, yb, zb], [q.x, ya, za], k); quad([q.x, ya, za], [q.x, yb, zb], [r, yb, zb], [r, ya, za], k);
        for (const x of [l, r]) quad([x, ya - 4, za], [x, ya, za], [x, yb, zb], [x, yb - 4, zb], C3);
        if (i === n - 1) quad([l, yb - 4, zb], [l, yb, zb], [r, yb, zb], [r, yb - 4, zb], C3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, twoSided); m.castShadow = m.receiveShadow = true; this.world.add(m);
      if (q.river) for (const s of [-1, 1]) for (const back of [28, 85]) { const z = q.z0 - back; board(T.roadX(z) + s * (ROAD_W + 3), z, 'Jump!'); }
      else board(q.x + (q.x > T.roadX(q.z0) ? 1 : -1) * 6.5, q.z0 - 6, 'Jump!');
    }
  }
  // The strip of road inside one terrain chunk.
  paveRoad(m, i) {
    const T = this.W.T, H = T.ground, dz = CH / ROWS, z0 = i * CH, cols = RX.length - 1, n = ROWS * cols * 6;
    if (!m.userData.road) {
      const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const r = new THREE.Mesh(g, roadMat); r.receiveShadow = true; r.frustumCulled = false; m.add(r); m.userData.road = r;
    }
    const { position: p, normal: q, color: c } = m.userData.road.geometry.attributes, pal = this.roadPal; let o = 0;
    for (let r = 0; r < ROWS; r++) {
      let a = z0 + r * dz, b = a + dz; const rq = T.riverNear(a), LV = this.W.level.length;
      // Stop exactly at the bridge deck. Overlapping it made the two flicker.
      if (rq) { const e0 = rq.z - rq.hw - (rq.ramp ? 1.5 : 5), e1 = rq.z + rq.hw + (rq.ramp ? 1.5 : 5); if (a < e0 && b > e0) b = e0; else if (a < e1 && b > e1) a = e1; else if (a >= e0 && b <= e1) b = a; }
      const xa = T.roadX(a), xb = T.roadX(b), ya = H(xa, a) + 0.07, yb = H(xb, b) + 0.07;
      const gone = b - a < 0.01 || a > LV + 200, l = Math.hypot(yb - ya, b - a) || 1, ny = gone ? 1 : (b - a) / l, nz = -(yb - ya) / l;
      for (let k = 0; k < cols; k++) {
        const kind = RC[k], bare = kind === 2 && ((i * ROWS + r) >> 1) % 2; if (this.th.rainbow && (kind === 0 || kind === 4 || bare)) C.setHSL((((RX[k] + RX[k + 1]) / 2 + ROAD_W) / (ROAD_W * 2)) * 0.8, 0.95, 0.6 + 0.05 * Math.sin((i * ROWS + r) * 0.8)); else C.copy(pal[bare ? 0 : kind]); const j = kind === 1 || kind === 2 ? 1 : 0.97 + 0.05 * ((r * 7 + k * 3 + i) % 3) / 2;
        const x0 = RX[k], x1 = RX[k + 1], v = [[xa + x0, ya, a], [xb + x0, yb, b], [xa + x1, ya, a], [xa + x1, ya, a], [xb + x0, yb, b], [xb + x1, yb, b]];
        for (const t of v) { p.setXYZ(o, t[0], gone ? -999 : t[1], t[2]); q.setXYZ(o, 0, ny, nz); c.setXYZ(o, C.r * j, C.g * j, C.b * j); o++; }
      }
    }
    p.needsUpdate = q.needsUpdate = c.needsUpdate = true;
  }
  // A row of flags across the track at the best distance so far.
  setBest(d) {
    if (this.best) { this.world.remove(this.best); this.best = null; }
    if (d < 30 || d >= this.W.level.length) return;
    const parts = [];
    for (let x = -48; x <= 48; x += 6) { const y = this.W.T.ground(x, d); parts.push(part(cyl(0.06, 0.06, 2.4, 5), '#ffffff', [x, y + 1.2, d]), part(box(1.1, 0.7, 0.05), (x / 6) % 2 ? '#ffc917' : '#ff7a1a', [x + 0.55, y + 2, d])); }
    this.best = mesh(parts); this.world.add(this.best);
  }
  chunk(i) {
    let m = this.free.pop();
    const cols = XS.length - 1, n = cols * ROWS * 6;
    if (!m) {
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; m.frustumCulled = false;
    }
    this.world.add(m);
    const { position, normal, color } = m.geometry.attributes, pa = position.array, na = normal.array, ca = color.array;
    const H = this.W.T.ground, dz = CH / ROWS, z0 = i * CH, hs = [];
    for (let r = 0; r <= ROWS; r++) hs.push(XS.map((x) => H(x, z0 + r * dz)));
    let o = 0;
    const T = this.W.T; let rowX = 0, rowAvg = 0, rv = null;
    const tri = (x1, y1, z1, x2, y2, z2, x3, y3, z3, seed) => {
      const ax = x2 - x1, ay = y2 - y1, az = z2 - z1, bx = x3 - x1, by = y3 - y1, bz = z3 - z1;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const k = noise2(x1 / 18, z1 / 18, 5) * 0.5 + 0.5;
      C.copy(this.pal[0]).lerp(this.pal[k > 0.5 ? 1 : 2], Math.abs(k - 0.5) * 1.6);
      const st = Math.min(1, Math.max(0, (0.93 - ny) * 7)); C.lerp(this.steep, st); if (st > 0.35) C.multiplyScalar(0.9 + 0.16 * Math.sin(y1 * 1.9 + k * 3)); // rock layers
      const mx = (x1 + x2 + x3) / 3, mz = (z1 + z2 + z3) / 3, my = (y1 + y2 + y3) / 3;
      const verge = Math.abs(mx - rowX) - ROAD_W; if (verge < 3.4) C.lerp(this.roadPal[3], 0.55 * (1 - Math.max(0, verge) / 3.4));
      if (rv) { const d = Math.abs(mz - T.midZ(rv, mx)) - rv.hw; if (d < 7) C.lerp(this.bank, Math.min(1, (7 - d) / 6) * 0.85); }
      // Hollows sit in shade and crests catch the light.
      const ao = Math.max(-0.16, Math.min(0.13, (my - rowAvg) * 0.022));
      const j = 1 + ao - 0.04 + 0.08 * (((Math.sin(seed * 127.1) * 43758.5) % 1 + 1) % 1);
      const P3 = [x1, y1, z1, x2, y2, z2, x3, y3, z3];
      for (let q = 0; q < 9; q++) { pa[o + q] = P3[q]; na[o + q] = q % 3 === 0 ? nx : q % 3 === 1 ? ny : nz; ca[o + q] = (q % 3 === 0 ? C.r : q % 3 === 1 ? C.g : C.b) * j; }
      o += 9;
    };
    const mid = (cols / 2) | 0, avg = hs.map((h) => { let q = 0; for (let c = mid - 12; c <= mid + 12; c++) q += h[c]; return q / 25; });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
      if (!c) { const zm = z0 + (r + 0.5) * dz; rowX = T.roadX(zm); rowAvg = (avg[r] + avg[r + 1]) / 2; rv = T.riverNear(zm); }
      const x0 = XS[c], x1 = XS[c + 1], a = z0 + r * dz, b = a + dz, s = (i * ROWS + r) * 61 + c;
      const h00 = hs[r][c], h10 = hs[r][c + 1], h01 = hs[r + 1][c], h11 = hs[r + 1][c + 1];
      tri(x0, h00, a, x0, h01, b, x1, h10, a, s); tri(x1, h10, a, x0, h01, b, x1, h11, b, s + 0.5);
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
    this.paveRoad(m, i);
    return m;
  }
  hide(i) { this.hidden.add(i); this.propZ = -1e9; }
  resetRun(gemsTaken) { this.hidden.clear(); this.ghostMs.forEach((m) => (m.userData.gone = 0)); this.propZ = -1e9; this.gemMs.forEach((m) => { m.userData.gone = gemsTaken.includes(m.userData.id); m.visible = !m.userData.gone; }); this.prizeT = -9; this.prize.visible = false; }
  // A gem you just earned leaps out of the car.
  winGem(id = -1) { const m = this.gemMs.find((q) => q.userData.id === id); if (m) { m.userData.gone = true; m.visible = false; } this.prizeT = this.now || 0; }
  props(z) {
    const cnt = {}; for (const k in this.sets) cnt[k] = this.sets[k].map(() => [0, 0]);
    const put = (o, scale) => {
      const set = this.sets[o.kind], v = Math.floor(o.v * set.length) % set.length, far = o.kind !== 'tuft' && o.z - z > NEAR ? 1 : 0, m = set[v][far], n = cnt[o.kind][v][far];
      if (n >= m.instanceMatrix.count) return;
      Q.setFromAxisAngle(UP, o.rot); M.compose(P.set(o.x, o.y - 0.12, o.z), Q, S.setScalar(scale)); m.setMatrixAt(n, M);
      const j = 0.84 + ((o.v * 97) % 1) * 0.3, w = (((o.v * 57) % 1) - 0.5) * (o.kind === 'tree' || o.kind === 'tuft' ? 0.16 : 0.04); m.setColorAt(n, C.setRGB(j * (1 + w), j, j * (1 - w))); cnt[o.kind][v][far]++;
    };
    const { obs, scenery, tufts } = this.W;
    for (const o of tufts) if (o.z > z - 15 && o.z < z + 150) put(o, o.s);
    for (let i = 0; i < obs.length; i++) { const o = obs[i]; if (o.z > z - this.tail && o.z < z + VIEW && !this.hidden.has(i)) put(o, o.s); }
    for (const o of scenery) if (o.z > z - this.tail && o.z < z + VIEW) put(o, o.s);
    for (const k in this.sets) this.sets[k].forEach((pair, v) => pair.forEach((m, f) => { m.count = cnt[k][v][f]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }));
  }
  update(pos, t, dt, taken, runT = t) {
    this.updateTricks(pos, t, runT);
    const a = Math.floor((pos.z - this.tail) / CH), b = Math.floor((pos.z + VIEW) / CH);
    for (const [i, m] of this.chunks) if (i < a || i > b) { this.world.remove(m); this.free.push(m); this.chunks.delete(i); }
    for (let i = a; i <= b; i++) if (!this.chunks.has(i)) this.chunks.set(i, this.chunk(i));
    if (Math.abs(pos.z - this.propZ) > 25) { this.propZ = pos.z; this.props(pos.z); }
    let n = 0; S.setScalar(1);
    const co = this.W.coins;
    for (let i = 0; i < co.length && n < 160; i++) { const c = co[i]; if (c.z < pos.z - 12 || taken?.[i]) continue; if (c.z > pos.z + 380) break; M.compose(P.set(c.x, c.y + Math.sin(t * 3 - c.z * 0.25) * 0.14, c.z), Q.setFromAxisAngle(UP, t * 3 - c.z * 0.13), S); this.coinM.setMatrixAt(n++, M); }
    this.coinM.count = n; this.coinM.instanceMatrix.needsUpdate = true;
    for (const f of this.foams) { f.position.y = Math.sin(t * 1.4) * 0.05; f.material.opacity = 0.6 + 0.2 * Math.sin(t * 1.4); }
    for (const w of this.waters) if (Math.abs(w.position.z - pos.z) < 330) { const p = w.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(t * 1.7 + p.getX(i) * 0.31) * 0.14 + Math.sin(t * 1.2 + p.getZ(i) * 0.7 + i) * 0.12); p.needsUpdate = true; }
    this.now = t;
    { const near = pos.z > this.W.level.length - 380, wild = this.cheer; for (const m of this.fanMs) m.visible = near; if (near) { this.fans.forEach(([x, y, z, a, ph, s], i) => { const h = Math.abs(Math.sin(t * (wild ? 7.5 : 3.6) + ph)) * (wild ? 1.1 : 0.28); M.compose(P.set(x, y + h, z), Q.setFromAxisAngle(UP, a + (wild ? Math.sin(t * 5 + ph) * 0.3 : 0)), S.setScalar(s)); for (const m of this.fanMs) m.setMatrixAt(i, M); }); for (const m of this.fanMs) m.instanceMatrix.needsUpdate = true; } }
    for (const m of this.gemMs) { m.visible = !m.userData.gone && m.position.z > pos.z - 14 && m.position.z < pos.z + 420; if (m.visible) { m.position.y = m.userData.y + Math.sin(t * 2.2 + m.userData.id) * 0.22; spinGem(m, t + m.userData.id * 2, this.cam.position); } }
    const w = (t - this.prizeT) / 1.25; this.prize.visible = w >= 0 && w < 1;
    if (this.prize.visible) { const k = 1 - (1 - Math.min(1, w * 2)) ** 3; this.prize.position.set(pos.x, pos.y + 1.6 + k * 2.3, pos.z); this.prize.scale.setScalar(1.15 * k * Math.min(1, (1 - w) * 4) + 0.001); spinGem(this.prize, t, this.cam.position, 5); }
    this.sun.position.copy(pos).add(this.sunOff); this.sun.position.z += 25; this.sun.target.position.copy(pos); this.sun.target.position.z += 25;
    wind.value = t; this.sky.position.copy(this.cam.position); this.back.position.set(this.cam.position.x * 0.9, 0, this.cam.position.z); this.back2.position.copy(this.back.position);
    if (this.clouds) { this.clouds.position.set(this.cam.position.x, 0, this.cam.position.z); this.cloudAt.forEach((c, i) => { const x = ((((c[0] + t * c[4]) % 1400) + 1400) % 1400) - 700; M.compose(P.set(x, c[1], c[2]), Q.setFromAxisAngle(UP, c[5]), S.setScalar(c[3])); this.clouds.setMatrixAt(i, M); }); this.clouds.instanceMatrix.needsUpdate = true; }
    if (this.earth) { this.earth.position.set(this.cam.position.x + 230, this.cam.position.y + 250, this.cam.position.z + 620); this.earth.rotation.y = t * 0.03; }
    if (this.flakes) {
      const p = this.flakes.geometry.attributes.position, s = this.flakeSeed, c = this.cam.position, B = 60, w = (v) => ((v % B) + B) % B;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, c.x - 30 + w(s[i * 3] * B + t * 2 - c.x), c.y - 25 + w(s[i * 3 + 1] * B + (this.th.ash ? t * 3 : -t * 5) - c.y), c.z - 10 + w(s[i * 3 + 2] * B - c.z));
      p.needsUpdate = true;
    }
  }
  // over: something with a scene and a camera of its own, drawn on top.
  render(over) { this.r.render(this.scene, this.cam); if (over) { this.r.autoClear = false; this.r.clearDepth(); this.r.render(over.scene, over.cam); this.r.autoClear = true; } }
}
