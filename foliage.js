import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, noise, islandAt, groundHeight } from '/shared/world.js';
import { U, NOISE, patch, toonMaterial } from './materials.js';
import { paint, box } from './terrain.js';
import * as TX from './textures.js';

// Grass and flowers live in square chunks that leapfrog around the camera. Chunks out of view are
// skipped; the vertex shader looks up ground height and density in the world texture.
const FIELD = `attribute vec4 aOff; uniform sampler2D uMap; uniform vec2 wMin; uniform float wSize,time,uGh,gust; uniform vec3 uPush,uCam;
  vec2 wrapP(){ return aOff.xy + vec2(modelMatrix[3].x,modelMatrix[3].z); }
  vec2 wind(vec2 p){ float g=vn(p*.045-vec2(time*.55,time*.32)); return vec2(.8,.45)*(g*g*1.1*gust-.12+(gust-1.)*.16) + vec2(sin(time*2.3+p.x*1.3+p.y),cos(time*1.9+p.y*1.4))*.07*gust; }`;
function field(size, count, geo, seed) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const R = rng(seed), a = new Float32Array(count * 4); for (let i = 0; i < count; i++) { a[i * 4] = R() * size; a[i * 4 + 1] = R() * size; a[i * 4 + 2] = R(); a[i * 4 + 3] = R(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count; return g;
}
function chunks(size, count, geo, seed, G, near, far, mat) {
  const cs = size / G, list = [], group = new THREE.Group(), per = Math.ceil(count / G / G);
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const g = field(cs, per, geo, seed * 1000 + i * G + j), m = new THREE.Mesh(g, mat); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cs / 2, 0, cs / 2), cs * 0.75 + 5); m.receiveShadow = true; group.add(m); list.push({ m, g, i, j, x: NaN, z: NaN, land: false }); }
  return { group, reset() { for (const c of list) c.x = NaN; }, setDensity(k) { for (const c of list) c.g.instanceCount = Math.floor(per * k); }, update(cx, cz, px, pz) {
    for (const c of list) {
      const x = c.i * cs + Math.floor((cx - c.i * cs - cs / 2) / size + 0.5) * size, z = c.j * cs + Math.floor((cz - c.j * cs - cs / 2) / size + 0.5) * size;
      if (x !== c.x || z !== c.z) { c.x = x; c.z = z; c.m.position.set(x, 0, z); const pts = [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]].filter(([a, b]) => islandAt(x + a * cs, z + b * cs)).map(([a, b]) => groundHeight(x + a * cs, z + b * cs)); c.land = pts.length > 0; if (c.land) c.g.boundingSphere.center.y = (Math.min(...pts) + Math.max(...pts)) / 2; }
      const d = Math.hypot(x + cs / 2 - px, z + cs / 2 - pz), h = cs * 0.71; c.m.visible = c.land && d - h < far && d + h > near;
    } } };
}
function tuft(blades, segs, spread, w, broad = 0) {
  const pos = [], idx = [], side = [], R = rng(blades * 7 + segs);
  for (let b = 0; b < blades; b++) {
    const a = R() * 6.28, ox = (R() - 0.5) * spread, oz = (R() - 0.5) * spread, h = 0.62 + R() * 0.5, lean = 0.14 + R() * 0.42, la = R() * 6.28, base = pos.length / 3;
    for (let s = 0; s <= segs; s++) { const v = s / segs, ww = w * (broad ? Math.sin(Math.min(1, v * 0.86 + 0.14) * 3.1) : 1 - Math.pow(v, 1.6)) * (0.8 + R() * 0.2), l = lean * v * v, x = ox + Math.cos(la) * l, z = oz + Math.sin(la) * l; if (s === segs) { pos.push(x, h * v, z); side.push(0, b, 0); } else { side.push(-1, b, 0, 1, b, 0); pos.push(x - Math.cos(a) * ww, h * v, z - Math.sin(a) * ww, x + Math.cos(a) * ww, h * v, z + Math.sin(a) * ww); } }
    for (let s = 0; s < segs; s++) { const i = base + s * 2; if (s === segs - 1) idx.push(i, i + 1, i + 2); else idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(side, 3)); g.setIndex(idx); return g;
}
/** weed: broad leaves in scattered clumps instead of an even lawn. */
function grassLayer(size, count, geo, near, far, hMul, seed, weed = false) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  patch(m, { uMap: U.map, wMin: U.wMin, wSize: U.wSize, time: U.time, uPush: U.push, uCam: U.cam, uSun: U.sun, uGh: U.gh, gust: U.gust }, {
    pars: `${NOISE}${FIELD} varying vec4 vG; varying vec3 vWP,vL; varying vec2 vB;`,
    beginnormal_vertex: `vec2 wp=wrapP(); vec4 wm=texture2D(uMap,(wp-wMin)/wSize); float gd=distance(wp,uCam.xz);
      float cl=vn(wp*.16+3.), keep=step(aOff.z*.93+.03,wm.b)*(1.-smoothstep(${(far * 0.7).toFixed(1)},${far.toFixed(1)},gd+aOff.w*6.))*smoothstep(${(near - 5).toFixed(1)},${near.toFixed(1)},gd+aOff.w*3.);
      ${weed ? 'keep*=step(.6-.22*aOff.w,vn(wp*.33+60.))*step(.8,wm.b);' : ''} float gh=(.34+.62*cl+aOff.w*.28)*keep*uGh*(aW.w>.5?texture2D(aT,(wp-aW.xy)/aW.z).a:1.)*${hMul.toFixed(2)}*(.55+.45*wm.b);
      float ra=aOff.z*40.; mat2 rt=mat2(cos(ra),sin(ra),-sin(ra),cos(ra)); vec2 wv=wind(wp);
      vec3 objectNormal=normalize(vec3((rt*position.xz).x*.5+wv.x*.5,1.,(rt*position.xz).y*.5+wv.y*.5));`,
    begin_vertex: `float ty=position.y; vec3 transformed=vec3(0.); transformed.xz=rt*position.xz*(keep>0.?mix(.75,1.15,aOff.w):0.)*step(.02,gh); transformed.y=ty*gh;
      transformed.xz+=wv*ty*ty*gh*.85; vec2 pd=wp-uPush.xz; float pl=length(pd); float pf=(1.-smoothstep(.2,1.35,pl))*step(abs(uPush.y-wm.r),1.2); transformed.xz+=normalize(pd+.001)*pf*ty*.5; transformed.y*=1.-pf*.6;
      transformed+=vec3(aOff.x,wm.r-.03,aOff.y); vG=vec4(ty,aOff.w,cl,vn(wp*.5)); vB=vec2(normal.x,fract(normal.y*.37+aOff.z*7.)); vWP=transformed+modelMatrix[3].xyz; vL=lawn(wp);`,
  }, {
    pars: `varying vec4 vG; varying vec3 vWP,vL; varying vec2 vB; uniform vec3 uSun; ${NOISE}`,
    color_fragment: `vec3 gb=vL; float gt=clamp(vG.x,0.,1.); diffuseColor.rgb=gb*mix(.34,1.32,gt)*(.8+.4*vG.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.62,.13)*(.8+.4*vG.y),gt*gt*.3*vG.w);
      // every blade its own green; a pale rib down the middle, fine veins beside it, dry tips here and there
      diffuseColor.rgb*=mix(vec3(.84,.96,1.16),vec3(1.2,1.05,.7),vB.y); float nr=1.-smoothstep(8.,26.,distance(vWP,cameraPosition)), rib=1.-smoothstep(.06,.3,abs(vB.x)), vein=.5+.5*sin(vB.x*${weed ? '4.+gt*46.-abs(vB.x)*9.' : '17.'}), fleck=vn(vec2(vB.x*3.+vB.y*40.,gt*21.));
      diffuseColor.rgb*=1.+nr*(rib*.3+(vein-.5)*.24+(fleck-.5)*.34-.1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.5,.2)*(.7+.5*fleck),step(.8,vB.y)*smoothstep(.55,1.,gt)*${weed ? '.25' : '.6'}); diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.35,gt));`,
    normal_fragment_begin: 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;',
    lights_fragment_end: `#include <lights_fragment_end>
      float back=pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),3.); reflectedLight.directDiffuse*=1.+back*gt*1.5;
      { vec3 vd=normalize(cameraPosition-vWP); float gl=pow(max(dot(normalize(vd+uSun),vec3(0.,1.,0.)),0.),14.); reflectedLight.directDiffuse+=vec3(.9,1.,.7)*gl*gt*gt*nr*.16*reflectedLight.directDiffuse.g*3.; }`,
  }, 'grass' + size + seed);
  return { size, ...chunks(size, count, geo, seed, 6, near - 8, far + 2, m) };
}
function flowerLayer(size, count) {
  const g = new THREE.PlaneGeometry(0.3, 0.3); g.rotateX(-0.75); g.translate(0, 0, 0); const m = new THREE.MeshLambertMaterial({ map: TX.flowerAtlas(), alphaTest: 0.5, side: THREE.DoubleSide });
  patch(m, { uMap: U.map, wMin: U.wMin, wSize: U.wSize, time: U.time, uPush: U.push, uCam: U.cam, uGh: U.gh, gust: U.gust }, {
    pars: `${NOISE}${FIELD}`,
    uv_vertex: `vec2 wp=wrapP(); vec4 wm=texture2D(uMap,(wp-wMin)/wSize); float kind=floor(vn(wp*.07+20.)*5.99+aOff.w*1.2-.6); vMapUv=uv*.5+vec2(mod(kind,2.),mod(floor(kind*.5),2.))*.5;`,
    beginnormal_vertex: 'vec3 objectNormal=vec3(0.,1.,0.);',
    begin_vertex: `float gd=distance(wp,uCam.xz); float pat=smoothstep(.5,.72,vn(wp*.13+40.)*.7+vn(wp*.5)*.3); float keep=step(aOff.z,pat*.95+.04)*step(.75,wm.b)*(1.-smoothstep(${(size * 0.36).toFixed(1)},${(size * 0.47).toFixed(1)},gd));
      float ra=aOff.z*30.; mat2 rt=mat2(cos(ra),sin(ra),-sin(ra),cos(ra)); vec3 transformed=position*(.62+aOff.w*.75)*keep; transformed.xz=rt*transformed.xz; float fh=.42+aOff.w*.34; vec2 pd=wp-uPush.xz; float pf=1.-smoothstep(.2,1.2,length(pd));
      transformed+=vec3(aOff.x,wm.r+fh*(1.-pf*.6),aOff.y); transformed.xz+=wind(wp)*fh*.5+normalize(pd+.001)*pf*.3;`,
  }, { normal_fragment_begin: 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;', lights_fragment_end: '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*.22;' }, 'flower');
  return { size, ...chunks(size, count, g, 77, 5, -99, size * 0.48, m) };
}

function tube(pts, r0, r1, segs, rad, flare = 0) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, segs, 1, rad), p = g.attributes.position, q = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { const u = i / segs; c.getPointAt(u, q); const r = (r0 + (r1 - r0) * u) * (1 + flare * Math.pow(1 - u, 8)); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(q); const n = 1 + (Math.sin(j / rad * 6.283 * 4 + u * 5) * 0.1 + (noise(j % rad * 1.3, i * 0.6) - 0.5) * 0.18); p.setXYZ(k, q.x + v.x * r * n, q.y + v.y * r * n, q.z + v.z * r * n); } }
  g.computeVertexNormals(); return g;
}
function treeGeo(seed, lo) {
  const R = rng(seed), bend = R() * 6.28, V = (x, y, z) => new THREE.Vector3(x, y, z), bx = Math.cos(bend), bz = Math.sin(bend), H = 3.1 + R() * 0.8, top = V(bx * 0.75, H, bz * 0.75), wood = [], blobs = [];
  wood.push(tube([V(0, -0.4, 0), V(bx * -0.22, H * 0.3, bz * -0.22), V(bx * 0.18, H * 0.65, bz * 0.18), top], 0.33, 0.17, lo ? 5 : 14, lo ? 5 : 10, 1.0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + R(); if (lo) continue; wood.push(tube([V(Math.cos(a) * 0.15, 0.35, Math.sin(a) * 0.15), V(Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5), V(Math.cos(a) * 1.0, -0.22, Math.sin(a) * 1.0)], 0.15, 0.05, 5, 6)); }
  const n = 5; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R() * 0.7, l = 1.15 + R() * 0.75, y = H + 0.35 + R() * 0.9, e = V(top.x + Math.cos(a) * l, y, top.z + Math.sin(a) * l), s = V(bx * 0.18 + (top.x - bx * 0.18) * 0.6, H * (0.72 + R() * 0.15), bz * 0.18 + (top.z - bz * 0.18) * 0.6); wood.push(tube([s, V((s.x + e.x) / 2, (s.y + e.y) / 2 - 0.12, (s.z + e.z) / 2), e], 0.12, 0.05, lo ? 2 : 6, lo ? 3 : 6)); blobs.push([e.x * 1.08, y + 0.3, e.z * 1.08, 1.0 + R() * 0.45]); }
  blobs.push([top.x, H + 1.75, top.z, 1.5], [top.x + (R() - 0.5), H + 2.6, top.z + (R() - 0.5), 1.0], [top.x, H + 0.95, top.z, 1.35]);
  return { wood: paint(mergeGeometries(wood.map(g => g.toNonIndexed())), '#6b4836', 0.25, 0.1), leaves: lo ? thin(cards(airy(blobs), R, 27, 0.86), 2, 1.38) : cards(airy(blobs), R, 32, 0.84) };
}
// Other trees. Each returns bark plus a "leaves" mesh that is tinted per tree.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), solid = L => mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g));
/** One tier of a conifer: branches that stick out and droop, with gaps between them. */
function bough(r, h, n, s) { const P = [], R = rng(900 + Math.round(s * 7)), T = Array.from({ length: n }, () => 0.82 + R() * 0.3), at = (i, k, q, y) => { const a = i / n * 6.283; return [Math.cos(a) * r * k * q, y, Math.sin(a) * r * k * q]; }; for (let i = 0; i < n; i++) { const top = [0, h, 0], a = at(i, 0.5, 1, h * 0.36), m = at(i + 0.5, 0.42, 1, h * 0.3), b = at(i + 1, 0.5, 1, h * 0.36), tip = at(i, 1, T[i], -h * 0.12), t2 = at(i + 1, 1, T[(i + 1) % n], -h * 0.12), low = at(i + 0.5, 0.5, 1, h * 0.02); P.push(...top, ...m, ...a, ...top, ...b, ...m, ...a, ...m, ...tip, ...m, ...b, ...t2, ...tip, ...m, ...low, ...m, ...t2, ...low); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const x = P[i * 3], z = P[i * 3 + 2], l = Math.hypot(x, z) || 1; const v = new THREE.Vector3(x / l * 0.7 + N.getX(i) * 0.3, 0.75, z / l * 0.7 + N.getZ(i) * 0.3).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; }
const STYLE = {
  pine(v, lo) { const n = lo ? 5 : 9, H = 5.4 + v * 0.7, L = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), r = 1.65 * (1 - u * 0.78), g = bough(r, H * (lo ? 0.36 : 0.32), lo ? 7 : 13, i + v).rotateY(i * 1.1 + v).translate(0, 1.15 + u * H * 0.68, 0); L.push(paint(g, '#ffffff', 0.24, 0.8)); } return { wood: paint(tube([V3(0, -0.4, 0), V3(0, 1, 0), V3(0, 2.6, 0)], 0.27, 0.14, 4, lo ? 5 : 8, 0.7).toNonIndexed(), '#5e4334', 0.25), leaves: solid(L), solid: true }; },
  palm(v, lo) { const b = 0.7 + v * 0.35, top = V3(b * 1.4, 4.7 + v * 0.5, 0), L = [], n = lo ? 6 : 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + v, P = [], I = [], S = lo ? 3 : 6, l = 2.3 + (i % 3) * 0.25; for (let s = 0; s <= S; s++) { const u = s / S, r = u * l, y = Math.sin(u * 2.1) * 0.75 - u * u * 1.25, w = 0.36 * Math.sin(Math.min(1, u * 1.15 + 0.12) * 3.0) + 0.02, c = Math.cos(a), q = Math.sin(a); for (const k of [-1, 0, 1]) P.push(top.x + c * r - q * w * k, top.y + y - Math.abs(k) * 0.14, q * r + c * w * k); } for (let s = 0; s < S; s++) for (const k of [0, 1]) { const o = s * 3 + k; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); L.push(paint(f, '#ffffff', 0.2, 0.5)); } const nuts = [0, 1, 2].map(i => paint(new THREE.SphereGeometry(0.17, 7, 5).translate(top.x + Math.cos(i * 2.1) * 0.22, top.y - 0.2, Math.sin(i * 2.1) * 0.22).toNonIndexed(), '#7a4a26')); return { wood: solid([paint(tube([V3(0, -0.4, 0), V3(b * 0.15, 1.5, 0), V3(b * 0.6, 3.2, 0), top], 0.26, 0.17, lo ? 5 : 12, lo ? 5 : 8, 0.6).toNonIndexed(), '#9a7450', 0.3), ...nuts]), leaves: solid(L), solid: true }; },
  cactus(v, lo) { const s = lo ? 5 : 9, cap = (x, y, z, r, h) => new THREE.CapsuleGeometry(r, h, lo ? 2 : 4, s).translate(x, y, z), L = [cap(0, 1.35, 0, 0.42, 2.1), ...[[1, 1.3 + v * 0.3, 0.9], [-1, 1.75 - v * 0.2, 0.7]].slice(0, 1 + (v + 1) % 3).flatMap(([k, y, h]) => [new THREE.CapsuleGeometry(0.22, 0.6, 3, s).rotateZ(Math.PI / 2).translate(k * 0.62, y, 0), cap(k * 0.98, y + h * 0.55, 0, 0.23, h)])]; return { wood: paint(new THREE.SphereGeometry(0.16, 7, 5).scale(1, 0.7, 1).translate(0, 2.88, 0).toNonIndexed(), '#ff7fa8'), leaves: solid(L.map(g => paint(g, '#ffffff', 0.1, 0.35))), solid: true }; },
  coral(v, lo) { const R = rng(41 + v), L = []; const grow = (p, d, r, n) => { const q = p.clone().addScaledVector(d, 0.62 + R() * 0.35); L.push(tube([p, p.clone().lerp(q, 0.5).add(V3((R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12)), q], r, r * 0.72, 2, lo ? 4 : 6)); if (!n) { L.push(new THREE.SphereGeometry(r * 0.95, lo ? 4 : 7, lo ? 3 : 5).translate(q.x, q.y, q.z)); return; } for (let i = 0; i < (n > 1 ? 3 : 2); i++) { const a = R() * 6.283; grow(q, d.clone().add(V3(Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75)).normalize(), r * 0.72, n - 1); } }; grow(V3(0, -0.2, 0), V3(0, 1, 0), 0.3, v === 2 ? 2 : 3); return { wood: paint(new THREE.SphereGeometry(0.62, 8, 5).scale(1, 0.35, 1).toNonIndexed(), '#7a8f90', 0.3), leaves: solid(L.map(g => paint(g, '#ffffff', 0.12, 0.45))), solid: true }; },
  kelp(v, lo) { const R = rng(71 + v), L = []; for (let i = 0; i < (lo ? 4 : 7); i++) { const a = R() * 6.283, o = R() * 0.55, H = 3.6 + R() * 3.4, g = new THREE.PlaneGeometry(0.34, H, 1, lo ? 4 : 9).translate(0, H / 2 - 0.2, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, Math.sin(y * 1.3 + i) * 0.28); p.setX(k, p.getX(k) * (1 - y / H * 0.6) + Math.sin(y * 0.7 + i * 2) * 0.22); } g.rotateY(a).translate(Math.cos(a) * o, 0, Math.sin(a) * o); g.computeVertexNormals(); L.push(paint(g, '#ffffff', 0.15, 0.7)); } return { wood: paint(new THREE.SphereGeometry(0.4, 7, 4).scale(1, 0.3, 1).toNonIndexed(), '#6f7f78'), leaves: solid(L), solid: true }; },
  dead(v, lo) { const R = rng(91 + v), L = []; const grow = (p, d, r, l, n) => { const q = p.clone().addScaledVector(d, l), m = p.clone().lerp(q, 0.5).add(V3((R() - 0.5) * 0.35, 0.1, (R() - 0.5) * 0.35)); L.push(tube([p, m, q], r, r * 0.62, lo ? 2 : 4, lo ? 4 : 6, n === 3 ? 0.8 : 0)); if (!n) return; for (let i = 0; i < (n === 3 ? 3 : 2); i++) { const a = R() * 6.283; grow(q, d.clone().multiplyScalar(0.8).add(V3(Math.cos(a) * 0.8, R() * 0.45, Math.sin(a) * 0.8)).normalize(), r * 0.6, l * 0.72, n - 1); } }; grow(V3(0, -0.3, 0), V3((R() - 0.5) * 0.3, 1, (R() - 0.5) * 0.3).normalize(), 0.3, 2.1, lo ? 2 : 3); return { wood: paint(new THREE.SphereGeometry(0.5, 7, 4).scale(1, 0.25, 1).toNonIndexed(), '#3a322e'), leaves: solid(L.map(g => paint(g, '#ffffff', 0.25, 0.3))), solid: true }; },
};
Object.assign(STYLE, {
  /** Slim white trunks and a light, tall crown. */
  birch(v, lo) { const R = rng(131 + v), H = 4.6 + v * 0.5, lean = 0.25 + v * 0.12, wood = [paint(tube([V3(0, -0.4, 0), V3(lean * 0.2, 1.8, 0), V3(lean * 0.7, 3.4, 0.08), V3(lean, H, 0)], 0.17, 0.06, lo ? 3 : 8, lo ? 4 : 7, 0.5).toNonIndexed(), '#efeae0', 0.1, 0.05)]; if (!lo) for (let i = 0; i < 9; i++) wood.push(paint(new THREE.TorusGeometry(0.155 - i * 0.008, 0.025, 3, 6, 1.5 + R() * 2).rotateX(Math.PI / 2).rotateY(R() * 6).translate(lean * i * 0.05, 0.4 + i * 0.4, 0).toNonIndexed(), '#3a3632')); const blobs = [[lean, H + 0.75, 0, 0.72], [lean + 0.25, H, 0.2, 0.92], [lean - 0.35, H - 0.65, -0.2, 0.98], [lean + 0.3, H - 1.25, 0.3, 0.9], [lean - 0.2, H - 1.8, -0.35, 0.66]], g = cards(airy(blobs), R, 24, 0.7); return { wood: solid(wood), leaves: lo ? thin(g, 2, 1.4) : g }; },
  /** Long curtains of leaves hanging to the ground. */
  willow(v, lo) { const R = rng(151 + v), H = 3.9 + v * 0.35, blobs = [[0, H + 0.75, 0, 1.45], [0.75, H + 0.3, 0.4, 1.05], [-0.7, H + 0.35, -0.45, 1.05]], n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.3, d = 1.75 + (i % 2) * 0.4, len = 4 + Math.floor(R() * 2); for (let k = 0; k < len; k++) blobs.push([Math.cos(a) * (d + k * 0.07), H + 0.1 - k * 0.7, Math.sin(a) * (d + k * 0.07), 0.6 - k * 0.06]); } const g = cards(blobs.map(([x, y, z, r]) => [x, y, z, r * 0.8]), R, 17, 0.78); return { wood: paint(tube([V3(0, -0.4, 0), V3(0.18, 1.3, 0), V3(-0.12, 2.8, 0.1), V3(0, H + 0.4, 0)], 0.36, 0.2, lo ? 4 : 9, lo ? 5 : 8, 1).toNonIndexed(), '#6a5440', 0.28), leaves: lo ? thin(g, 3, 1.7) : g }; },
  /** Tall dark flames, as they grow beside southern roads. */
  cypress(v, lo) { const H = 5.4 + v * 0.8, n = lo ? 5 : 11, L = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), r = (0.42 + Math.sin(Math.pow(1 - u, 0.8) * 2.5) * 0.5) * (1 - u * 0.45), h = H * (lo ? 0.34 : 0.2); L.push(paint(bough(r, h, lo ? 5 : 8, i * 1.3 + v).rotateY(i * 0.9).translate(0, 0.75 + u * (H - 0.9), 0), '#ffffff', 0.26, 0.7)); } return { wood: paint(tube([V3(0, -0.4, 0), V3(0, 0.5, 0), V3(0, 1.3, 0)], 0.2, 0.14, 2, lo ? 5 : 7, 0.5).toNonIndexed(), '#5e4334', 0.2), leaves: solid(L), solid: true }; },
  /** Mushrooms as big as trees. */
  shroom(v, lo) { const H = 3 + v * 0.9, R = 1.7 + v * 0.35, d = lo ? 9 : 18, cap = lathe0([[0.3, 0.12], [R * 0.82, -0.12], [R, -0.02], [R * 0.93, 0.35], [R * 0.6, 0.95], [R * 0.25, 1.22], [0, 1.28]], d).translate(0.2, H, 0), dots = lo ? [] : Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, u = 0.3 + (i % 3) * 0.26; return paint(new THREE.SphereGeometry(0.2 - (i % 3) * 0.03, 6, 4).scale(1, 0.45, 1).translate(0.2 + Math.cos(a) * R * u, H + 1.24 - u * u * 1.05, Math.sin(a) * R * u).toNonIndexed(), '#fff4e2'); }); return { wood: solid([paint(tube([V3(0, -0.3, 0), V3(-0.08, H * 0.4, 0), V3(0.2, H + 0.25, 0)], 0.42, 0.26, lo ? 3 : 7, lo ? 6 : 10, 0.7).toNonIndexed(), '#efe2cc', 0.12), paint(new THREE.TorusGeometry(0.4, 0.09, 4, lo ? 7 : 12).rotateX(Math.PI / 2).translate(0.08, H * 0.7, 0).toNonIndexed(), '#e0d0b4'), ...dots]), leaves: solid([paint(cap.toNonIndexed(), '#ffffff', 0.1, 0.35)]), solid: true }; },
  /** Clumps of soft tubes that sway on the sea floor. */
  tubes(v, lo) { const R = rng(171 + v), L = []; for (let i = 0; i < (lo ? 6 : 10); i++) { const a = i * 2.4, d = 0.16 + Math.sqrt(i / 10) * 0.7, h = 3.4 - d * 1.9 + R() * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, o = 1.35; L.push(tube([V3(x, -0.2, z), V3(x * 1.1, h * 0.5, z * 1.1), V3(x * o, h, z * o)], 0.17, 0.25, lo ? 2 : 4, lo ? 5 : 8), new THREE.TorusGeometry(0.25, 0.08, 4, lo ? 6 : 10).rotateX(Math.PI / 2).translate(x * o, h, z * o)); } return { wood: paint(new THREE.SphereGeometry(0.85, 9, 5).scale(1, 0.35, 1).toNonIndexed(), '#7a8f90', 0.3), leaves: solid(L.map(g => paint(g, '#ffffff', 0.12, 0.55))), solid: true }; },
});
function lathe0(pts, d) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), d); }
const airy = blobs => blobs.map(([x, y, z, r]) => [x, y, z, r * 0.78]);
let sharedLeaf; const leafMat = () => sharedLeaf ??= leafMaterial();
/** A single canopy for creatures that wear leaves. */
export function canopy(blobs, color, per = 50, size = 0.8) { const m = new THREE.InstancedMesh(cards(blobs, rng(77), per, size), leafMat(), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(color)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
/** Distant version of a canopy: every nth leaf card, enlarged to keep the same silhouette. */
function thin(g, n, k) {
  const out = new THREE.BufferGeometry(), src = g.attributes, N = Math.floor(src.position.count / 4 / n), idx = [];
  for (const [name, a] of Object.entries(src)) { const s = a.itemSize, d = new Float32Array(N * 4 * s); for (let i = 0; i < N; i++) d.set(a.array.subarray(i * n * 4 * s, (i * n * 4 + 4) * s), i * 4 * s); out.setAttribute(name, new THREE.BufferAttribute(d, s)); }
  const p = out.attributes.position.array; for (let i = 0; i < N; i++) { for (let c = 0; c < 3; c++) { let m = 0; for (let v = 0; v < 4; v++) m += p[(i * 4 + v) * 3 + c] / 4; for (let v = 0; v < 4; v++) { const q = (i * 4 + v) * 3 + c; p[q] = m + (p[q] - m) * k; } } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  out.setIndex(idx); return out;
}
function cards(blobs, R, per, size) {
  const pos = [], nor = [], uv = [], col = [], idx = [], cen = [], n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let minY = 99, maxY = -99, cx = 0, cz = 0, cy = 0; for (const q of blobs) { minY = Math.min(minY, q[1] - q[3]); maxY = Math.max(maxY, q[1] + q[3]); cx += q[0] / blobs.length; cy += q[1] / blobs.length; cz += q[2] / blobs.length; }
  for (const [x, y, z, r] of blobs) for (let i = 0; i < Math.round(per * r); i++) {
    n.set(R() * 2 - 1, R() * 2 - 0.9, R() * 2 - 1).normalize(); const d = r * (0.72 + R() * 0.34); c.set(x + n.x * d, y + n.y * d * 0.82, z + n.z * d);
    const jn = n.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.5)).normalize(); t.set(-jn.z, 0.001, jn.x).normalize(); b.crossVectors(jn, t); const a = R() * 6.28, ca = Math.cos(a), sa = Math.sin(a), s = size * (0.42 + R() * 0.3), k = pos.length / 3;
    const N = n.clone().multiplyScalar(0.7).add(new THREE.Vector3(c.x - cx, (c.y - cy) + 0.5, c.z - cz).normalize().multiplyScalar(0.7)).normalize(), ao = (0.5 + 0.55 * (c.y - minY) / (maxY - minY)) * (0.86 + R() * 0.28);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const uu = (u * ca - v * sa) * s, vv = (u * sa + v * ca) * s; pos.push(c.x + t.x * uu + b.x * vv, c.y + t.y * uu + b.y * vv, c.z + t.z * uu + b.z * vv); nor.push(N.x, N.y, N.z); uv.push(u * 0.5 + 0.5, v * 0.5 + 0.5); col.push(ao, ao, ao); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
/** Bark: long cracks, plates between them, and moss where the trunk meets the ground. */
function barkMaterial() {
  return patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {}, { pars: 'varying vec3 vTP,vON;', begin_vertex: '#include <begin_vertex>\n vTP=position; vON=normal;' }, {
    pars: `varying vec3 vTP,vON; ${NOISE} float bk(vec3 p){ float w=vn(vec2(p.y*1.1,p.x*2.+p.z))*1.6; return vn(vec2(p.x*13.+p.z*9.+w,p.y*2.1))*.6+vn(vec2(p.x*29.-p.z*23.+w*2.,p.y*5.3+7.))*.4; }`,
    color_fragment: `#include <color_fragment>
      float nr=1.-smoothstep(10.,34.,length(vViewPosition)), bh=bk(vTP), cr=smoothstep(.36,.56,bh); diffuseColor.rgb*=mix(1.,.38+.8*cr,.35+.65*nr)*(.86+.3*vn(vTP.xy*1.7+vTP.z*2.)); diffuseColor.rgb+=diffuseColor.rgb*vec3(.35,.3,.24)*smoothstep(.6,.8,bh)*nr;
      float ms=(1.-smoothstep(.1,1.5,vTP.y+(vn(vTP.xz*4.+vTP.y*3.)-.5)*1.3))*(.45+.55*smoothstep(-.4,.6,vON.x))*smoothstep(.3,.6,vn(vTP.xz*7.+vTP.y*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,g2*(.55+.6*bh),ms*.8);`,
    normal_fragment_maps: `#include <normal_fragment_maps>
      { float e=.02, a=bk(vTP+vec3(e,0.,0.))-bh, c=bk(vTP+vec3(0.,0.,e))-bh; normal=normalize(normal-(viewMatrix*vec4(a,0.,c,0.)).xyz*4.*nr); }`,
    lights_fragment_end: `#include <lights_fragment_end>
      float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*rim*vec3(.7,.6,.48);`,
  }, 'bark');
}
/** Needles along the boughs of pines and cypresses. */
function needleMaterial(pine) {
  return patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { uPine: { value: pine ? 1 : 0 }, time: U.time, gust: U.gust }, { pars: `varying vec3 vTP; uniform float time,gust; ${NOISE}`, begin_vertex: `#include <begin_vertex>
      vTP=position; { vec2 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz; transformed.xz+=vec2(.8,.45)*(vn(o*.06-time*.4)-.35)*.05*gust*max(position.y,0.)*.4; }` }, {
    pars: `varying vec3 vTP; uniform float uPine; ${NOISE}`,
    color_fragment: `#include <color_fragment>
      { float r=length(vTP.xz), a=atan(vTP.z,vTP.x), nr=1.-smoothstep(12.,40.,length(vViewPosition)); float n=vn(vec2(a*34.,r*3.+vTP.y*2.))*.55+vn(vec2(a*71.+r*5.,vTP.y*9.+r*7.))*.45; if(uPine>.5&&nr>.02){ float ed=r/(1.62*(1.-.78*clamp((vTP.y-.8)/3.9,0.,1.))), nd=vn(vec2(a*58.*max(r,.4),r*2.2+vTP.y*3.)); if(nd<smoothstep(.52,1.02,ed)*.62*nr) discard; } diffuseColor.rgb*=mix(1.,.42+1.2*n,.3+.7*nr); diffuseColor.rgb*=mix(vec3(.86,.95,1.05),vec3(1.16,1.1,.82),vn(vTP.xz*1.6+vTP.y)); diffuseColor.rgb*=.72+.5*smoothstep(.1,1.5,r); }`,
    lights_fragment_end: `#include <lights_fragment_end>
      float rim=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*rim*vec3(.7,.75,.5);`,
  }, 'needle');
}
function leafMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: TX.leafCard(4), alphaTest: 0.38, side: THREE.DoubleSide, vertexColors: true });
  return patch(m, { time: U.time, uSun: U.sun, gust: U.gust, lit: U.lit }, {
    pars: `${NOISE} uniform float time,gust; varying vec3 vWP;`,
    begin_vertex: `#include <begin_vertex>
      vec3 ow=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; float sw=vn(ow.xz*.06-time*.4); transformed.xz+=vec2(.8,.45)*(sw-.35+(gust-1.)*.12)*.22*gust*position.y*.3; transformed+=sin(time*vec3(2.1,2.6,1.8)+ow.yzx*3.)*.035*gust; vWP=ow;`,
  }, {
    pars: `varying vec3 vWP; uniform vec3 uSun,lit; ${NOISE}`,
    // dissolve leaves that would block the camera's view
    color_fragment: `#include <color_fragment>
      if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(3.5,8.,distance(vWP,cameraPosition))) discard;
      // clusters of older and younger leaves, and small flecks close up
      { float lp=vn(vWP.xz*1.3+vWP.y*1.9), lq=vn(vWP.xz*7.+vWP.yx*5.), nr=1.-smoothstep(12.,38.,distance(vWP,cameraPosition)); diffuseColor.rgb*=mix(vec3(.74,.84,.98),vec3(1.2,1.13,.86),lp)*(1.+(lq-.5)*.5*nr); }`,
    normal_fragment_begin: 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;',
    lights_fragment_end: `#include <lights_fragment_end>
      float back=pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),2.5); reflectedLight.directDiffuse+=diffuseColor.rgb*back*.6; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.42,.34,.3)*lit;`,
  }, 'leaf');
}
// Tree colours. Blossom trees are purple; the rest are split between green and terracotta.
const PURPLE = ['#b48cf2', '#c4a0f7', '#a378ea', '#cfb2fa', '#ac7fe6'], TERRA = ['#e58a58', '#d97546', '#ee9c6a', '#cf6a40'], GREEN = ['#87ba07', '#97ca0b', '#6da601', '#7db004', '#a8d420'];

