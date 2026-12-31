import * as THREE from 'three';
export const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function rng(s: number) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) P[i] = r(); }
export function vnoise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (p: number, q: number) => P[((q & 255) << 8) | (p & 255)]; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), v); }
export function fbm(x: number, y: number, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x + i * 17, y + i * 31); n += a; a *= .5; x *= 2.03; y *= 2.03; } return s / n; }
export function ridged(x: number, y: number, o = 5) { let a = .5, s = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(2 * vnoise(x + i * 13, y + i * 29) - 1); r *= r; s += a * r * w; w = clamp(r * 1.6, 0, 1); n += a; a *= .5; x *= 2.05; y *= 2.05; } return s / n; }
