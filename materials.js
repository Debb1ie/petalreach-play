import * as THREE from 'three';
import * as TX from './textures.js';
import { rng, noise, smooth, areaMix, edgeR } from '/shared/world.js';

/** Turns time into a beat whose rate may change: it carries on from where it was instead of leaping, as t * rate would. */
export const clock = () => { let p, last; return (t, rate) => { p = last === undefined ? t * rate : p + Math.max(0, Math.min(0.1, t - last)) * rate; last = t; return p; }; };

// Random lattice sampled by every shader: one texture read is far cheaper than hashing four corners.
function noiseTexture() { const R = rng(12), d = new Uint16Array(65536); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(R()); const t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

// Haze that glows towards the sun instead of one flat grey, on everything lit. It costs one dot product.
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 hazeC = fogColor;
  #if ( defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD ) ) && NUM_DIR_LIGHTS > 0
    float hazeS = max( 0., dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) ); vec3 hazeL = directionalLights[ 0 ].color / ( 0.001 + max( directionalLights[ 0 ].color.r, max( directionalLights[ 0 ].color.g, directionalLights[ 0 ].color.b ) ) );
    hazeC = mix( fogColor * vec3( .9, .95, 1.02 ), fogColor * .72 + hazeL * vec3( .4, .35, .27 ), hazeS * hazeS * hazeS * .8 );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeC, fogFactor );`);
// The plain picture (no after-effects, as on Intel graphics) gets its contrast and depth of colour here instead.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { vec3 c = NeutralToneMapping( color ); float l = dot( c, vec3( .3, .59, .11 ) ); c = max( vec3( 0. ), mix( vec3( l ), c, 1.07 ) ); c = mix( c, c * c * ( 3. - 2. * c ), .3 * step( l, 1. ) ); return c * mix( vec3( .93, .98, 1.07 ), vec3( 1.03, 1., .95 ), smoothstep( .0, .6, l ) ); }`);
export const SUN = new THREE.Vector3(-0.62, 0.5, 0.42).normalize();
const V3 = () => ({ value: new THREE.Vector3() });
/** Uniform objects shared by every shader. */
export const U = { thin: { value: 1 },
  // what glassy things show (mirror.js), and how wet the land is
  env: { value: null }, env2: { value: null }, envAt: V3(), envAt2: V3(), envMix: { value: 0 }, damp: { value: 0 },
  time: { value: 0 }, nT: { value: noiseTexture() }, map: { value: null }, wMin: { value: new THREE.Vector2() }, wSize: { value: 490 },
  // everything below is repainted when a region loads
  // aT: colour of the ground and height of the grass across a many-countried land; aW: where it lies, how wide it is, and whether there is one
  aT: { value: null }, aW: { value: new THREE.Vector4(0, 0, 1, 0) }, g1: V3(), g2: V3(), g3: V3(), path: V3(), stone: V3(), sand: V3(), slope: { value: 0 }, dirt: { value: 1 }, gh: { value: 1 }, sky1: V3(), sky2: V3(), sky3: V3(), glow: V3(), cloud: { value: 1 }, mA: V3(), mB: V3(), mC: V3(), mV: { value: new THREE.Vector2(.45, 1) },
  center: { value: new THREE.Vector2() }, cam: { value: new THREE.Vector3() }, push: { value: new THREE.Vector3(0, -99, 0) }, sun: { value: SUN },
  // kept by weather.js: how much night, how strong the wind, and the tint for things the lights do not reach
  night: { value: 0 }, gust: { value: 1 }, rain: { value: 0 }, sea: { value: 0 }, lit: { value: new THREE.Color(1, 1, 1) }, halo: null,
};
export const NOISE = /* glsl */`
uniform highp sampler2D nT; uniform highp sampler2D aT; uniform vec4 aW; uniform vec3 g1,g2,g3;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(nT,(i+f+.5)/256.).r; }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.13+7.)*.29+vn(p*4.41-3.)*.16; }
vec3 lawn(vec2 p){ float a=vn(p*.045),b=vn(p*.21+9.); vec3 c=mix(mix(g1,g2,a*.75+b*.25),g3,smoothstep(.62,.95,b)*.35); vec3 q=texture2D(aT,(p-aW.xy)/aW.z).rgb*mix(vec3(.52,.55,.66),vec3(1.48,1.36,1.04),a*.7+b*.3); return mix(c,q,step(.5,aW.w)); }
`;
/** The surroundings as seen from w looking along r. The picture was taken from one place, so the ray is bent to meet it. */
export const ENV = /* glsl */`
uniform samplerCube env,env2; uniform vec3 envAt,envAt2; uniform float envMix;
vec3 envFrom(vec3 q,vec3 r){ float b=dot(q,r); return q+r*(sqrt(max(b*b-dot(q,q)+1600.,1.))-b); }
vec3 around(vec3 w,vec3 r,float blur){ vec3 c=textureLod(env,envFrom(w-envAt,r),blur).rgb; if(envMix>.01) c=mix(c,textureLod(env2,envFrom(w-envAt2,r),blur).rgb,envMix); return min(c,vec3(4.)); }
`;
export const ENVU = { env: U.env, env2: U.env2, envAt: U.envAt, envAt2: U.envAt2, envMix: U.envMix };
/** A thin film of rain on whatever faces the sky. wp: where, wn: which way it faces. */
const FILM = /* glsl */`
uniform float uDamp;
vec3 filmed(vec3 c,vec3 wp,vec3 wn,float amt){ float k=uDamp*amt; if(k<.01) return c; vec3 v=normalize(cameraPosition-wp); float fr=pow(1.-max(dot(v,wn),0.),4.), run=.55+.45*vn(wp.xz*2.3+wp.y*1.7); return mix(c*(1.-.3*k),around(wp,reflect(-v,wn),2.2),k*run*(.05+.62*fr)); }
`;
let blank; /** Draws the ground colours of a land with several countries, their edges running into each other. */
function countries(R) {
  blank ??= (() => { const t = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; })(); if (U.aT.value && U.aT.value !== blank) U.aT.value.dispose(); if (!R.areas) { U.aT.value = blank; U.aW.value.w = 0; return; }
  const N = 256, d = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, home = R.heartColor, I = R.islands[0]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = R.minX + (i + 0.5) / N * R.size, z = R.minZ + (j + 0.5) / N * R.size, [a, b, w, c] = areaMix(R, x, z), A = R.areas[a], B = R.areas[b], D = Math.hypot(x - I.x, z - I.z), t = D / edgeR(I, Math.atan2(z - I.z, x - I.x)), sand = smooth(0.83, 0.88, t + (noise(x * 0.05, z * 0.05) - 0.5) * 0.05), k = (j * N + i) * 4;
    for (let q = 0; q < 3; q++) { let v = A.color[q] * (1 - w) + B.color[q] * w; v += (home.color[q] - v) * c; d[k + q] = hf(v + ([0.58, 0.46, 0.27][q] * (A.id === 'maw' ? 0.35 : 1) - v) * sand); } d[k + 3] = hf((A.gh * (1 - w) + B.gh * w) * (1 - c) + home.gh * c); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.aT.value = t; U.aW.value.set(R.minX, R.minZ, R.size, 1);
}
export function paintRegion(R) {
  countries(R);   const e = R.env, set = (u, a) => u.value.set(...a); U.wMin.value.set(R.minX, R.minZ); U.wSize.value = R.size;
  set(U.g1, e.lawn[0]); set(U.g2, e.lawn[1]); set(U.g3, e.lawn[2]); set(U.path, e.path); set(U.stone, e.stone); set(U.sand, R.type === 'isles' ? [.5, .4, .24] : R.areas ? [.58, .46, .27] : e.lawn[1]); U.slope.value = R.type === 'isles' ? 0 : 1; U.gh.value = e.gh; U.dirt.value = R.type === 'cave' || !(e.grass > 0) ? 0 : 1;
  set(U.sky1, e.sky[0]); set(U.sky2, e.sky[1]); set(U.sky3, e.sky[2]); set(U.glow, e.glow); U.cloud.value = e.cloud; set(U.mA, e.motes.a); set(U.mB, e.motes.b); set(U.mC, e.motes.c); U.mV.value.set(e.motes.v, e.motes.s);
}
export function patch(mat, uniforms, vert, frag, key) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { nT: U.nT, aT: U.aT, aW: U.aW, g1: U.g1, g2: U.g2, g3: U.g3 });
    for (const [k, v] of Object.entries(vert)) s.vertexShader = s.vertexShader.replace(k === 'pars' ? '#include <common>' : `#include <${k}>`, k === 'pars' ? '#include <common>\n' + v : v);
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k === 'pars' ? '#include <common>' : `#include <${k}>`, k === 'pars' ? '#include <common>\n' + v : v);
  };
  mat.customProgramCacheKey = () => key; return mat;
}

