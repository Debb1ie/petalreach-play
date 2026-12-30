import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { areaMix, areaAt, edgeR, terrainH, landH, caveH, pathMask, pondDist, bridgeY, islandAt, groundHeight, noise, rng, smooth } from '/shared/world.js';
import { U, NOISE, patch, rockMaterial, toonMaterial, SUN, ENV, ENVU } from './materials.js';
import * as TX from './textures.js';

/** World texture: R height, G path, B grass density, A land. Also returns the minimap picture. */
export async function bakeWorld(R, progress) {
  const N = R.id === 'dawn' || R.areas ? 1024 : R.type === 'isles' ? 896 : R.type === 'cave' ? 384 : 512, dawn = R.id === 'dawn', isles = R.type === 'isles', cave = R.type === 'cave';
  const d = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, s = R.size / N, zero = hf(-60), px = c => c.map(v => Math.pow(Math.min(1, v * 1.7), 1 / 2.2) * 255), lawn = dawn ? [118, 158, 62] : px(R.env.lawn[1]), pave = px(R.env.lawn[1].map((v, i) => (v * 0.35 + 0.28) * R.env.path[i])), rock = px(R.env.stone);
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N), wet = { ice: [196, 226, 244], lava: [255, 120, 40], bog: [70, 88, 84] };
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = R.minX + (i + 0.5) * s, z = R.minZ + (j + 0.5) * s, k = (j * N + i) * 4, hit = islandAt(x, z);
      if (!hit && isles) { d[k] = zero; continue; }
      const h = isles ? terrainH(hit.is, x, z, hit.t) : cave ? caveH(R, x, z) : landH(R, x, z), p = hit ? pathMask(x, z) : 0, pd = pondDist(x, z);
      let g = (1 - smooth(0.12, 0.5, p)) * smooth(1.0, 1.12, pd) * (hit ? 1 - smooth(0.985, 1, hit.t) : 0);
      d[k] = hf(h); d[k + 1] = hf(p); d[k + 2] = hf(g); d[k + 3] = hf(1);
      // many countries: bare ground keeps its own colour (A below 0.5), and the beach has no grass
      let turf = lawn; if (R.areas) { const [a, b, q, c] = areaMix(R, x, z), A = R.areas[a], B = R.areas[b], t = hit ? hit.t : 1, thick = ((A.grass * (1 - q) + B.grass * q) * (1 - c) + c) * (1 - smooth(0.82, 0.87, t + (noise(x * 0.05, z * 0.05) - 0.5) * 0.05)); d[k + 2] = hf(g * thick); if (pd > 1.12) d[k + 3] = hf(0.2); const s = smooth(0.83, 0.88, t); turf = px([0, 1, 2].map(n => { let v = A.color[n] * (1 - q) + B.color[n] * q; v += (R.heartColor.color[n] - v) * c; return v + ([0.58, 0.46, 0.27][n] - v) * s; })); if (h < -11) { const deep = smooth(-11, -17, h); im.data[k] = 122 - deep * 40; im.data[k + 1] = 178 - deep * 36; im.data[k + 2] = 196 - deep * 26; im.data[k + 3] = 255; continue; } }
      if (!hit && cave) continue;
      const w = pd < 1.02, n = noise(x * 0.12, z * 0.12) * 26 + (isles ? (terrainH(hit.is, x + 1.5, z, hit.t) - h) * 40 : 0), e = R.areas ? 1 : hit ? (hit.t > 0.96 ? 0.62 : 1) : 0.7;
      const pc = [0, 1, 2].map(q => pave[q] * p + (hit || R.areas ? turf[q] : rock[q]) * (1 - p) + n * 0.7 - 9), c = w ? (dawn || isles ? [74, 158, 190] : wet[R.ponds.find(o => Math.hypot(o.x - x, o.z - z) < o.r * 1.03)?.kind] ?? [74, 158, 190]) : dawn ? [118 + n + p * 82, 158 + n - p * 6, 62 + n * 0.5 + p * 62] : pc;
      im.data[k] = c[0] * e; im.data[k + 1] = c[1] * e; im.data[k + 2] = c[2] * e; im.data[k + 3] = 255;
    }
    if (j % 64 === 0) { progress(j / N); await new Promise(r => setTimeout(r)); }
  }
  U.map.value?.dispose(); const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.map.value = t;
  cx.putImageData(im, 0, 0); const P = (x, z) => [(x - R.minX) / s, (z - R.minZ) / s];
  cx.lineCap = 'butt'; for (const b of R.bridges) for (const [c, w] of [['#5a3c22', 11], ['#c39a63', 7]]) { cx.strokeStyle = c; cx.lineWidth = w * N / 1024; cx.beginPath(); cx.moveTo(...P(b.x1, b.z1)); cx.lineTo(...P(b.x2, b.z2)); cx.stroke(); }
  for (const b of R.buildings) if (!dawn) { const [a, c] = P(b.x, b.z), q = b.r * 0.8 / s; cx.fillStyle = '#4a2e1b'; cx.fillRect(a - q - 1, c - q - 1, q * 2 + 2, q * 2 + 2); cx.fillStyle = b.type === 'landmark' ? '#ffd77a' : '#d9a066'; cx.fillRect(a - q, c - q, q * 2, q * 2); }
  return cv;
}

