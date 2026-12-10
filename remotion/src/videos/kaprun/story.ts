// Kaprun Funicular Fire. Timed to words.json (224 words, 67.572 s). Respectful: no bodies, no jokes.
export const FPS = 30; export const TOTAL = 2027; export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150]; export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 38.593; export const HIT = 32.237; export const FLAK = 45.388; export const PATCH = 34.240; export const KETTLE = 63.548;
export type Light = "day" | "golden"; export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 152, light: "day", crowd: "none", tau: (t) => t },
  { id: 2, a: 152, b: 359, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 359, b: 461, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 461, b: 606, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 606, b: 766, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 766, b: 880, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 880, b: 1027, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 1027, b: 1158, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 1158, b: 1298, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1298, b: 1445, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1445, b: 1589, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1589, b: 1718, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1718, b: 1868, light: "golden", crowd: "none", tau: (t) => t },
  { id: 14, a: 1868, b: 2027, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 7: 8, 9: 8, 11: 8, 13: 8, 14: 8 };
export const FLASH_AT = 152;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([4.83, 4.10, 13.70],[0, 2.65, 0],pushK(f,0,0.0017),{fov:45,roll:0});
const S1b=(f:number)=>dolly([-4.14, 3.85, 12.90],[0, 2.55, 0],pushK(f,76,0.0017),{fov:43,roll:0.035});
const S2a=(f:number)=>dolly([-6.32, 4.90, 15.20],[0, 2.75, 0],pushK(f,152,0.0017),{fov:45,roll:0});
const S2b=(f:number)=>dolly([5.40, 4.65, 14.40],[0, 2.65, 0],pushK(f,255,0.0017),{fov:43,roll:-0.035});
const S3a=(f:number)=>dolly([4.37, 4.50, 14.20],[0, 2.55, 0],pushK(f,359,0.0017),{fov:45,roll:0});
const S3b=(f:number)=>dolly([-3.68, 4.25, 13.40],[0, 2.45, 0],pushK(f,410,0.0017),{fov:43,roll:0.035});
const S4a=(f:number)=>dolly([-3.68, 3.90, 12.70],[0, 2.45, 0],pushK(f,461,0.0017),{fov:45,roll:0});
const S4b=(f:number)=>dolly([3.10, 3.65, 11.90],[0, 2.35, 0],pushK(f,533,0.0017),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([2.99, 4.50, 14.20],[0, 2.65, 0],pushK(f,606,0.0017),{fov:45,roll:0});
const S5b=(f:number)=>dolly([-4.71, 4.25, 13.40],[0, 2.55, 0],pushK(f,686,0.0017),{fov:43,roll:0.035});
const S6a=(f:number)=>dolly([-5.98, 4.70, 15.20],[0, 2.65, 0],pushK(f,766,0.0017),{fov:45,roll:0});
const S6b=(f:number)=>dolly([5.06, 4.45, 14.40],[0, 2.55, 0],pushK(f,823,0.0017),{fov:43,roll:-0.035});
const S7a=(f:number)=>dolly([5.29, 4.60, 14.70],[0, 2.65, 0],pushK(f,880,0.0017),{fov:45,roll:0});
const S7b=(f:number)=>dolly([-4.48, 4.35, 13.90],[0, 2.55, 0],pushK(f,953,0.0017),{fov:43,roll:0.035});
const S8a=(f:number)=>dolly([-6.90, 5.30, 16.20],[0, 2.75, 0],pushK(f,1027,0.0017),{fov:45,roll:0});
const S8b=(f:number)=>dolly([5.86, 5.05, 15.40],[0, 2.65, 0],pushK(f,1092,0.0017),{fov:43,roll:-0.035});
const S9a=(f:number)=>dolly([1.38, 4.10, 14.20],[0, 2.55, 0],pushK(f,1158,0.0017),{fov:45,roll:0});
const S9b=(f:number)=>dolly([-1.15, 3.85, 13.40],[0, 2.45, 0],pushK(f,1228,0.0017),{fov:43,roll:-0.035});
const S10a=(f:number)=>dolly([-4.14, 4.20, 13.70],[0, 2.65, 0],pushK(f,1298,0.0017),{fov:45,roll:0});
const S10b=(f:number)=>dolly([3.56, 3.95, 12.90],[0, 2.55, 0],pushK(f,1371,0.0017),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([5.06, 4.60, 14.70],[0, 2.65, 0],pushK(f,1445,0.0017),{fov:45,roll:0});
const S11b=(f:number)=>dolly([-4.25, 4.35, 13.90],[0, 2.55, 0],pushK(f,1517,0.0017),{fov:43,roll:0.035});
const S12a=(f:number)=>dolly([-5.52, 4.90, 15.20],[0, 2.85, 0],pushK(f,1589,0.0017),{fov:45,roll:0});
const S12b=(f:number)=>dolly([4.71, 4.65, 14.40],[0, 2.75, 0],pushK(f,1653,0.0017),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([5.75, 4.90, 15.20],[0, 2.75, 0],pushK(f,1718,0.0017),{fov:45,roll:0});
const S13b=(f:number)=>dolly([-4.83, 4.65, 14.40],[0, 2.65, 0],pushK(f,1793,0.0017),{fov:43,roll:0.035});
const S14a=(f:number)=>dolly([-5.06, 4.30, 14.20],[0, 2.75, 0],pushK(f,1868,0.0017),{fov:45,roll:0});
const S14b=(f:number)=>dolly([4.25, 4.05, 13.40],[0, 2.65, 0],pushK(f,1947,0.0017),{fov:43,roll:-0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:76,dur:26,s:S1b}],
 2:[{f:152,s:S2a},{f:255,dur:26,s:S2b}],
 3:[{f:359,s:S3a},{f:410,dur:26,s:S3b}],
 4:[{f:461,s:S4a},{f:533,dur:26,s:S4b}],
 5:[{f:606,s:S5a},{f:686,dur:26,s:S5b}],
 6:[{f:766,s:S6a},{f:823,dur:26,s:S6b}],
 7:[{f:880,s:S7a},{f:953,dur:26,s:S7b}],
 8:[{f:1027,s:S8a},{f:1092,dur:26,s:S8b}],
 9:[{f:1158,s:S9a},{f:1228,dur:26,s:S9b}],
 10:[{f:1298,s:S10a},{f:1371,dur:26,s:S10b}],
 11:[{f:1445,s:S11a},{f:1517,dur:26,s:S11b}],
 12:[{f:1589,s:S12a},{f:1653,dur:26,s:S12b}],
 13:[{f:1718,s:S13a},{f:1793,dur:26,s:S13b}],
 14:[{f:1868,s:S14a},{f:1947,dur:26,s:S14b}],
};
const KICKS: [number, number][] = [[HIT, 0.45], [EXPLODE, 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:7,focus:()=>[0,2.4,0]},
{f:152,cInf:0,focus:()=>[0,2.0,0]},
{f:359,cInf:6,focus:()=>[0,2.0,0]},
{f:461,cInf:10,focus:()=>[0,1.8,0]},
{f:606,cInf:5,focus:()=>[0,2.2,0]},
{f:766,cInf:0,focus:()=>[0,2.0,0]},
{f:880,cInf:6,focus:()=>[0,2.1,0]},
{f:1027,cInf:0,focus:()=>[0,2.2,0]},
{f:1158,cInf:9,focus:()=>[0,1.9,0]},
{f:1298,cInf:8,focus:()=>[0,2.0,0]},
{f:1445,cInf:6,focus:()=>[0,2.1,0]},
{f:1589,cInf:5,focus:()=>[0,2.4,0]},
{f:1718,cInf:0,focus:()=>[0,2.2,0]},
{f:1868,cInf:6,focus:()=>[0,2.3,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
