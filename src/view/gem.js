// A brilliant-cut diamond. Light is really bent and bounced between its facets, so it flashes as it turns.
import * as THREE from 'three';

const at = (r, y, a) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
function cut() {
  const E = Math.PI / 4, T = [], G = [], P = [], C = new THREE.Vector3(0, -1.04, 0), top = new THREE.Vector3(0, 0.42, 0), tris = [];
  for (let k = 0; k < 8; k++) { T.push(at(0.6, 0.42, k * E)); G.push(at(1, 0, (k + 0.5) * E)); P.push(at(0.61, -0.48, k * E)); }
  for (let k = 0; k < 8; k++) { const n = (k + 1) % 8; tris.push([top, T[k], T[n]], [T[k], T[n], G[k]], [G[k], G[n], T[n]], [G[k], G[n], P[n]], [P[k], P[n], G[k]], [P[k], P[n], C]); }
  const pos = [], nor = [], planes = [], a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(0, -0.2, 0);
  for (const t of tris) {
    const n = a.subVectors(t[1], t[0]).cross(b.subVectors(t[2], t[0])).normalize().clone();
    if (n.dot(b.subVectors(t[0], mid)) < 0) { n.negate(); [t[1], t[2]] = [t[2], t[1]]; }
    for (const v of t) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); }
    if (!planes.some((q) => q.x * n.x + q.y * n.y + q.z * n.z > 0.9999)) planes.push(new THREE.Vector4(n.x, n.y, n.z, n.dot(t[0])));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return { g, planes, points: [...T, ...G, ...P, C] };
}
export const { g: gemGeo, planes: gemPlanes, points: gemPoints } = cut();

export const gemMat = new THREE.ShaderMaterial({
  uniforms: { pl: { value: gemPlanes }, enc: { value: 0 } },
  vertexShader: `varying vec3 vP, vN, vC; varying mat3 vM;
    void main(){ vP = position; vN = normal; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vM = mat3(modelMatrix); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec4 pl[${gemPlanes.length}]; uniform float enc; varying vec3 vP, vN, vC; varying mat3 vM;
    // A jeweller's light box: dark room, blue walls, a few hard white lamps.
    float lamp(vec3 d, vec3 l, float a){ return smoothstep(a, a + .035, dot(d, normalize(l))); }
    vec3 room(vec3 d){
      vec3 c = mix(vec3(.0, .035, .16), vec3(.05, .5, .95), smoothstep(-.7, .75, d.y));
      c += vec3(.12, .75, 1.) * .8 * smoothstep(.25, .9, sin(atan(d.z, d.x) * 5. + d.y * 4.));
      c += vec3(1., 1.05, 1.1) * (5. * lamp(d, vec3(.5, .8, -.6), .93) + 4. * lamp(d, vec3(-.7, .5, -.5), .95) + 3.5 * lamp(d, vec3(.1, .25, -1.), .965) + 4. * lamp(d, vec3(-.3, .9, .5), .94) + 3. * lamp(d, vec3(.9, .1, .4), .95) + 2.5 * lamp(d, vec3(-.8, -.2, .6), .95) + 2. * lamp(d, vec3(.2, -.8, -.5), .94));
      return c;
    }
    vec3 W(vec3 d){ return normalize(vM * d); }
    void main(){
      vec3 N = normalize(vN), V = normalize(vP - vC), ro = vP, rd = refract(V, N, .48), c = vec3(0.); float w = 1., far = 0.;
      for (int b = 0; b < 4; b++) {
        float t = 9.; vec3 n = N;
        for (int i = 0; i < ${gemPlanes.length}; i++) { float k = dot(pl[i].xyz, rd); if (k > .0001) { float q = (pl[i].w - dot(pl[i].xyz, ro)) / k; if (q < t) { t = q; n = pl[i].xyz; } } }
        ro += rd * max(t, 0.); far += max(t, 0.);
        vec3 o = refract(rd, -n, 2.08); float f = 1.;
        if (dot(o, o) > .01) { f = .12 + .88 * pow(1. - max(dot(o, n), 0.), 4.);
          // Red, green and blue bend by slightly different amounts, which gives the rainbow fire.
          c += w * (1. - f) * exp(-far * vec3(.5, .1, .03)) * vec3(room(W(refract(rd, -n, 2.02) + n * .001)).r, room(W(o)).g, room(W(refract(rd, -n, 2.13) + n * .001)).b); }
        w *= f; rd = reflect(rd, n);
      }
      c += w * exp(-far * vec3(.5, .1, .03)) * room(W(rd));
      float fr = .1 + .9 * pow(1. - max(dot(-V, N), 0.), 5.); c = mix(c, room(W(reflect(V, N))), fr) + vec3(.0, .035, .07);
      c = c * 1.25 / (1. + c * .32);
      gl_FragColor = vec4(enc > .5 ? pow(clamp(c, 0., 1.), vec3(1. / 2.2)) : c, 1.);
      #include <colorspace_fragment>
    }`,
});