const once = f => { let v; return () => v ??= f(); }, cobble = once(TX.cobble);
function terrainMaterial() {
  const c = cobble(), m = new THREE.MeshLambertMaterial();
  return patch(m, { ...ENVU, uDamp: U.damp, uRain: U.rain, t: U.time, uMap: U.map, wMin: U.wMin, wSize: U.wSize, cMap: { value: c.map }, cNor: { value: c.normal }, uPath: U.path, uStone: U.stone, uSand: U.sand, uSlope: U.slope, uDirt: U.dirt }, {
    pars: 'varying vec3 vW; varying float vNy;', begin_vertex: '#include <begin_vertex>\n vNy=objectNormal.y; vW = (modelMatrix*vec4(position,1.)).xyz;',
  }, {
    pars: `varying vec3 vW; varying float vNy; uniform vec3 uPath,uStone,uSand; uniform float uSlope,uDirt; uniform sampler2D uMap,cMap,cNor; uniform vec2 wMin; uniform float wSize,uDamp,uRain,t; float wetEdge=0.; ${NOISE}${ENV}
      // rings where drops land in a puddle
      vec2 drops(vec2 p){ vec2 s=vec2(0.); for(int i=0;i<2;i++){ vec2 q=p*(1.7+float(i)*.9)+float(i)*3.7, c=floor(q), f=fract(q)-.5; float h=vn(c*3.7+9.), k=fract(t*(.9+h*.5)+h*7.); f-=(vec2(vn(c*5.1),vn(c*7.3+4.))-.5)*.5; float d=length(f), r=k*.42; s+=f/max(d,.02)*sin((d-r)*42.)*smoothstep(.07,.0,abs(d-r))*(1.-k); } return s; }`,
    opaque_fragment: `{ float flatk=smoothstep(.955,.992,vNy), lie=vn(vW.xz*.21+13.)*.62+vn(vW.xz*.83)*.38, road=smoothstep(.35,.8,pm);
      float pud=smoothstep(.60-.13*road,.655-.13*road,lie*(.72+.28*uDamp)+.1*(uDamp-1.))*flatk*uDamp, sheen=max(uDamp*(.35+.65*road),wetEdge*.8);
      if(sheen+pud>.01){ vec3 v=normalize(cameraPosition-vW), n0=inverseTransformDirection(normal,viewMatrix); vec2 rp=uRain>.05&&pud>.02?drops(vW.xz)*uRain*.22:vec2(0.); vec3 n=normalize(mix(n0,vec3(rp.x,1.,rp.y),pud*.97));
        float fr=pow(1.-max(dot(v,n),0.),3.5); outgoingLight*=1.-.34*max(sheen,pud); outgoingLight=mix(outgoingLight,around(vW,reflect(-v,n),mix(2.6,.4,pud)),clamp(pud*(.26+.7*fr)+sheen*(1.-pud)*(.05+.5*fr),0.,.94)); } }
      #include <opaque_fragment>`,
    color_fragment: `vec4 wm = texture2D(uMap,(vW.xz-wMin)/wSize); vec2 cuv = vW.xz*.155;
      vec4 cb = texture2D(cMap,cuv); float n1=fb(vW.xz*1.3), pm = smoothstep(.22,.62, wm.g + (n1-.5)*.5 + (cb.a-.5)*.25);
      vec3 gr = lawn(vW.xz)*(.62+.5*n1); float near=1.-smoothstep(14.,55.,distance(vW,cameraPosition));
      float bl=.5; if(near>.01){ bl=vn(vec2(vW.x*13.+n1*5.,vW.z*3.4))*.5+vn(vec2(vW.x*4.1-n1*4.,vW.z*15.))*.5; gr*=mix(1.,.5+1.0*bl,near*.8); float lit2=vn(vW.xz*5.1+30.), clov=smoothstep(.66,.74,vn(vW.xz*8.5))*smoothstep(.5,.62,vn(vW.xz*.55+5.)); gr=mix(gr,gr*vec3(.62,1.12,.8)+vec3(.0,.02,.0),clov*near*.7); gr=mix(gr,vec3(.36,.22,.08)*(.6+.8*bl),smoothstep(.83,.88,lit2)*near*.55); }
      float bare=smoothstep(.6,.74,vn(vW.xz*.085+70.)+(n1-.5)*.35)*uDirt; if(bare>.001){ vec3 earth=vec3(.21,.135,.075)*(.7+.65*n1)*(.85+.3*vn(vW.xz*6.)); float peb=smoothstep(.8,.86,vn(vW.xz*2.7+11.))*near; earth=mix(earth,vec3(.34,.3,.26)*(.7+.5*bl),peb*.8); gr=mix(gr,earth,bare*.8); }
      vec3 pc = cb.rgb*uPath*(.78+.45*vn(vW.xz*.23)); pc = mix(pc, gr*1.05, smoothstep(.58,.8,n1)*.55*(1.-smoothstep(.55,.7,cb.a)));
      vec3 sand = uSand*(.7+.5*n1); float pond = (1.-smoothstep(.0,.5,wm.b))*(1.-smoothstep(.0,.15,wm.g))*step(.5,wm.a); wetEdge=pond*uDirt;
      diffuseColor.rgb = mix(mix(gr,pc,pm), sand, pond*(1.-pm)); float sl=smoothstep(.84,.62,vNy)*uSlope; if(sl>.001){ diffuseColor.rgb=mix(diffuseColor.rgb,mix(uStone,gr*1.5+.03,aW.w*.45)*(.5+1.*fb(vec2(vW.x+vW.z,vW.y*2.2)*.3)),sl); pm*=1.-sl; }`,
    normal_fragment_maps: `vec3 cn = texture2D(cNor,cuv).xyz*2.-1.; normal = normalize(normal + (viewMatrix*vec4(cn.x,0.,cn.y,0.)).xyz*pm*1.1);`,
  }, 'terrain');
}
function islandTop(is) {
  const rings = Math.round(is.r * 0.95), seg = 220, pos = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, t = Math.pow(i / rings, 0.92), r = edgeR(is, a) * t, x = is.x + Math.cos(a) * r, z = is.z + Math.sin(a) * r; pos.push(x, terrainH(is, x, z, t), z); }
  const w = seg + 1; for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function cliff(is) {
  const seg = 110, rows = 17, pos = [], idx = [], w = seg + 1, D = is.r * 0.95;
  for (let k = 0; k <= rows; k++) for (let j = 0; j <= seg; j++) {
    const a = (j % seg) / seg * Math.PI * 2, u = k / rows, e = edgeR(is, a), c = Math.cos(a), s = Math.sin(a);
    const block = Math.floor(noise(c * 7 + k * 0.13 + 40, s * 7 + is.r) * 5) / 5, n = noise(c * 4 + u * 5 + 9, s * 4 - u * 6 + is.x);
    const prof = k === 0 ? 1 : (1 - Math.pow(u, 1.55)) * (1.0 + (block - 0.45) * 0.17 + (n - 0.5) * 0.24) + (k < 3 ? 0.012 : 0), r = Math.max(0.3, e * prof);
    const x = is.x + c * r, z = is.z + s * r; pos.push(x, (k === 0 ? terrainH(is, x, z, 1) + 0.02 : is.h - 1.6 - Math.pow(u, 1.15) * D * (0.86 + n * 0.3) - (block * 1.4)), z);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
/** A convex boulder cut by random planes. */
export function chisel(seed, { cuts = 16, sx = 1, sy = 0.8, sz = 1, detail = 9, soft = 0 } = {}) {
  const R = rng(seed), pl = []; for (let i = 0; i < cuts; i++) { const v = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(); pl.push([v, 0.72 + R() * 0.28]); }
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1.08; for (const [n, d] of pl) { const q = n.dot(v); if (q > 0.05) r = Math.min(r, d / q); } r *= 1 + (noise(v.x * 5 + seed, v.y * 5 + v.z * 4) - 0.5) * (0.05 + soft); p.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz); }
  g.computeVertexNormals(); return g;
}
export const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; };
export function paint(g, color, vary = 0.08, grad = 0.18) {
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox, H = b.max.y - b.min.y || 1;
  for (let i = 0; i < n; i++) { const k = 1 + (noise(p.getX(i) * 3.1 + p.getY(i) * 2, p.getZ(i) * 3.1 - p.getY(i)) - 0.5) * 2 * vary + ((p.getY(i) - b.min.y) / H - 0.6) * grad; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function bridgeMesh(b) {
  const parts = [], ang = Math.atan2(b.x2 - b.x1, b.z2 - b.z1), nx = Math.cos(ang), nz = -Math.sin(ang), n = Math.floor(b.len / 0.62), R = rng(b.b * 77), cols = ['#8a5f3a', '#7a5232', '#9b6d43', '#6e4a2d'];
  const at = u => [b.x1 + (b.x2 - b.x1) * u, bridgeY(b, u), b.z1 + (b.z2 - b.z1) * u];
  for (let i = 0; i <= n; i++) { const [x, y, z] = at(i / n), w = b.w * 2 + (R() - 0.5) * 0.4; parts.push(paint(box(w, 0.15, 0.52, x, y - 0.075 - R() * 0.03, z, ang + (R() - 0.5) * 0.06), cols[Math.floor(R() * 4)])); }
  const posts = Math.round(b.len / 5);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= posts; i++) { const [x, y, z] = at(i / posts), end = i === 0 || i === posts; parts.push(paint(new THREE.CylinderGeometry(end ? 0.17 : 0.09, end ? 0.24 : 0.12, end ? 2.3 : 1.35, 7).translate(x + nx * s * b.w, y + (end ? 0.6 : 0.5), z + nz * s * b.w), '#5d3f27')); }
    for (const [h, sag] of [[1.02, 0.22], [0.55, 0.14], [-0.14, 0]]) { const pts = []; for (let i = 0; i <= posts * 6; i++) { const u = i / (posts * 6), [x, y, z] = at(u), f = (u * posts) % 1; pts.push(new THREE.Vector3(x + nx * s * b.w, y + h - sag * 4 * f * (1 - f), z + nz * s * b.w)); } parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.045, 5), '#b08d57')); }
  }
  return mergeGeometries(parts);
}

