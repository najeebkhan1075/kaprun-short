// Kaprun Funicular Fire (2000): valley station, glacier funicular, tunnel,
// faulty fan heater, escape below smoke, stove-flue analogy, memorial.
// Respectful: no bodies, no one burning, no jokes, no captions.
// Bridge look values unchanged (day az75/el48, golden az6/el7).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {}; // locked look: day az75/el48, golden az6/el7 from lights.ts
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private exterior = new THREE.Group(); private classroom = new THREE.Group();
  private village = new THREE.Group(); private clinic = new THREE.Group();
  private gate = new THREE.Group(); private dial = new THREE.Group(); private needle = new THREE.Group();
  private flagG = new THREE.Group(); private books = new THREE.Group(); private kettle = new THREE.Group();
  private clockHands = new THREE.Group(); private pages: THREE.Mesh[] = []; private birds: THREE.Mesh[] = [];
  private smokes: THREE.Mesh[] = []; private mist: THREE.Mesh[] = []; private glow: THREE.Mesh | null = null; private cab: THREE.Group | null = null;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream=M("cream","#f0d9a8"), white=M("white","#f7f2e4"), stone=M("stone","#b8ab94");
    const wood=lam("woodBeam",()=>({map:beam()})), planks=lam("planksHD",()=>({map:planksHD()}));
    const glass=M("glass","#7fb6c9"), red=M("red","#c0353a"), terra=M("terra","#b85c38");
    const snow=M("snow","#eef4f8"), snowD=M("snowD","#cfdde8"), rock=M("rock","#7d8894"), rockD=M("rockD","#59636e");
    const pine=M("pine","#2f6a44"), pineD=M("pineD","#245238"), dark=M("dark","#33291f"), tunnelM=M("tunnel","#4a4d55");
    const tunnelD=M("tunnelD","#23242a"), blue=M("blue","#2f5f8f"), yellow=M("yellow","#e8b93a");
    const steel=M("steel","#8d949c"), smokeM=M("smoke","#9aa0a8"), smokeD=M("smokeD","#666c75");
    const orange=M("orange","#e87830"), glowM=M("glow","#ffb347"), glassCol=M("glassCol","#bfe0ea");

    const pineTree=(G:THREE.Group,x:number,z:number,h:number)=>{
      G.add(cyl(wood,0.14,0.2,h*0.3,x,h*0.15,z,8));
      G.add(mesh(new THREE.ConeGeometry(h*0.3,h*0.62,10),pine,x,h*0.58,z));
      G.add(mesh(new THREE.ConeGeometry(h*0.22,h*0.5,10),pineD,x,h*0.82,z));
      G.add(mesh(new THREE.ConeGeometry(h*0.13,h*0.28,10),snow,x,h*0.98,z));
    };
    const train=(G:THREE.Group,x:number,y:number,z:number,sc:number,rot:number)=>{
      const T=new THREE.Group(); T.position.set(x,y,z); T.scale.setScalar(sc); T.rotation.z=rot;
      for(let i=0;i<4;i++){const cx=-3.3+i*2.2;
        T.add(bx(white,cx-1.02,0.45,-0.75,cx+1.02,2.35,0.75));
        T.add(bx(red,cx-1.02,0.45,0.72,cx+1.02,1.05,0.82));
        T.add(bx(rockD,cx-1.08,2.35,-0.82,cx+1.08,2.62,0.82));
        for(let wI=0;wI<3;wI++) T.add(bx(glass,cx-0.78+wI*0.56,1.35,0.76,cx-0.34+wI*0.56,2.12,0.84));
        T.add(bx(dark,cx-0.7,0.05,-0.5,cx-0.35,0.48,0.5)); T.add(bx(dark,cx+0.35,0.05,-0.5,cx+0.7,0.48,0.5));
      }
      T.add(bx(red,-4.55,0.45,-0.75,-4.32,2.35,0.75)); T.add(bx(red,4.32,0.45,-0.75,4.55,2.35,0.75));
      G.add(T); return T;
    };
    const smokePuff=(G:THREE.Group,x:number,y:number,z:number,r:number,mat:THREE.Material)=>{
      const m=sph(mat,r,x,y,z,1.25,0.85,0.8); m.castShadow=false; G.add(m); this.smokes.push(m); return m;
    };
    const skis=(G:THREE.Group,x:number,z:number,col:THREE.Material)=>{
      for(const dx of [-0.16,0.16]){const s=bx(col,x+dx-0.05,0,z-0.05,x+dx+0.05,1.9,z+0.05); s.rotation.z=0.16; G.add(s);}
    };

    // ---------- exterior: Kaprun valley, station, mountain, tunnel portal ----------
    {
      const G=this.exterior;
      G.add(bx(snow,-45,-0.08,-16,45,0,22));
      G.add(bx(snowD,-45,0,-16,45,0.05,-7));
      // Kitzsteinhorn massif
      const mtn=mesh(new THREE.ConeGeometry(17,19,7),rock,7,8.5,-17); mtn.scale.set(1.25,1,0.7); G.add(mtn);
      const cap=mesh(new THREE.ConeGeometry(7.5,8.5,7),snow,7,13.6,-17); cap.scale.set(1.25,1,0.7); G.add(cap);
      const mtn2=mesh(new THREE.ConeGeometry(12,13,7),rockD,-15,5.8,-19); mtn2.scale.set(1.2,1,0.7); G.add(mtn2);
      const cap2=mesh(new THREE.ConeGeometry(5,5.5,7),snow,-15,9.6,-19); cap2.scale.set(1.2,1,0.7); G.add(cap2);
      // valley station building left
      const S=new THREE.Group(); S.position.set(-5.8,0,-8.6); S.scale.setScalar(0.85);
      S.add(bx(cream,-3.4,0,-1.6,3.4,3.9,1.6));
      const roof=mesh(new THREE.ConeGeometry(4.4,2.0,4),lam("stationRoof",()=>({map:roofHD("#7a4a3a",false)})),0,4.9,0);
      roof.rotation.y=Math.PI/4; roof.scale.set(1.25,1,0.62); S.add(roof);
      S.add(bx(snow,-3.6,3.85,-1.8,3.6,4.05,1.8));
      for(let i=0;i<4;i++){const x=-2.4+i*1.6; S.add(bx(white,x-0.55,1.7,1.6,x+0.55,3.2,1.72)); S.add(bx(glass,x-0.42,1.85,1.72,x+0.42,3.05,1.8));}
      S.add(bx(wood,-0.7,0,1.6,0.7,2.5,1.78));
      G.add(S);
      // tunnel portal in mountainside right
      const P=new THREE.Group(); P.position.set(5.0,0,-8.8); P.scale.setScalar(0.85);
      P.add(bx(rock,-3.6,0,-1.2,3.6,6.4,0.6));
      P.add(bx(snow,-3.8,6.2,-1.2,3.8,6.75,0.7));
      P.add(bx(tunnelD,-1.85,0,0.55,1.85,4.1,0.75));
      const arch=cyl(tunnelD,1.85,1.85,0.22,0,4.1,0.65,20); arch.rotation.x=Math.PI/2; P.add(arch);
      const archRim=mesh(new THREE.TorusGeometry(1.95,0.18,8,24,Math.PI),stone,0,4.1,0.78); P.add(archRim);
      P.add(bx(stone,-2.15,0,0.6,-1.85,4.1,0.8)); P.add(bx(stone,1.85,0,0.6,2.15,4.1,0.8));
      G.add(P);
      // incline track from station up to portal
      for(const dz of [-0.55,0.55]) G.add(cableBetween(steel,V(-7.5,0.35,-4.6+dz),V(4.6,2.6,-6.0+dz),0.07));
      for(let i=0;i<11;i++){const u=i/10,x=-7.5+u*12.1,y=0.22+u*2.25,z=-5.3-u*0.7;
        const sl=bx(wood,x-0.12,y-0.1,z-0.85,x+0.12,y+0.02,z+0.85); sl.rotation.z=0.185; G.add(sl);}
      // platform + ski racks + pines
      G.add(bx(stone,-8.5,0,-3.6,1.5,0.32,-1.2));
      skis(G,-7.6,-2.6,red); skis(G,-6.9,-2.6,blue); skis(G,7.8,-3.4,yellow);
      for(const [x,z,h] of [[-11,-5,6.5],[11,-5,7.5],[-9.5,-9,8],[12,-10,9],[-13,-2,5.5],[13,-2,6]] as const) pineTree(G,x,z,h);
      const b=new Batch();
      for(let i=0;i<6;i++) prop(b,kit,"plant_bush",-12+i*4.8,0,-6.5,0.8);
      b.build(G,false);
      R.add(G);
      // animated funicular train (gate group)
      this.gate.position.set(-2,0.4,-5.2); train(this.gate,0,0,0,0.60,0.185); R.add(this.gate);
    }
    // ---------- tunnel interior ----------
    {
      const G=this.classroom;
      G.add(bx(tunnelD,-18,-0.1,-10,18,11,-8.6));
      G.add(bx(tunnelM,-18,7.6,-8.6,18,11,4));
      G.add(bx(tunnelM,-18,0,-8.6,-8.6,11,4)); G.add(bx(tunnelM,8.6,0,-8.6,18,11,4));
      // arched ribs receding
      for(let i=0;i<4;i++){const z=-7+i*2.6,s=1-i*0.06;
        const rib=mesh(new THREE.TorusGeometry(7.6*s,0.32,8,28,Math.PI),i%2?rockD:stone,0,1.2,z); G.add(rib);}
      // sloped track bed rising to the right
      const bed=bx(rockD,-11,-0.7,-4.6,11,0.1,-1.4); bed.rotation.z=0.16; G.add(bed);
      for(const dz of [-0.55,0.55]) G.add(cableBetween(steel,V(-10,0.1,-3+dz),V(10,3.3,-3+dz),0.07));
      for(let i=0;i<13;i++){const u=i/12,x=-9.6+u*19.2,y=-0.05+u*3.05;
        const sl=bx(wood,x-0.12,y-0.12,-3.9,x+0.12,y,-2.1); sl.rotation.z=0.16; G.add(sl);}
      G.add(bx(snowD,-14,-0.08,0.5,14,0,14)); // foreground floor (escape path / candles)
      train(G,0.2,0.95,-3.4,0.66,0.16);
      // broken rear window frame (shot 8) + abandoned skis
      const bw=new THREE.Group(); bw.position.set(-3.6,2.15,-1.9); bw.rotation.z=0.16;
      bw.add(bx(dark,-0.62,-0.55,-0.06,0.62,-0.42,0.06)); bw.add(bx(dark,-0.62,0.42,-0.06,0.62,0.55,0.06));
      bw.add(bx(dark,-0.62,-0.55,-0.06,-0.48,0.55,0.06)); bw.add(bx(dark,0.48,-0.55,-0.06,0.62,0.55,0.06));
      const shard=bx(glass,-0.45,-0.42,0,-0.05,0.1,0.05); shard.rotation.z=0.5; bw.add(shard);
      G.add(bw);
      skis(G,5.6,0.8,red); skis(G,-6.2,0.8,blue);
      // power cable along wall, snapped ends
      G.add(cableBetween(dark,V(-9,5.6,-6),V(-0.6,6.6,-6),0.09));
      G.add(cableBetween(dark,V(1.4,6.9,-6),V(9,7.8,-6),0.09));
      smokePuff(G,-3.4,3.9,-3.4,1.0,smokeD); smokePuff(G,-1.6,4.7,-3.6,1.35,smokeM);
      smokePuff(G,0.8,5.6,-3.8,1.6,smokeD); smokePuff(G,3.6,6.5,-4,1.9,smokeM);
      smokePuff(G,6.4,7.4,-4.2,2.2,smokeD);
      R.add(G);
    }
    // ---------- heater / investigation interior ----------
    {
      const G=this.village;
      G.add(bx(planks,-16,-0.08,-9,16,0,16));
      G.add(bx(cream,-16,0,-8.6,16,9.5,-8.2));
      // conductor cab panel centre
      G.add(bx(steel,-1.75,0.7,-3.4,1.75,5.6,-2.9));
      G.add(bx(rockD,-1.75,5.6,-3.4,1.75,6.0,-2.9));
      for(let i=0;i<4;i++) G.add(sph(i%2?red:yellow,0.17,-1.7+i*1.1,5.05,-2.82));
      G.add(bx(glass,-1.9,4.0,-2.95,1.9,4.65,-2.85));
      // fan heater box on panel, fan blades animated (clockHands)
      G.add(bx(white,-1.15,1.55,-2.95,1.15,3.55,-2.35));
      const grille=mesh(new THREE.TorusGeometry(0.82,0.1,8,28),dark,0,2.55,-2.3); G.add(grille);
      this.clockHands.position.set(0,2.55,-2.28);
      for(let i=0;i<3;i++){const bl=bx(steel,-0.13,0,-0.04,0.13,0.72,0.04); bl.rotation.z=i*2.09;
        const holder=new THREE.Group(); holder.rotation.z=i*2.09; holder.add(bx(steel,-0.13,0.08,-0.04,0.13,0.72,0.04)); this.clockHands.add(holder);}
      G.add(this.clockHands);
      const glow=sph(glowM,0.34,0,2.55,-2.18,1,1,0.45); glow.castShadow=false; G.add(glow); this.glow=glow;
      // hydraulic pipe leaking mist toward heater
      G.add(cableBetween(blue,V(-5.6,5.4,-3),V(-1.3,3.3,-2.7),0.17));
      G.add(cableBetween(steel,V(-5.6,5.4,-3),V(-6.4,1.2,-3),0.2));
      G.add(cyl(blue,0.62,0.62,1.7,-6.4,0.85,-3,14)); // hydraulic tank
      for(let i=0;i<9;i++){const u=i/8; const d=sph(glass,0.11+u*0.1,-2.9+u*1.9,3.9-u*1.15,-2.45); d.castShadow=false; G.add(d); this.mist.push(d);}
      // domestic home silhouette left (shot 6): house + same heater on table
      const H=new THREE.Group(); H.position.set(-6.3,0,-4.6);
      H.add(bx(terra,-1.9,0,-0.7,1.9,2.9,0.7));
      const hr=mesh(new THREE.ConeGeometry(2.7,1.7,4),dark,0,3.75,0); hr.rotation.y=Math.PI/4; hr.scale.set(1.15,1,0.55); H.add(hr);
      H.add(bx(yellow,-0.55,0.9,0.7,0.55,2.0,0.82)); H.add(bx(wood,-0.4,0,0.7,0.4,1.7,0.84));
      G.add(H);
      G.add(bx(wood,4.9,0.95,-3.6,7.1,1.12,-2.2));
      G.add(bx(white,5.35,1.12,-3.3,6.65,2.5,-2.6));
      const hg=mesh(new THREE.TorusGeometry(0.5,0.08,8,24),dark,6.0,1.82,-2.55); G.add(hg);
      // sealed extinguisher cabinet + blank detector (shot 12)
      G.add(bx(red,2.7,1.1,-4.4,4.1,3.5,-3.9));
      G.add(bx(glass,2.92,1.35,-3.92,3.88,3.25,-3.84));
      G.add(cyl(red,0.34,0.34,1.25,3.4,1.95,-4.15,12));
      const det=cyl(white,0.55,0.65,0.28,-3.3,6.7,-4,18); G.add(det);
      G.add(cableBetween(red,V(-3.75,6.35,-3.7),V(-2.85,7.05,-3.7),0.07));
      G.add(cableBetween(red,V(-3.75,7.05,-3.7),V(-2.85,6.35,-3.7),0.07));
      R.add(G);
    }
    // ---------- stove-flue analogy ----------
    {
      const G=this.clinic;
      G.add(bx(planks,-16,-0.08,-9,16,0,16));
      G.add(bx(cream,-16,0,-8.6,16,9.5,-8.2));
      G.add(bx(terra,-8.6,0,-6.4,-3.4,6.8,-5.6)); // chimney breast
      const stove=new THREE.Group(); stove.position.set(-0.7,0,-3.4);
      stove.add(bx(dark,-1.7,0.55,-1.0,1.7,3.1,1.0));
      stove.add(bx(orange,-1.05,1.15,1.0,1.05,2.45,1.12));
      stove.add(bx(yellow,-0.6,1.45,1.12,0.6,2.15,1.2));
      for(const sx of [-1,1]) stove.add(bx(dark,sx*1.3-0.14,0,-0.7,sx*1.3+0.14,0.6,0.7));
      G.add(stove);
      // steep flue pipe rising to the right, like the tunnel
      G.add(cableBetween(steel,V(-0.7,3.1,-3.6),V(5.6,8.2,-4.2),0.52));
      G.add(cableBetween(rockD,V(-0.7,3.1,-3.6),V(5.6,8.2,-4.2),0.58));
      smokePuff(G,5.8,8.6,-4.2,0.8,smokeM); smokePuff(G,6.6,9.4,-4.4,1.0,smokeD);
      // oxygen arrows drawn in below
      for(let i=0;i<3;i++){const a=mesh(new THREE.ConeGeometry(0.34,1.05,10),blue,-5.6+i*1.5,0.75,-1.6);
        a.rotation.z=-Math.PI/2; G.add(a);}
      R.add(G);
    }
    // ---------- smoke-direction arrows (dial group) ----------
    {
      const D=this.dial;
      for(let i=0;i<3;i++){const a=mesh(new THREE.ConeGeometry(0.42,1.35,10),orange,-3.4+i*3.4,4.6+i*1.15,-1.7);
        a.rotation.z=-0.95; D.add(a);}
      R.add(D);
    }
    // ---------- Austrian flag ----------
    {
      const F=this.flagG; F.position.set(-8.2,0,-4.2);
      F.add(cyl(steel,0.07,0.09,8.4,0,4.2,0,10));
      F.add(bx(red,0.1,7.15,-0.04,3.3,7.95,0.04));
      F.add(bx(white,0.1,6.35,-0.04,3.3,7.15,0.04));
      F.add(bx(red,0.1,5.55,-0.04,3.3,6.35,0.04));
      R.add(F);
    }
    // ---------- memorial: 155 glass columns + candles (books group) ----------
    {
      const B=this.books;
      B.add(bx(stone,-6.4,0,-5.6,6.4,0.55,-1.4));
      let n=0;
      for(let rI=0;rI<5;rI++) for(let cI=0;cI<31;cI++){
        const x=-5.85+cI*0.39, z=-5.05+rI*0.78, h=2.5+((cI*7+rI*13)%10)*0.22;
        B.add(bx(n%4?glassCol:white,x-0.1,0.55,z-0.1,x+0.1,0.55+h,z+0.1)); n++;
      }
      for(let i=0;i<9;i++){const x=-4.8+i*1.2;
        B.add(cyl(white,0.17,0.2,0.62,x,0.31,-0.55,10));
        const fl=sph(glowM,0.13,x,0.78,-0.55,0.8,1.35,0.8); fl.castShadow=false; B.add(fl);}
      R.add(B);
    }
    // ---------- gondola cabin (kettle group, shot 13) ----------
    {
      const K=this.kettle;
      K.add(cableBetween(dark,V(-13,8.8,-5.4),V(13,11.4,-5.4),0.05));
      K.add(cableBetween(dark,V(-13,8.35,-4.6),V(13,10.95,-4.6),0.05));
      const cab=new THREE.Group(); cab.position.set(0,4.4,-5);
      cab.add(bx(red,-1.65,0,-1.05,1.65,2.5,1.05));
      cab.add(bx(glass,-1.45,1.25,1.05,1.45,2.3,1.16));
      cab.add(bx(white,-1.75,2.5,-1.12,1.75,2.78,1.12));
      cab.add(bx(steel,-0.12,2.78,-0.12,0.12,4.35,0.12));
      K.add(cab); this.cab=cab;
      // sealed tunnel entrance (concrete slab over portal, shot 13 foreground right)
      K.add(bx(stone,2.7,0,-3.1,5.9,4.2,-2.75));
      K.add(bx(rockD,2.7,4.2,-3.1,5.9,4.6,-2.75));
      R.add(K);
    }
    // ---------- snowfall + birds ----------
    {
      for(let i=0;i<14;i++){
        const pg=mesh(new THREE.PlaneGeometry(0.2,0.2),new THREE.MeshBasicMaterial({color:"#ffffff",side:THREE.DoubleSide}));
        pg.castShadow=false; pg.layers.set(NOINK); this.pages.push(pg); R.add(pg);
      }
      for(let i=0;i<5;i++){
        const bd=mesh(new THREE.ConeGeometry(0.22,0.85,6),dark,0,0,0);
        bd.castShadow=false; this.birds.push(bd); R.add(bd);
      }
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = ![4,5,6,7,8,9,10,11,12].includes(id);
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.exterior.visible = [1,2,3,11,13,14].includes(id);
    this.classroom.visible = [4,7,8,9].includes(id);
    this.village.visible = [5,6,12].includes(id);
    this.clinic.visible = id===10;
    this.dial.visible = id===9 || id===10;
    this.flagG.visible = id===2 || id===14;
    this.books.visible = id===11 || id===14;
    this.books.position.set(0,0,0.4);
    this.kettle.visible = id===13;
    this.gate.visible = [1,2,3].includes(id);
    if(id===1){const u=smooth((tau-0.4)/4.2); this.gate.position.set(-2.6+u*5.4,0.35+u*1.55,-5.2-u*0.5);}
    if(id===2){const u=smooth((tau-9.5)/2.2); this.gate.position.set(-3.4+u*2.2,0.35+u*0.42,-5.0);}
    if(id===3){const u=smooth((tau-12.2)/2.8); this.gate.position.set(-1.2+u*5.6,0.75+u*1.75,-5.5); this.gate.scale.setScalar(0.72);}
    else this.gate.scale.setScalar(1);
    if(this.cab) this.cab.position.x = -4.5 + smooth((tau-59.4)/2.6)*8.5;
    this.clockHands.rotation.z = id===5||id===6 ? t*9 : 0;
    if(this.glow) this.glow.scale.setScalar(id===5||id===6 ? 1+Math.sin(t*11)*0.22 : 0.55);
    this.mist.forEach((m,i)=>{ m.visible = id===5; const u=((t*0.7)+i/9)%1;
      m.position.set(-2.9+u*1.9,3.9-u*1.15,-2.45); });
    this.smokes.forEach((m,i)=>{ const inTunnel=[4,7,8,9].includes(id);
      m.visible = inTunnel ? i<5 : (id===10 && i>=5);
      const bob=Math.sin(t*1.3+i*1.7)*0.14; m.position.y += 0; m.scale.y=0.85+bob*0.3; });
    this.flagG.rotation.y = Math.sin(t*1.6)*0.06;
    this.pages.forEach((pg,i)=>{
      pg.visible=[1,2,3,13,14].includes(id);
      if(!pg.visible) return;
      const cyc=((t*0.14)+i/14)%1;
      pg.position.set(-9+((i*61)%180)/10, 8.6-cyc*8.4, -3+((i*37)%70)/10);
      pg.rotation.set(t*(1.2+i%3), t*1.6+i, i*0.7);
    });
    this.birds.forEach((bd,i)=>{
      bd.visible=id===13||id===14;
      if(!bd.visible) return;
      const cyc=((t*0.07)+i/5)%1;
      bd.position.set(-14+cyc*28, 7.6+Math.sin(t*2+i*2)*0.35+(i%3)*0.6, -13-i*1.4);
      bd.rotation.set(0,0,-Math.PI/2+Math.sin(t*7+i)*0.25);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