function dot(draw, s = 128) { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let mats;
function sparkle() {
  if (mats) return mats;
  const soft = dot((x, h) => { const g = x.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, '#ffffffd0'); g.addColorStop(0.4, '#c8f3ff70'); g.addColorStop(1, '#8fdcff00'); x.fillStyle = g; x.fillRect(0, 0, h * 2, h * 2); });
  const star = dot((x, h) => { x.translate(h, h); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -h); x.quadraticCurveTo(3, -3, h, 0); x.quadraticCurveTo(3, 3, 0, 0); x.fill(); } });
  return (mats = { halo: new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, fog: false }), star: new THREE.SpriteMaterial({ map: star, color: '#f2fdff', transparent: true, depthWrite: false, fog: false }) });
}
export function makeGem(size = 1.35) {
  const g = new THREE.Group(), m = new THREE.Mesh(gemGeo, gemMat), { halo, star } = sparkle(); m.castShadow = true;
  const h = new THREE.Sprite(halo); h.scale.setScalar(5); h.renderOrder = 1;
  const stars = [[0.62, 0.4, 0.1], [-0.75, 0.05, 1.3], [0.2, -0.45, 2.5]].map(([x, y, p]) => { const s = new THREE.Sprite(star); s.position.set(x, y, 0); s.userData.p = p; s.renderOrder = 2; g.add(s); return s; });
  g.add(h, m); g.scale.setScalar(size); g.userData = { m, h, stars, size }; return g;
}
export function spinGem(g, t, cam, speed = 1.7) {
  const { m, h, stars } = g.userData;
  m.rotation.set(Math.sin(t * 1.1) * 0.16, t * speed, Math.cos(t * 0.9) * 0.16, 'ZXY'); h.scale.setScalar(4.6 + Math.sin(t * 3) * 0.5);
  // Glints sit on the side facing the camera and take turns to flash.
  const a = Math.atan2(cam.x - g.position.x, cam.z - g.position.z);
  for (const s of stars) { const p = s.userData.p, k = Math.max(0, Math.sin(t * 2.6 + p * 2)) ** 6, x = p < 1 ? 0.62 : p < 2 ? -0.75 : 0.2; s.position.x = Math.cos(a) * x + Math.sin(a) * 1.05; s.position.z = -Math.sin(a) * x + Math.cos(a) * 1.05; s.scale.setScalar(0.001 + k * 1.15); }
}

// Film one turn of the same diamond for the menus. It repeats every eighth of a turn, so that is all we need.
export function filmGem(r, frames = 24, px = 96) {
  const S = px * 2, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), tilt = new THREE.Group(), m = new THREE.Mesh(gemGeo, gemMat), rt = new THREE.WebGLRenderTarget(S, S);
  tilt.rotation.set(0.12, 0, -0.16); tilt.position.y = 0.27; tilt.add(m); scene.add(tilt); cam.position.set(0, 1.5, 5.1); cam.lookAt(0, 0, 0);
  const buf = new Uint8Array(S * S * 4), one = document.createElement('canvas'), out = document.createElement('canvas'); one.width = one.height = S; out.width = px * frames; out.height = px;
  const a = one.getContext('2d'), b = out.getContext('2d'), img = a.createImageData(S, S), clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha();
  b.imageSmoothingQuality = 'high'; gemMat.uniforms.enc.value = 1; r.setClearColor(0, 0);
  for (let i = 0; i < frames; i++) {
    m.rotation.y = (i / frames) * (Math.PI / 4); r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, S, S, buf);
    for (let y = 0; y < S; y++) img.data.set(buf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    a.putImageData(img, 0, 0); b.drawImage(one, i * px, 0, px, px);
  }
  r.setRenderTarget(null); r.setClearColor(clear, alpha); gemMat.uniforms.enc.value = 0; rt.dispose();
  return out.toDataURL();
}