/** Rolling mainland or dungeon floor as a grid, cut into squares so those out of view are skipped. */
function gridMeshes(R, mat, scene) {
  const cave = R.type === 'cave', H = cave ? caveH : landH, step = cave ? 1 : 2, per = cave ? 29 : 35, n = Math.round(R.size / step / per), all = R.size / step + 1, hs = new Float32Array((all + 2) * (all + 2)), W = all + 2, x0 = R.x - R.size / 2, z0 = R.z - R.size / 2;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) hs[j * W + i] = H(R, x0 + (i - 1) * step, z0 + (j - 1) * step);
  const h = (i, j) => hs[(j + 1) * W + i + 1];
  for (let cj = 0; cj < n; cj++) for (let ci = 0; ci < n; ci++) {
    const pos = [], nor = [], idx = []; let lo = 1e9; const w = per + 1;
    for (let j = 0; j <= per; j++) for (let i = 0; i <= per; i++) { const a = Math.min(all - 1, ci * per + i), b = Math.min(all - 1, cj * per + j), y = h(a, b), dx = h(a - 1, b) - h(a + 1, b), dz = h(a, b - 1) - h(a, b + 1), l = 1 / Math.hypot(dx, 2 * step, dz); lo = Math.min(lo, y); pos.push(x0 + a * step, y, z0 + b * step); nor.push(dx * l, 2 * step * l, dz * l); }
    if (cave && lo > 9.3) continue;
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) { const a = j * w + i, b = a + w; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
    if (!R.areas) continue;
    // a wide land: squares far from the camera are drawn with a seventh of the lines, over a skirt that hides the seams
    if (lo < -26) { scene.remove(m); g.dispose(); continue; } const q = 5, far = [], hem = pos.length / 3, v = pos.slice(), nn = nor.slice(), rim = []; for (let j = 0; j < per; j += q) for (let i = 0; i < per; i += q) { const a = j * w + i, b = a + w * q; far.push(a, b, a + q, a + q, b, b + q); }
    for (let i = 0; i < per; i += q) rim.push(i); for (let j = 0; j < per; j += q) rim.push(j * w + per); for (let i = per; i > 0; i -= q) rim.push(per * w + i); for (let j = per; j > 0; j -= q) rim.push(j * w); rim.forEach((a, i) => { v.push(pos[a * 3], pos[a * 3 + 1] - 4, pos[a * 3 + 2]); nn.push(nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]); const b = rim[(i + 1) % rim.length], A = hem + i, B = hem + (i + 1) % rim.length; far.push(a, b, A, b, B, A, a, A, b, b, A, B); });
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); f.setIndex(far); g.computeBoundingSphere(); f.boundingSphere = g.boundingSphere.clone(); WIDE.push({ m, near: g, far: f, x: x0 + (ci + 0.5) * per * step, z: z0 + (cj + 0.5) * per * step });
  }
}
const WIDE = [];
/** Swaps the near and the far version of each square as the camera moves. */
function wideStep() { const c = U.cam.value; for (const q of WIDE) { const g = Math.max(Math.abs(q.x - c.x), Math.abs(q.z - c.z)) < 115 ? q.near : q.far; if (q.m.geometry !== g) q.m.geometry = g; } }