let _rock;
/** Chiselled stone with triplanar texture and moss on upward faces. */
export function rockMaterial({ tint = 0xffffff, moss = 1, local = false, flat = false, scale = 0.16 } = {}) {
  _rock ??= TX.rock();
  const m = new THREE.MeshLambertMaterial({ color: tint, flatShading: flat });
  return patch(m, { ...ENVU, uDamp: U.damp, rMap: { value: _rock.map }, rNor: { value: _rock.normal }, uMoss: { value: moss }, uRS: { value: scale } }, {
    pars: 'varying vec3 vRP; varying vec3 vRN; varying vec3 vWN; varying vec3 vWP;',
    begin_vertex: `#include <begin_vertex>
      mat4 rm = modelMatrix;
      #ifdef USE_INSTANCING
        rm = modelMatrix * instanceMatrix;
      #endif
      vWN = normalize(mat3(rm) * objectNormal); vWP = (rm * vec4(transformed,1.)).xyz;
      ${local ? 'vRP = position * 2.2; vRN = objectNormal;' : 'vRP = (rm * vec4(transformed,1.)).xyz; vRN = vWN;'}`,
  }, {
    pars: `varying vec3 vRP; varying vec3 vRN; varying vec3 vWN; varying vec3 vWP; uniform sampler2D rMap, rNor; uniform float uMoss, uRS; ${NOISE}${ENV}${FILM}`,
    opaque_fragment: 'outgoingLight=filmed(outgoingLight,vWP,inverseTransformDirection(normal,viewMatrix),.35+.65*smoothstep(.1,.8,vWN.y));\n#include <opaque_fragment>',
    color_fragment: `vec3 bw = pow(abs(normalize(vRN)), vec3(4.)); bw /= (bw.x+bw.y+bw.z);
      vec4 rt = texture2D(rMap, vRP.zy*uRS)*bw.x + texture2D(rMap, vRP.xz*uRS)*bw.y + texture2D(rMap, vRP.xy*uRS)*bw.z;
      diffuseColor.rgb *= rt.rgb * mix(vec3(.82,.72,.68), vec3(1.08,.98,.9), vn(vRP.xz*.3+vRP.y*.5));
      float ms = smoothstep(.42,.8, normalize(vWN).y + (vn(vRP.xz*1.7+vRP.y)-.5)*.65 + (rt.a-.5)*.35) * uMoss;
      diffuseColor.rgb = mix(diffuseColor.rgb, lawn(vRP.xz)*(.62+rt.a*.6), ms);`,
    normal_fragment_maps: `vec3 rn = (texture2D(rNor, vRP.zy*uRS).xyz*2.-1.)*bw.x + (texture2D(rNor, vRP.xz*uRS).xyz*2.-1.)*bw.y + (texture2D(rNor, vRP.xy*uRS).xyz*2.-1.)*bw.z;
      vec3 rw = bw.x*vec3(0.,rn.y,rn.x) + bw.y*vec3(rn.x,0.,rn.y) + bw.z*vec3(rn.x,rn.y,0.);
      normal = normalize(normal + (viewMatrix*vec4(rw,0.)).xyz*.85*(1.-ms*.5));`,
  }, 'rock' + local);
}
/** Toon material for buildings: stone gets courses of blocks, wood gets grain, roofs get tiles and plaster gets stains. */
export function builtMaterial({ roughness, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.userData.flash = { value: 0 };
  return patch(m, { ...ENVU, uDamp: U.damp, uFlash: m.userData.flash }, { pars: 'varying vec3 vBP,vBN,vWP;', begin_vertex: `#include <begin_vertex>
 vBP=position; vBN=objectNormal; vec4 bw4=vec4(position,1.);
 #ifdef USE_INSTANCING
 bw4=instanceMatrix*bw4;
 #endif
 vWP=(modelMatrix*bw4).xyz;` }, {
    opaque_fragment: '{ vec3 wn=inverseTransformDirection(normal,viewMatrix); outgoingLight=filmed(outgoingLight,vWP,wn,.3+.7*smoothstep(.15,.7,wn.y)); }\n#include <opaque_fragment>',
    pars: `varying vec3 vBP,vBN,vWP; uniform float uFlash; ${NOISE}${ENV}${FILM}
      float ln(float v,float w){ float f=fwidth(v), d=abs(fract(v-.5)-.5); return (1.-smoothstep(w,w+f*1.3+.01,d))*(1.-smoothstep(.25,.7,f)); }`,
    color_fragment: `#include <color_fragment>
      { vec3 an=abs(normalize(vBN)), c=diffuseColor.rgb; bool flatTop=an.y>.72; vec2 q=flatTop?vBP.xz:vec2(an.x>an.z?vBP.z:vBP.x,vBP.y);
      float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), sat=(mx-mn)/max(mx,.001), n=vn(q*2.1+vBP.z*.3), f=vn(q*9.+4.);
      float stone=(1.-smoothstep(.2,.36,sat))*(1.-smoothstep(.5,.68,mx)), wood=smoothstep(.5,.66,sat)*(1.-smoothstep(.36,.5,mx)), tile=smoothstep(.66,.8,sat)*smoothstep(.42,.54,mx)*step(.15,an.y);
      vec2 b=vec2(q.x/.95,q.y/.46); b.x+=.5*mod(floor(b.y),2.); float id=vn(floor(b)*1.7+30.); float jt=max(ln(b.x,.025),ln(b.y,.05));
      vec3 st=c*(.74+.5*id)*(.86+.28*f)*(1.-.5*jt);
      vec2 w=an.y>.72?vec2(q.x*2.6,q.y*.5):vec2(q.y*2.6,q.x*.5); float gr=vn(vec2(w.x*5.,w.y*2.)+n*2.); vec3 wd=c*(.7+.6*gr)*(1.-.45*ln(w.x*1.15,.03));
      vec2 r=vec2(vBP.x+vBP.z,vBP.y)*vec2(2.1,2.6); r.x+=.5*mod(floor(r.y),2.); vec3 tl=c*(.8+.4*vn(floor(r)*2.3+9.))*(1.-.35*max(ln(r.x,.04),ln(r.y,.07)));
      vec3 pl=c*(.88+.2*n)*(.95+.1*f); c=mix(mix(mix(pl,st,stone),wd,wood),tl,tile); diffuseColor.rgb=c; }`,
    lights_fragment_end: `#include <lights_fragment_end>
      float rim = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.directDiffuse += diffuseColor.rgb*rim*vec3(.6,.52,.42) + vec3(1.,.85,.7)*uFlash;`,
  }, 'built');
}
/** Painted vertex-colour material with a soft rim light, for creatures and props. */
export function toonMaterial({ roughness, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.userData.flash = { value: 0 };
  return patch(m, { uFlash: m.userData.flash }, { pars: 'varying vec3 vTP;', begin_vertex: '#include <begin_vertex>\n vTP=position;' }, {
    pars: `varying vec3 vTP; uniform float uFlash; ${NOISE}`,
    color_fragment: `#include <color_fragment>
      diffuseColor.rgb*=.9+.13*vn(vTP.xy*7.+vTP.z*5.)+.09*vn(vTP.zy*23.+vTP.x*17.);
      // close up: fine fibres along the piece, and small worn spots
      { float nr=1.-smoothstep(5.,16.,length(vViewPosition)); if(nr>.01){ float fb=vn(vec2(vTP.x*46.+vTP.z*37.,vTP.y*6.)), sp=vn(vTP.xz*15.+vTP.y*11.); diffuseColor.rgb*=1.+nr*((fb-.5)*.26-.16*smoothstep(.66,.86,sp)); } }`,
    lights_fragment_end: `#include <lights_fragment_end>
      float rim = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 3.);
      reflectedLight.directDiffuse += diffuseColor.rgb*rim*vec3(1.1,.95,.75) + vec3(1.,.85,.7)*uFlash;`,
  }, 'toon');
}

/** The toon material for people, with real strands in the hair and cloth that moves.
    fx marks a vertex. x: 0 plain, 1 to 1.9 hair (each lock its own number), 2 cloth. y: metres across.
    z: how far along, 0 to 1 for hair and in metres for cloth. w: how freely it moves. */
export function personMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), u = m.userData; u.flash = { value: 0 }; u.flap = { value: 0.02 }; u.ph = { value: 0 }; u.wet = { value: 0 }; u.blow = { value: new THREE.Vector2() };
  return patch(m, { uFlash: u.flash, uFlap: u.flap, uPh: u.ph, uWet: u.wet, uBlow: u.blow }, {
    pars: 'attribute vec4 fx; varying vec4 vFx; varying vec3 vTP; uniform float uFlap,uPh,uWet; uniform vec2 uBlow; vec3 clothOff;',
    beginnormal_vertex: `#include <beginnormal_vertex>
      // things without this mark (blades, shields, tools) read as (0,0,0,1), so ask for the kind as well
      clothOff=vec3(0.); if(fx.w>0.&&fx.x>.5){
        vec3 o=normalize(vec3(position.x,0.,position.z+.04)); float dry=1.-.72*uWet;
        if(fx.x>1.95){ // waves run from the neck to the hem, and a slower swell runs across them
          float q=fx.z*8.5-uPh+fx.y*3.2, r=fx.z*15.-uPh*1.63-fx.y*7., A=uFlap*fx.w*dry;
          float f=A*(.62+.5*sin(q)+.2*sin(r)), dl=A*(4.25*cos(q)+3.*cos(r)), da=A*(1.6*cos(q)-1.4*cos(r));
          clothOff=o*(f-uWet*fx.w*.045); float side=dot(objectNormal,o)<0.?-1.:1.; objectNormal=normalize(objectNormal+side*(vec3(0.,dl,0.)-vec3(o.z,0.,-o.x)*da));
        } else { float q=position.y*7.+uPh*.8+fx.x*9.; clothOff=vec3(sin(q),0.,cos(q*.83)-.35)*fx.w*uFlap*.55*dry; }
        float bw=fx.w*fx.w*(fx.x>1.95?.16:.3); clothOff+=vec3(uBlow.x,length(uBlow)*.4,uBlow.y)*bw;
      }`,
    begin_vertex: '#include <begin_vertex>\n vTP=position; vFx=fx; transformed+=clothOff;' }, {
    pars: `varying vec4 vFx; varying vec3 vTP; uniform float uFlash,uWet; float sH=.5,sB=0.,isHair=0.,isCloth=0.; ${NOISE}`,
    color_fragment: `#include <color_fragment>
      isHair=step(.5,vFx.x)*step(vFx.x,1.95); isCloth=step(1.95,vFx.x);
      float fy=fwidth(vFx.y);
      if(isHair>.5){
        float id=vFx.x*70., x=vFx.y+.005*sin(vFx.z*5.+id), l=vFx.z;
        float a=vn(vec2(x*62.,l*1.3+id)), b=vn(vec2(x*190.+9.,l*2.+id)), c=vn(vec2(x*460.,l*3.+id)), b2=vn(vec2(x*190.+9.45,l*2.+id));
        float ka=1.-smoothstep(.35,1.1,fy*62.), kb=1.-smoothstep(.35,1.1,fy*190.), kc=1.-smoothstep(.35,1.1,fy*460.);
        sH=.5+(a-.5)*.75*ka+(b-.5)*.8*kb+(c-.5)*.5*kc; sB=(b-b2)*kb;
        float tip=smoothstep(.66,1.,l); if(vFx.x>1.92){ float st=vn(vec2(vTP.x*620.+vTP.z*410.,vTP.y*540.-vTP.z*230.)); if(st<smoothstep(.62,1.,l)*1.02) discard; tip=0.; l=0.; } if(l>1.05 || tip>.02 && a*.55+mix(.5,b,kb)*.45<tip*.8) discard;
        diffuseColor.rgb*=(.42+1.16*sH)*(1.-.4*uWet);
      } else {
        diffuseColor.rgb*=.9+.13*vn(vTP.xy*7.+vTP.z*5.)+.09*vn(vTP.zy*23.+vTP.x*17.);
        if(isCloth>.5){ float k=1.-smoothstep(.25,.8,fy*260.); diffuseColor.rgb*=1.+k*.09*(sin(vFx.y*1633.)*sin(vFx.z*1633.)); float d=vn(vec2(vFx.y*9.,vFx.z*2.5)+4.); diffuseColor.rgb*=1.-uWet*(.34+.22*d); }
        else diffuseColor.rgb*=1.-.14*uWet;
      }`,
    normal_fragment_maps: `#include <normal_fragment_maps>
      vec3 sT=vec3(0.,1.,0.); if(isHair>.5){ vec3 dn=normalize((viewMatrix*vec4(0.,-1.,0.,0.)).xyz); dn-=normal*dot(normal,dn); sT=dn/max(length(dn),.05); normal=normalize(normal+cross(normal,sT)*sB*1.1); }
      else if(isCloth>.5&&uWet>.02){ float e=vn(vec2(vFx.y*26.,vFx.z*5.)), f=vn(vec2(vFx.y*26.+.4,vFx.z*5.)); normal=normalize(normal+vec3((e-f)*1.5*uWet,0.,0.)); }`,
    lights_fragment_end: `#include <lights_fragment_end>
      vec3 vd=normalize(vViewPosition); float rim=pow(1.-saturate(dot(normal,vd)),3.);
      reflectedLight.directDiffuse+=diffuseColor.rgb*rim*vec3(1.1,.95,.75)*(1.-.5*isHair)+vec3(1.,.85,.7)*uFlash;
      #if NUM_DIR_LIGHTS > 0
        vec3 sl=directionalLights[0].direction, hv=normalize(sl+vd), lc=directionalLights[0].color; float nl=saturate(dot(normal,sl)*.7+.3);
        if(isHair>.5){ float th=dot(normalize(sT+normal*((sH-.5)*.5)),hv); float s=pow(max(0.,1.-th*th),46.+60.*uWet); reflectedLight.directDiffuse+=lc*(diffuseColor.rgb*.5+.018)*s*nl*(.25+sH)*(1.+1.4*uWet); }
        else if(uWet>.02) reflectedLight.directDiffuse+=lc*pow(saturate(dot(normal,hv)),isCloth>.5?38.:70.)*uWet*nl*.15;
      #endif`,
  }, 'person');
}