let kept; const styleOf = t => STYLE[t.style] ? t.style : 'broad';
/** Grass, flowers and drifting motes are made once and follow you into every region. */
function shared() {
  if (kept) return kept; const layers = [grassLayer(46, 46000, tuft(5, 3, 0.46, 0.034), -9, 22.5, 1.0, 1), grassLayer(120, 66000, tuft(5, 2, 1.05, 0.075), 17, 60, 1.04, 2), flowerLayer(70, 12000), grassLayer(46, 7000, tuft(5, 4, 0.2, 0.085, 1), -9, 21, 0.62, 3, true)];
  // drifting petals
  const n = 900, pg = new THREE.PlaneGeometry(0.13, 0.09), petals = new THREE.Mesh(field(50, n, pg, 9), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: U.time, uCam: U.cam, lit: U.lit, mV: U.mV, mA: U.mA, mB: U.mB, mC: U.mC },
    vertexShader: `attribute vec4 aOff; uniform float time; uniform vec3 uCam; uniform vec2 mV; varying float vk; void main(){ float s=50.; vec3 p=vec3(aOff.x+time*(1.+aOff.z),aOff.w*24.-time*(mV.x+aOff.z*.5*sign(mV.x)),aOff.y+time*.6+sin(time+aOff.z*30.)); vec3 d=vec3(s,24.,s); p+=floor((uCam-p)/d+.5)*d; float a=time*(1.5+aOff.z*2.)+aOff.w*20.; vec3 q=position*mV.y; q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),0.); q=vec3(q.x*cos(a*.7),q.y,q.x*sin(a*.7)); vk=aOff.z; gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.); }`,
    fragmentShader: `varying float vk; uniform vec3 mA,mB,mC,lit; void main(){ vec3 c=vk>.75?mC:mix(mA,mB,vk); gl_FragColor=vec4(c*mix(lit,vec3(1.),step(1.2,max(c.r,c.g))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); petals.frustumCulled = false; 

  return kept = { layers, petals };
}
export function buildFoliage(scene, R0, farTrees) {
  const { trees: TREES, bushes: BUSHES } = R0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), lm = leafMat(), wm = barkMaterial(), sm = toonMaterial({ side: THREE.DoubleSide }), nm = needleMaterial(true), cm = needleMaterial(false);
  const all = [...TREES, ...farTrees], add = (geo, mat, L, f) => { if (!L.length) return; const im = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((t, i) => f(im, t, i)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); };
  const pools = [], far0 = R0.areas ? 400 : 1.5 / R0.env.fog; for (const style of new Set(all.map(styleOf))) for (let v = 0; v < 3; v++) {
    const L = all.map((t, i) => [t, i]).filter(([t]) => t.variant === v && styleOf(t) === style).map(([t, i]) => { const pal = t.pink ? PURPLE : Math.floor(t.rot * 53) % 2 ? TERRA : GREEN; return { i, x: t.x, y: t.y, z: t.z, s: t.s * 1.12, k: -1, M: new THREE.Matrix4().compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E.set(0, t.rot, 0)), S.setScalar(t.s * 1.12)), C: new THREE.Color(t.color ?? pal[Math.floor(t.rot * 31) % pal.length]) }; }); if (!L.length) continue;
    pools.push({ L, sets: [2, 1, 3].map(k => { const g = style === 'broad' ? treeGeo(500 + v * 13, k !== 2) : STYLE[style](v, k !== 2), lf = g.solid ? style === 'pine' ? nm : style === 'cypress' ? cm : sm : lm; if (k === 3 && !g.solid) g.leaves = thin(g.leaves, 3, 1.75); return [k, ...[[g.wood, wm], [g.leaves, lf]].map(([geo, mat], part) => { const im = new THREE.InstancedMesh(geo, mat, L.length); im.castShadow = k !== 3; im.receiveShadow = true; im.frustumCulled = false; if (part) im.setColorAt(0, L[0].C); scene.add(im); return im; })]; }) });
  }
  // Felled trees. The trunk is really cut in two: the root stays as a stump, the rest goes over and lies there a while.
  const CUT = 0.62, byIndex = new Map(pools.flatMap(p => p.L.map(t => [t.i, { t, p }]))), falling = [], shaking = [], marks = new Map(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(), SQ = new THREE.Quaternion(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4();
  function split(p) {
    if (p.cut) return p.cut; const src = p.sets[0][1].geometry, g = src.index ? src.toNonIndexed() : src.clone(), names = ['position', 'normal', 'color'], N = g.attributes.position.count, rim = [];
    // clip every triangle against the plane of the cut
    const row = i => names.flatMap(k => { const a = g.attributes[k]; return [a.getX(i), a.getY(i), a.getZ(i)]; }), rows = Array.from({ length: N }, (_, i) => row(i)), part = up => { const out = names.map(() => []), inside = v => up ? v[1] >= CUT : v[1] <= CUT; for (let i = 0; i < N; i += 3) { const T = [rows[i], rows[i + 1], rows[i + 2]], O = []; for (let j = 0; j < 3; j++) { const A = T[j], B = T[(j + 1) % 3]; if (inside(A)) O.push(A); if (inside(A) !== inside(B)) { const t = (CUT - A[1]) / (B[1] - A[1]), C = A.map((v, n) => v + (B[n] - v) * t); O.push(C); if (up) rim.push(C); } } for (let j = 1; j < O.length - 1; j++) for (const v of [O[0], O[j], O[j + 1]]) names.forEach((_, n) => out[n].push(v[n * 3], v[n * 3 + 1], v[n * 3 + 2])); } const o = new THREE.BufferGeometry(); names.forEach((k, n) => o.setAttribute(k, new THREE.Float32BufferAttribute(out[n], 3))); return o; }, hi = part(true), lo = part(false);
    let cx = 0, cz = 0, r = 0; for (const v of rim) { cx += v[0] / rim.length; cz += v[2] / rim.length; } for (const v of rim) r += Math.hypot(v[0] - cx, v[2] - cz) / rim.length; r = Math.min(0.7, r) || 0.3;
    // pale wood with rings, on both faces of the cut
    const disc = (up, y) => { const L = [[1, '#8a5a38'], [0.86, '#e2b67c'], [0.62, '#cf9d62'], [0.56, '#e8c08a'], [0.3, '#cf9d62'], [0.25, '#e8c08a']].map(([k, c], i) => { const d = new THREE.CircleGeometry(r * k, 14).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(cx, y + (up ? 1 : -1) * i * 0.004, cz); return paint(d, c, 0.08, 0); }); return mergeGeometries(L); };
    const all = Math.max(1, p.L.filter(t => t.i < TREES.length).length), stump = new THREE.InstancedMesh(mergeGeometries([lo, disc(true, CUT)]), wm, all); stump.count = 0; stump.castShadow = stump.receiveShadow = true; stump.frustumCulled = false; scene.add(stump); return p.cut = { stump, log: mergeGeometries([hi, disc(false, CUT)]), r, cx, cz };
  }
  const notchG = mergeGeometries([paint(new THREE.SphereGeometry(1, 10, 6).scale(1, 0.62, 0.55), '#eac48c', 0.12, 0.3), paint(new THREE.SphereGeometry(1, 10, 4).scale(0.86, 0.13, 0.6), '#9a6236', 0.1, 0)]);
  /** One stroke of the axe: the tree shivers and the bite in its trunk grows. dir points from the tree to whoever struck it. */
  function hit(i, dir) {
    const q = byIndex.get(i); if (!q || i >= TREES.length || q.t.down) return; q.t.M0 ??= q.t.M.clone(); const s = shaking.find(s => s.t === q.t); if (s) s.k = 0; else shaking.push({ t: q.t, k: 0, dir }); const c = split(q.p); let m = marks.get(i); if (!m) { m = new THREE.Mesh(notchG, wm); m.userData.n = 0; marks.set(i, m); scene.add(m); } m.userData.n = Math.min(5, m.userData.n + 1); m.userData.t = 25;
    const n = m.userData.n, R = c.r * q.t.s, v = P.set(c.cx, CUT, c.cz).applyMatrix4(q.t.M0); m.position.set(v.x + Math.sin(dir) * R * (0.86 - n * 0.075), v.y, v.z + Math.cos(dir) * R * (0.86 - n * 0.075)); m.rotation.y = dir; m.scale.set(R * (0.4 + n * 0.1), 0.05 + n * 0.022, R * (0.22 + n * 0.1));
  }
  function setTree(i, on, dir = 0, instant) {
    const q = byIndex.get(i); if (!q || i >= TREES.length || !!q.t.down === !on) return; const t = q.t, c = split(q.p); if (t.M0) { t.M.copy(t.M0); const k = shaking.findIndex(s => s.t === t); if (k >= 0) shaking.splice(k, 1); } if (marks.has(i)) { scene.remove(marks.get(i)); marks.delete(i); } t.down = !on; let n = 0; for (const o of q.p.L) if (o.down) c.stump.setMatrixAt(n++, o.M); c.stump.count = n; c.stump.instanceMatrix.needsUpdate = true;
    if (!on && !instant) {
      // everything is placed relative to the cut, then turned about its far edge
      const base = new THREE.Vector3(c.cx, CUT, c.cz).applyMatrix4(t.M), R = c.r * t.s, g = new THREE.Group(), tip = new THREE.Group(), M = T1.makeRotationY(-dir).multiply(T2.makeTranslation(-base.x - Math.sin(dir) * R, -base.y, -base.z - Math.cos(dir) * R)).multiply(t.M).clone(), wood = new THREE.InstancedMesh(c.log, wm, 1), src = q.p.sets[0][2], lf = new THREE.InstancedMesh(src.geometry, src.material, 1);
      wood.setMatrixAt(0, M); lf.setMatrixAt(0, M); if (src.instanceColor) lf.setColorAt(0, t.C); for (const m of [wood, lf]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; tip.add(m); } tip.rotation.order = 'YXZ'; g.rotation.y = dir; g.add(tip); g.position.set(base.x + Math.sin(dir) * R, base.y, base.z + Math.cos(dir) * R); scene.add(g);
      const bx = src.geometry.boundingBox ?? (src.geometry.computeBoundingBox(), src.geometry.boundingBox), len = (bx.max.y * 0.6 - CUT) * t.s, fx = g.position.x + Math.sin(dir) * len, fz = g.position.z + Math.cos(dir) * len, slope = Math.atan2(base.y - Math.max(base.y - 3, groundHeight(fx, fz)) - 0.35 * t.s, len); falling.push({ g, tip, lf, M, t: 0, a: 0, w: 0.12, end: Math.PI / 2 + Math.max(-0.35, Math.min(0.5, slope)), hits: 0 });
    }
  }
  const fallen = dt => {
    for (let i = shaking.length; i--;) { const s = shaking[i]; s.k += dt; const e = Math.max(0, 1 - s.k / 0.55), a = Math.sin(s.k * 38) * 0.018 * e * e - Math.sin(Math.min(1, s.k * 7) * 3.14) * 0.012; AX.set(Math.cos(s.dir), 0, -Math.sin(s.dir)); P.setFromMatrixPosition(s.t.M0); s.t.M.makeTranslation(P.x, P.y, P.z).multiply(T1.makeRotationFromQuaternion(SQ.setFromAxisAngle(AX, e ? a : 0))).multiply(T2.makeTranslation(-P.x, -P.y, -P.z)).multiply(s.t.M0); s.t.k = -1; if (!e) { s.t.M.copy(s.t.M0); shaking.splice(i, 1); } }
    for (const [i, m] of marks) if ((m.userData.t -= dt) < 0) { scene.remove(m); marks.delete(i); }
    for (let i = falling.length; i--;) { const f = falling[i]; f.t += dt; if (f.hits < 3) { f.w += (0.25 + Math.sin(Math.min(f.a, 1.57)) * 4.6) * dt; f.a += f.w * dt; if (f.a >= f.end) { f.a = f.end; f.w *= -0.2; if (++f.hits === 1) f.down = f.t; if (f.hits === 3) f.w = 0; } } f.tip.rotation.x = f.a;
      if (f.down) { const k = f.t - f.down, lv = Math.max(0, 1 - Math.max(0, k - 1.3) / 1.6), sink = Math.max(0, k - 5.5); if (lv > 0) { f.lf.visible = true; T1.copy(f.M); const c = P.set(0, 4.2, 0).applyMatrix4(f.M); f.lf.setMatrixAt(0, T2.makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeScale(lv, lv, lv)).multiply(T1.premultiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)))); f.lf.instanceMatrix.needsUpdate = true; } else f.lf.visible = false; f.g.position.y -= sink > 0 ? dt * 0.55 : 0; if (sink > 2.4) { scene.remove(f.g); f.g.traverse(m => m.isInstancedMesh && m.dispose()); falling.splice(i, 1); } } }
  };
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(), FAR0 = 58; let lod = 40, FAR = FAR0; // beyond FAR: fewer leaves, and no shadow, for none would be drawn there
  /** Only draw trees in view (or close enough to cast a visible shadow), with full detail only up close. */
  function trees(camera) {
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position;
    for (const p of pools) {
      let dirty = false; for (const t of p.L) { const d = Math.hypot(t.x - c.x, t.y + 3 - c.y, t.z - c.z); ball.center.set(t.x, t.y + 3.6 * t.s, t.z); ball.radius = 4.4 * t.s; const k = t.down || d > far0 * U.thin.value ? 0 : d > 34 && !frustum.intersectsSphere(ball) ? 0 : d < lod + (t.k === 2 ? 2 : 0) ? 2 : d > FAR + (t.k === 3 ? -3 : 0) ? 3 : 1; if (k !== t.k) { t.k = k; dirty = true; } } if (!dirty) continue;
      for (const [k, W, F] of p.sets) { let n = 0; for (const t of p.L) if (t.k === k) { W.setMatrixAt(n, t.M); F.setMatrixAt(n, t.M); F.setColorAt(n++, t.C); } W.count = F.count = n; W.visible = F.visible = n > 0; W.instanceMatrix.needsUpdate = F.instanceMatrix.needsUpdate = true; if (F.instanceColor) F.instanceColor.needsUpdate = true; }
    }
  }
  const bg = cards([[0, 0.45, 0, 0.75], [0.55, 0.3, 0.2, 0.5], [-0.4, 0.3, -0.35, 0.55]], rng(8), 60, 0.62);
  for (const is of R0.islands) add(bg, lm, BUSHES.filter(b => b.is === is.id), (im, b, i) => { im.setMatrixAt(i, M.compose(P.set(b.x, b.y - 0.05, b.z), Q.setFromEuler(E.set(0, b.rot, 0)), S.setScalar(b.s))); im.setColorAt(i, C.set(b.color ?? (b.pink ? PURPLE[i % 5] : i % 3 === 0 ? TERRA[i % 4] : GREEN[i % 4])).multiplyScalar(b.pink ? 1 : 0.8)); });

  // berries on every bush
  const BR = 7, berries = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.08, 1), new THREE.MeshStandardMaterial({ color: '#e0304a', roughness: 0.3 }), Math.max(1, BUSHES.length) * BR), bm = BUSHES.map((b, i) => { const R = rng(i + 900); return Array.from({ length: BR }, () => { const a = R() * 6.28, u = 0.25 + R() * 0.7, r = 0.8 * b.s; return new THREE.Matrix4().makeTranslation(b.x + Math.cos(a) * r * Math.sqrt(1 - u * u * 0.8), b.y + (0.4 + u * 0.68) * b.s, b.z + Math.sin(a) * r * Math.sqrt(1 - u * u * 0.8)); }); }), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  function setBush(i, on) { if (!bm[i]) return; bm[i].forEach((m, k) => berries.setMatrixAt(i * BR + k, on ? m : gone)); berries.instanceMatrix.needsUpdate = true; } BUSHES.forEach((_, i) => setBush(i, true)); berries.frustumCulled = false; if (BUSHES.length) scene.add(berries);

  const { layers, petals } = shared(); for (const l of layers) { l.reset(); scene.add(l.group); } scene.add(petals); layers[0].group.visible = layers[1].group.visible = layers[3].group.visible = R0.env.grass > 0; layers[2].group.visible = R0.env.flowers > 0;

  // butterflies
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.bezierCurveTo(0.06, 0.2, 0.3, 0.24, 0.26, 0.06); wing.bezierCurveTo(0.24, -0.02, 0.2, -0.02, 0.17, -0.03); wing.bezierCurveTo(0.24, -0.16, 0.06, -0.2, 0, 0); const wg = new THREE.ShapeGeometry(wing, 5).rotateX(-Math.PI / 2), wl = wg.clone().scale(-1, 1, 1), flies = [], R = rng(31);
  for (let i = 0; i < (R0.env.flies ? 46 : 0); i++) { const is = R0.islands[i % Math.min(3, R0.islands.length)], a = R() * 6.28, d = R() * is.r * 0.7, m = new THREE.MeshBasicMaterial({ color: ['#ffb3cf', '#ffe08a', '#b9dcff', '#ffffff', '#ff9d6b'][i % 5], side: THREE.DoubleSide }), o = new THREE.Group(), A = new THREE.Mesh(wg, m), B = new THREE.Mesh(wl, m); o.add(A, B); scene.add(o); flies.push({ o, A, B, x: is.x + Math.cos(a) * d, z: is.z + Math.sin(a) * d, k: R() * 50, h: R0.type === 'land' ? groundHeight(is.x + Math.cos(a) * d, is.z + Math.sin(a) * d) : is.h }); }

  // dewblooms
  const stem = paint(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 5).translate(0, 0.37, 0), '#3f8a4a'), leaf = paint(new THREE.SphereGeometry(0.22, 7, 5).scale(1, 0.15, 0.45).translate(0.2, 0.18, 0), '#58b05a'), dg = mergeGeometries([stem, leaf, leaf.clone().rotateY(2.4)]), dm = toonMaterial(), gm = new THREE.MeshStandardMaterial({ color: R0.herb?.[1] ?? '#fff', emissive: R0.herb?.[2] ?? '#fff', emissiveIntensity: 1.7, roughness: 0.4, side: THREE.DoubleSide }), pet = []; for (let i = 0; i < 6; i++) pet.push(new THREE.SphereGeometry(0.17, 7, 6).scale(0.55, 0.25, 1).translate(0, 0, 0.17).rotateX(-0.6).rotateY(i / 6 * 6.283).translate(0, 0.78, 0)); const bloom = mergeGeometries(pet), dew = new Map();
  for (const d of R0.nodes) { if (d.chest) { const c = chest(); c.o.position.set(d.x, d.y, d.z); c.o.rotation.y = d.x; scene.add(c.o); dew.set(d.id, { ...d, ...c, on: true }); continue; } const o = new THREE.Group(), f = new THREE.Mesh(bloom, gm); o.add(new THREE.Mesh(dg, dm), f); o.position.set(d.x, d.y, d.z); o.scale.setScalar(1.25); o.traverse(m => { m.castShadow = true; }); scene.add(o); dew.set(d.id, { ...d, o, f, on: true }); }

  const fwd = new THREE.Vector3();
  return {
    dew, layers, petals, setTree, hit, setBush, setLod(d, shade = 54) { lod = d; FAR = Math.min(FAR0, shade + 4); }, setDensity(k) { layers.forEach((l, i) => l.setDensity(k * Math.min(1, i !== 2 ? R0.env.grass : R0.env.flowers))); }, detach() { for (const l of layers) l.group.removeFromParent(); petals.removeFromParent(); },
    update(t, dt, camera) {
      camera.getWorldDirection(fwd); fallen(dt); trees(camera); const l = Math.hypot(fwd.x, fwd.z) || 1, cp = U.cam.value; for (const g of layers) if (g.group.visible) g.update(cp.x + fwd.x / l * g.size * 0.3, cp.z + fwd.z / l * g.size * 0.3, cp.x, cp.z);
      for (const f of flies) { const a = t * 0.35 + f.k, x = f.x + Math.sin(a * 1.3) * 4 + Math.sin(a * 3.1), z = f.z + Math.cos(a) * 4 + Math.cos(a * 2.7), y = f.h + 2 + Math.sin(a * 2.2) * 0.5 + Math.sin(t * 5 + f.k) * 0.12; f.o.rotation.y = Math.atan2(x - f.o.position.x, z - f.o.position.z); f.o.position.set(x, y, z); const w = Math.sin(t * 16 + f.k) * 1.05; f.A.rotation.z = w; f.B.rotation.z = -w; }
      for (const d of dew.values()) { if (d.chest) { d.lid.rotation.x += ((d.on ? 0 : -1.9) - d.lid.rotation.x) * Math.min(1, dt * 6); d.gem.visible = d.on; continue; } const s = d.on ? 1 + Math.sin(t * 2 + d.x) * 0.06 : 0.001; d.f.scale.setScalar(d.f.scale.x + (s - d.f.scale.x) * Math.min(1, dt * 6)); }
    },
  };
}
function chest() {
  const mat = toonMaterial(), o = new THREE.Group(), mk = (L, p) => { const m = new THREE.Mesh(mergeGeometries(L), mat); m.castShadow = true; p.add(m); return m; }, gold = '#e8b84a', wood = '#7a4a2a';
  mk([paint(box(1.2, 0.55, 0.8, 0, 0.3, 0), wood, 0.15), ...[-0.5, 0.5].map(x => paint(box(0.12, 0.6, 0.86, x, 0.3, 0), gold)), paint(box(1.26, 0.08, 0.86, 0, 0.56, 0), gold)], o); const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.4); o.add(lid);
  mk([paint(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0, 0.4), wood, 0.15), ...[-0.5, 0.5].map(x => paint(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(x, 0, 0.4), gold))], lid);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: '#7fe0ff', emissive: '#39b6ff', emissiveIntensity: 2 })); gem.position.set(0, 0.55, 0.45); o.add(gem); o.scale.setScalar(1.15); return { o, lid, gem, f: gem };
}