export function buildTerrain(scene, R) {
  const { islands: ISLANDS, bridges: BRIDGES, rocks: ROCKS, stones: STONES } = R;
  const add = (g, m, c = true, r = true) => { const o = new THREE.Mesh(g, m); o.castShadow = c; o.receiveShadow = r; scene.add(o); return o; };
  const tm = terrainMaterial(), rm = rockMaterial({ tint: R.env.rock, moss: R.env.moss, scale: 0.075 }), sm = rockMaterial({ tint: R.id === 'dawn' ? 0xded3cb : R.env.rock, moss: R.env.moss });
  WIDE.length = 0; if (R.type !== 'isles') gridMeshes(R, tm, scene); else for (const is of ISLANDS) { add(islandTop(is), tm, false); add(cliff(is), rm, false); }
  const wood = toonMaterial({ roughness: 0.9 }); for (const b of BRIDGES) add(bridgeMesh(b), wood);
  // boulders, near and far; mined ones shrink to rubble until they recover
  const rocks = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
  for (let v = 0; v < 4; v++) {
    const L = ROCKS.filter(r => r.variant === v); if (!L.length) continue; const im = new THREE.InstancedMesh(chisel(11 + v, { detail: 6, sy: [0.7, 0.95, 0.6, 1.2][v] }), sm, L.length);
    L.forEach((r, i) => { rocks[ROCKS.indexOf(r)] = [im, i, r]; }); L.forEach((r, i) => im.setMatrixAt(i, M.compose(P.set(r.x, r.y + r.s * 0.18, r.z), Q.setFromEuler(E.set(0, r.rot, (r.v - 0.5) * 0.3)), S.setScalar(r.s * 1.25)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  STONES.forEach((s, i) => { const o = add(chisel(40 + i, { cuts: 12, detail: 7, sx: 1.25, sy: s.h * 0.62, sz: 0.75 }), sm); const y = terrainH(ISLANDS[3], s.x, s.z, 0.4); o.position.set(s.x, y + (s.fallen ? 0.45 : s.h * 0.42), s.z); o.rotation.set(s.fallen ? Math.PI / 2 - 0.1 : (noise(i, 3) - 0.5) * 0.2, -s.a + Math.PI / 2, 0, 'YXZ'); });
  // drifting isles in the distance
  const isle = mergeVertices(new THREE.IcosahedronGeometry(1, 10).deleteAttribute('uv').deleteAttribute('normal')), ip = isle.attributes.position, v = new THREE.Vector3(), trees = [];
  for (let i = 0; i < ip.count; i++) { v.fromBufferAttribute(ip, i); const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z), bl = Math.floor(noise(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + v.y * 2) * 5) / 5; if (v.y > 0) v.y = 0.02 + v.y * 0.13; else { v.y *= 1.35; const k = 0.82 + bl * 0.4; v.x *= k * (1 + v.y * 0.28); v.z *= k * (1 + v.y * 0.28); } ip.setXYZ(i, v.x, v.y, v.z); }
  isle.computeVertexNormals(); const ocean = R.sea === 'ocean';
  let far = [[95, 12, 95, 15], [-92, 20, 78, 19], [-70, 30, -130, 21], [98, 26, -120, 17], [230, 30, 90, 26], [-265, 34, 60, 28], [40, 40, 210, 34], [-130, 46, -240, 30], [160, 44, -260, 36], [-60, 6, 128, 9], [300, 10, -90, 24], [-40, 30, 44, 4.5], [52, 27, -58, 5.5]].filter(f => !ocean || f[3] > 8).map(([x, y, z, s]) => [x + R.x, ocean ? s * 0.22 - 11 : y, z + R.z, s]); if (!R.sea) far = []; if (R.areas) far = far.map(([x, y, z, s]) => { const dx = x - R.x, dz = z - R.z, l = Math.hypot(dx, dz) || 1, k = (560 + l * 0.9) / l; return [R.x + dx * k, -11 + s * 0.12, R.z + dz * k, s * 1.5]; });
  const im = new THREE.InstancedMesh(isle, rm, far.length); far.forEach(([x, y, z, s], i) => { im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, i * 1.7, (i % 3 - 1) * 0.06)), S.set(s, s * 0.95, s))); const R = rng(i + 5); for (let k = 0; k < Math.min(6, s / 3); k++) { const a = R() * 6.28, d = R() * s * 0.62; trees.push({ x: x + Math.cos(a) * d, y: y + s * 0.1, z: z + Math.sin(a) * d, s: 0.9 + R() * 0.6, rot: a, pink: R() < 0.7, variant: k % 3, far: true }); } });
  im.frustumCulled = false; if (far.length) scene.add(im);
  // a dark belt of forest on the slopes beyond the last road; only to look at
  if (R.type === 'land' && !R.areas) { const S = rng(R.seed + 1700), I = R.islands[0], K = R.trees.filter(t => t.style !== 'giant'); for (let i = 0; i < 900 && trees.length < 210; i++) { const a = S() * 6.2832, d = I.r * (0.97 + S() * 0.22), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (islandAt(x, z)?.t < 0.985 || noise(x * 0.03, z * 0.03) < 0.34 || R.gates.some(g => Math.hypot(g.x - x, g.z - z) < 14)) continue; const o = K[Math.floor(S() * K.length)]; trees.push({ ...o, x, y: groundHeight(x, z) - 0.3, z, s: 0.95 + S() * 0.75, rot: S() * 6.28, far: true }); } }
  const setRock = (i, on) => { const q = rocks[i]; if (!q) return; const [m, k, r] = q; m.setMatrixAt(k, M.compose(P.set(r.x, r.y + (on ? r.s * 0.18 : 0), r.z), Q.setFromEuler(E.set(0, r.rot, (r.v - 0.5) * 0.3)), S.setScalar(r.s * (on ? 1.25 : 0.45)))); m.instanceMatrix.needsUpdate = true; };
  return { trees, setRock };
}

