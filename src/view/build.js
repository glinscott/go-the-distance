import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tmp = new THREE.Color();
// A coloured primitive, ready to merge. p = position, r = rotation, s = scale.
export function part(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
  g.computeVertexNormals();
  tmp.set(color);
  g.userData = { c: color };
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export const merge = (parts) => mergeGeometries(parts);
const rand = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// A lumpy ball: the same corner always moves the same way, so no cracks open up.
export function lump(r, detail = 1, amount = 0.16, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (rand(Math.round(x * 50) + Math.round(y * 50) * 3.1 + Math.round(z * 50) * 7.7 + seed) - 0.5) * 2 * amount;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return g;
}
// One pine tier with a ragged, drooping skirt.
export function skirt(r, h, seed = 1, n = 10) {
  const g = new THREE.ConeGeometry(r, h, n, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) {
    const a = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / 6.2832 + 1) * n) % n, k = a % 2 ? 0.74 : 1.06 + rand(a + seed) * 0.12;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + (a % 2 ? h * 0.16 : -h * 0.06), p.getZ(i) * k);
  }
  return g;
}
// Darken towards the bottom and warm the top, as light through leaves does.
export function shade(g, lo = 0.62, hi = 1.12, from = null, to = null) {
  const p = g.attributes.position, c = g.attributes.color; g.computeBoundingBox();
  const a = from ?? g.boundingBox.min.y, b = to ?? g.boundingBox.max.y;
  for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - a) / (b - a))), k = lo + (hi - lo) * t; c.setXYZ(i, c.getX(i) * k * (1 + 0.06 * t), c.getY(i) * k, c.getZ(i) * k * (1 - 0.1 * t)); }
  return g;
}
// Recolour faces that point up: snow on rocks, moss on stone.
export function cap(g, color, ny = 0.55) {
  tmp.set(color); const n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) if (n.getY(i) > ny) c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  return g;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
export const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x666666 });
// Plants lean in the wind. Phase comes from where each one stands.
export const wind = { value: 0 };
export const leafy = new THREE.MeshLambertMaterial({ vertexColors: true });
leafy.onBeforeCompile = (s) => {
  s.uniforms.uT = wind;
  s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17, up = max(transformed.y, 0.); up = up * up * .0045 + up * .008;
      transformed.x += (sin(uT * 1.5 + ph) + .4 * sin(uT * 3.7 + ph * 2.)) * up; transformed.z += cos(uT * 1.2 + ph) * up * .7;
    #endif`);
};
// Fine grain so big faces do not look blank up close.
export const grain = (mat, size, amount) => {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = `varying vec3 vW;
      float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float far = 1. - smoothstep(25., 130., length(vViewPosition)); vec2 g = vW.xz * ${size.toFixed(2)};
        diffuseColor.rgb *= 1. + ${amount.toFixed(3)} * ((nn(g) - .5) * 1.1 + (nn(g * 3.7) - .5) * .9 * far + (nn(g * .13) - .5) * 1.3); }`);
  };
  mat.customProgramCacheKey = () => 'grain' + size + '_' + amount;
  return mat;
};
// Painted and polished metal, lit by the sky.
export const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.42 });
export const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.7, envMapIntensity: 1.15 });
const METALS = new Set(['#f5b71c', '#ffe08a', '#d6dade', '#d9dde0', '#aeb4ba', '#8e949b', '#aeb6bf', '#8f9499', '#c9d2da', '#fff0b0', '#c98a10', '#ff9a3c']);
export function painted(parts) {
  const m = parts.filter((p) => METALS.has(p.userData.c)), o = parts.filter((p) => !METALS.has(p.userData.c)), g = new THREE.Group();
  if (o.length) g.add(mesh(o, paint)); if (m.length) g.add(mesh(m, metal));
  return g;
}
export const mesh = (parts, mat = lambert) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; return m; };
// Side profile (z forward, y up) pushed out to a width.
export function profile(pts, w, bevel = 0.06) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2);
  return g;
}