export function buildSky(scene, R) {
  if (R.type === 'cave') return () => {};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: U.time, sun: U.sun, nT: U.nT, a: U.sky1, b: U.sky2, e: U.sky3, gl: U.glow, cl: U.cloud, nt: U.night },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 d; uniform float t,cl,nt; uniform vec3 sun,a,b,e,gl; ${NOISE}
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      vec3 stars(vec3 v,float n,float lim){ vec3 q=v*n,i=floor(q),f=fract(q)-.5; float r=h3(i); if(r<lim) return vec3(0.); vec3 o=(vec3(h3(i+7.),h3(i+17.),h3(i+29.))-.5)*.6; float d=length(f-o), k=h3(i+41.); return mix(vec3(.65,.78,1.),vec3(1.,.82,.72),k)*smoothstep(.17,.0,d)*(.35+k*k*1.5)*(.72+.28*sin(t*(1.5+k*3.)+k*40.)); }
      vec3 galaxy(vec3 v){ vec3 ax=normalize(vec3(.52,.50,-.69)), u=normalize(cross(ax,vec3(0.,1.,0.))), w=cross(ax,u); float y=dot(v,ax); vec2 q=vec2(dot(v,w)*3.4+dot(v,u)*1.9,y*5.); float n=fb(q*1.6+fb(q*2.3+4.)*1.3), m=fb(q*4.7+11.), band=exp(-y*y*13.), core=exp(-y*y*60.);
        vec3 c=mix(vec3(.10,.16,.62),vec3(.62,.16,.70),smoothstep(.3,.7,n))*band*(.18+n*n*1.7); c+=mix(vec3(.95,.42,.62),vec3(1.,.80,.62),m)*core*smoothstep(.36,.8,n+m*.25)*.95; c+=vec3(.05,.42,.62)*smoothstep(.58,.86,fb(q*.9+23.))*exp(-y*y*5.)*.55; c*=1.-core*smoothstep(.50,.72,fb(q*3.1-7.))*.72;
        return c+stars(v,58.,.86)*1.1+stars(v,120.,.88-band*.22)*(.5+band*.7)+stars(v,26.,.965)*1.7; }
      void main(){ vec3 v=normalize(d); float h=max(v.y,0.), s=max(dot(v,sun),0.);
        vec3 c=mix(a,b,pow(h,.44)); c=mix(c,e,smoothstep(.35,1.,h)); c=mix(c,gl,pow(s,3.)*.6*(1.-h*.6));
        if(nt>.02) c+=galaxy(v)*nt*smoothstep(-.02,.30,v.y)*(1.-smoothstep(.9985,.9990,s));
        if(cl>.01){ vec2 q=v.xz/(v.y+.18)*1.5+t*.004; float f=fb(q+fb(q*1.7)*.7), m=smoothstep(.44,.66,f)*smoothstep(.01,.16,v.y)*cl;
        c=mix(c,mix(a*vec3(1.,1.,1.03),max(a*1.18,vec3(.05))*vec3(1.1,1.03,.95),smoothstep(.5,.9,f)+s*.4),m*.88); }
        c+=gl*vec3(.9,.95,.92)*(pow(s,900.)*14.+pow(s,60.)*.45)*(1.-nt); if(nt>.02) c+=(vec3(.94,.95,1.)*smoothstep(.99885,.99905,s)*(.78+.32*vn(v.xy*70.))+vec3(.30,.34,.62)*(pow(s,220.)*.5+pow(s,24.)*.22))*nt; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = 50; scene.add(sky);
  const follow = () => { sky.position.set(U.cam.value.x, 0, U.cam.value.z); }; if (R.sea === 'ocean') { const o = ocean(scene); return () => { follow(); o(); wideStep(); }; } if (!R.sea) return follow;
  // the sea of clouds
  const g = new THREE.RingGeometry(1, 1450, 150, 130); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = Math.pow(r / 1450, 1.1); p.setX(i, x * k); p.setZ(i, z * k); }
  const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({
    fog: false, uniforms: { t: U.time, sun: U.sun, cam: U.cam, nT: U.nT, a: U.sky1, gl: U.glow, lit: U.lit },
    vertexShader: `varying vec3 w; uniform float t; ${NOISE} float H(vec2 p){ p=p*.016+t*.006; float a=fb(p+vec2(fb(p*.7)*1.2)); return (1.-abs(a*2.-1.))*17.+vn(p*.35)*22.; }
      void main(){ vec4 q=modelMatrix*vec4(position,1.); q.y+=H(q.xz); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun,cam,a,gl,lit; ${NOISE}
      float H(vec2 p){ vec2 q=p*.016+t*.006; float a=fb(q+vec2(fb(q*.7)*1.2)); float b=fb(p*.07+t*.015+a); return (1.-abs(a*2.-1.))*17.+vn(q*.35)*22.+(1.-abs(b*2.-1.))*6.+vn(p*.3)*1.4; }
      void main(){ float e=1.6,h=H(w.xz); vec3 n=normalize(vec3(h-H(w.xz+vec2(e,0.)),e*1.5,h-H(w.xz+vec2(0.,e))));
        float l=dot(n,sun)*.5+.5; vec3 c=mix(vec3(.56,.66,.86),vec3(1.1,1.02,.92),smoothstep(.25,.95,l)); c=mix(c*.86,c,smoothstep(8.,34.,h))*lit;
        vec3 v=normalize(w-cam); float s=max(dot(v,sun),0.), f=1.-exp(-pow(length(w-cam)*.0021,1.6)); c=mix(c,mix(a,gl,pow(s,3.)*.6),f);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sea.position.y = -49; sea.frustumCulled = false; sea.renderOrder = 40; scene.add(sea);
  // soft puffs hugging the cliffs
  const mat = new THREE.SpriteMaterial({ map: TX.puff(), transparent: true, depthWrite: false, opacity: 0.8, fog: true }), puffs = [], Q = rng(3); mat.color = U.lit.value;
  for (const is of R.islands) for (let i = 0; i < 13; i++) { const s = new THREE.Sprite(mat), a = Q() * 6.28, r = is.r * (1.12 + Q() * 0.35), k = 26 + Q() * 30; s.position.set(is.x + Math.cos(a) * r, is.h - 26 - Q() * 16, is.z + Math.sin(a) * r); s.scale.set(k * 1.5, k * 0.8, 1); scene.add(s); puffs.push([s, a, r, is, 0.004 + Q() * 0.006]); }
  return t => { sky.position.set(U.cam.value.x, 0, U.cam.value.z); sea.position.x = U.cam.value.x; sea.position.z = U.cam.value.z; for (const [s, a, r, is, v] of puffs) { s.position.x = is.x + Math.cos(a + t * v) * r; s.position.z = is.z + Math.sin(a + t * v) * r; } };
}
/** Open water round the starting isles, rolling out to the horizon. */
function ocean(scene) {
  const g = new THREE.RingGeometry(1, 1450, 90, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = Math.pow(Math.hypot(x, z) / 1450, 1.2); p.setX(i, x * k); p.setZ(i, z * k); }
  const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: { t: U.time, sun: U.sun, cam: U.cam, nT: U.nT, a: U.sky1, b: U.sky2, gl: U.glow, lit: U.lit },
    vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun,cam,a,b,gl,lit; ${NOISE}
      float H(vec2 p){ return vn(p*.11+t*.12)*1.6+vn(p*.31-t*.2)*.8+vn(p*.9+t*.45)*.3; }
      void main(){ float d=length(w-cam), e=.5, h=H(w.xz), k=1.-smoothstep(60.,420.,d); vec3 n=normalize(vec3((h-H(w.xz+vec2(e,0.)))*k,1.1,(h-H(w.xz+vec2(0.,e)))*k)), v=normalize(cam-w), r=reflect(-v,n);
        float fr=pow(1.-max(dot(n,v),0.),4.); vec3 c=mix(vec3(.015,.16,.26),vec3(.05,.38,.44),smoothstep(.9,2.1,h))*lit; c=mix(c,mix(a,b,clamp(r.y*1.4,0.,1.)),.12+.7*fr);
        c+=gl*pow(max(dot(r,sun),0.),160.)*2.2; c=mix(c,vec3(.95)*lit,smoothstep(2.12,2.3,h)*.55*k); float s=max(dot(-v,sun),0.); c=mix(c,mix(a,gl,pow(s,3.)*.6),1.-exp(-pow(d*.0021,1.7)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sea.position.y = -11; sea.frustumCulled = false; sea.renderOrder = 40; scene.add(sea);
  return () => { sea.position.x = U.cam.value.x; sea.position.z = U.cam.value.z; };
}
const SPECIAL = {
  ice: `vec3 v=normalize(cameraPosition-w); float cr=1.-abs(vn(w.xz*.35+vn(w.xz*.9)*1.2)*2.-1.), d=w.y-texture2D(uMap,(w.xz-wMin)/wSize).r; vec3 c=mix(vec3(.42,.62,.78),vec3(.74,.88,.96),fb(w.xz*.22)); c=mix(c,vec3(.94,.98,1.),smoothstep(.93,.99,cr)*.8); float fr=pow(1.-max(v.y,0.),3.); { vec3 q=normalize(vec3((vn(w.xz*1.4)-.5)*.05,1.,(vn(w.xz*1.4+8.)-.5)*.05)); c=mix(c,around(w,reflect(-v,q),.8),.16+.6*fr); } c+=vec3(1.,.95,.85)*pow(max(dot(reflect(-v,normalize(vec3(vn(w.xz*2.)*.1,1.,.05))),sun),0.),90.)*.9; gl_FragColor=vec4(c,smoothstep(-.02,.06,d)*.96);`,
  lava: `float n=fb(w.xz*.28+t*.05+fb(w.xz*.5-t*.04)), k=smoothstep(.38,.62,n), d=w.y-texture2D(uMap,(w.xz-wMin)/wSize).r; vec3 c=mix(vec3(1.9,.62,.08),vec3(.16,.05,.04),k); c+=vec3(1.4,.9,.2)*smoothstep(.40,.34,n); c=mix(c,vec3(1.8,.7,.15),smoothstep(.3,0.,d)*.8); gl_FragColor=vec4(c,smoothstep(-.02,.1,d));`,
  bog: `vec3 v=normalize(cameraPosition-w); float n=fb(w.xz*.3+t*.03), d=w.y-texture2D(uMap,(w.xz-wMin)/wSize).r; vec3 c=mix(vec3(.03,.07,.06),vec3(.10,.16,.10),n); { vec3 q=normalize(vec3((n-.5)*.09,1.,(vn(w.xz*.7+t*.1)-.5)*.09)); c=mix(c,around(w,reflect(-v,q),.9),.12+.75*pow(1.-max(v.y,0.),3.)); } c+=vec3(.2,.7,.45)*smoothstep(.66,.8,n)*.35; gl_FragColor=vec4(c,smoothstep(-.02,.12,d)*.94);`,
};
export function buildWater(scene, R) {
  const kinds = {}; for (const k of new Set(R.ponds.map(p => p.kind))) if (SPECIAL[k]) kinds[k] = new THREE.ShaderMaterial({ transparent: true, depthWrite: k === 'ice', uniforms: { ...ENVU, nT: U.nT, t: U.time, sun: U.sun, uMap: U.map, wMin: U.wMin, wSize: U.wSize }, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun; uniform sampler2D uMap; uniform vec2 wMin; uniform float wSize; ${NOISE}${ENV}\nvoid main(){ ${SPECIAL[k]}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ENVU, rain: U.rain, lit: U.lit, gust: U.gust, nT: U.nT, t: U.time, sun: U.sun, uMap: U.map, wMin: U.wMin, wSize: U.wSize },
    vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform float gust,rain; uniform vec3 sun,lit; uniform sampler2D uMap; uniform vec2 wMin; uniform float wSize; ${NOISE}${ENV}
      // long swells running with the wind, broken by small ripples crossing them
      float H(vec2 p){ vec2 q=p+.5*vec2(vn(p*.6+t*.1),vn(p*.6-t*.12)); return (.5+.5*sin(dot(q,vec2(.87,.49))*2.3-t*1.7))*.42+vn(q*1.1+vec2(-.8,-.45)*t*.6)*.75+vn(q*2.7+vec2(-.4,.5)*t*.9)*.36+vn(q*6.1+vec2(.5,-.9)*t*1.3)*.14*gust; }
      float web(vec2 p){ float a=abs(vn(p+t*.35)-.5),b=abs(vn(p*1.27-t*.3+5.)-.5); return pow(1.-min(1.,(a+b)*2.6),3.); }
      void main(){ float e=.12,h=H(w.xz); vec3 n=normalize(vec3(h-H(w.xz+vec2(e,0.)),1.05/(.8+.2*gust),h-H(w.xz+vec2(0.,e)))); vec3 v=normalize(cameraPosition-w);
        float d=w.y-texture2D(uMap,(w.xz-wMin)/wSize).r; vec3 r=reflect(-v,n);
        // the mirror is calmer than the waves: a pane of glass with a slow tremble
        float far=distance(cameraPosition,w), rf=(.16+.10*(gust-1.)+.12*rain)*(1.-.7*smoothstep(15.,90.,far)); vec3 g=normalize(vec3(n.x*rf,1.,n.z*rf)); float fr=.05+.95*pow(1.-max(dot(g,v),0.),3.6); vec3 rg=reflect(-v,g); rg.y=abs(rg.y)+.01; vec3 sky=around(w,normalize(rg),.25+rain*1.4); vec3 c=mix(vec3(.17,.50,.47),vec3(.025,.17,.25),smoothstep(.1,2.,d)); c+=vec3(.55,.75,.6)*web(w.xz*1.5+n.xz*.6)*(1.-smoothstep(.25,1.7,d))*(1.-smoothstep(18.,40.,far))*.5; c*=lit; c=mix(c,sky,clamp(.10+.92*fr,0.,.96));
        c+=vec3(1.,.85,.6)*pow(max(dot(r,sun),0.),220.)*3.; float gl=vn(w.xz*7.+t*1.6)*vn(w.xz*9.3-t*1.9); c+=vec3(1.,.93,.78)*smoothstep(.56,.8,gl)*pow(max(dot(r,sun),0.),9.)*1.6; float lace=vn(w.xz*5.+t*.4), run=.5+.5*sin(d*17.+t*1.3+vn(w.xz*.8)*5.); float foam=max(smoothstep(.2,.0,d+(vn(w.xz*3.+t*.6)-.5)*.16),run*run*run*(1.-smoothstep(.1,.5,d))*smoothstep(.35,.75,lace)*.8); c=mix(c,vec3(.95)*lit,foam*.42);
        gl_FragColor=vec4(c,smoothstep(-.02,.1,d)*max(mix(.5,.93,smoothstep(0.,1.3,d)),fr));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  for (const p of R.ponds) { const m = new THREE.Mesh(new THREE.CircleGeometry(p.r * 1.12, 48).rotateX(-Math.PI / 2), kinds[p.kind] ?? mat); m.position.set(p.x, p.level, p.z); scene.add(m); (scene.userData.glass ??= []).push(m); }
}
