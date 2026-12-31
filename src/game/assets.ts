// Texture loading and the shared PBR material library.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import soldierData from '../soldier.data';
import type { Stage } from './stage';
import { fbm, clamp } from './math';
export type MatName = 'concrete' | 'plaster' | 'corrugated' | 'wood' | 'paint' | 'camo' | 'canvas' | 'polymer' | 'steel' | 'rubber';
export const TILE: Record<string, number> = { concrete: 3.2, plaster: 3, corrugated: 2.6, wood: 1.5, paint: 1.7, camo: 2, canvas: .8, polymer: .12, steel: .8, rubber: .5 };
export class Assets {
  mat = {} as Record<MatName, THREE.MeshStandardMaterial>; tex: Record<string, THREE.Texture> = {}; soldier: any; glass: THREE.MeshPhysicalMaterial; noise: THREE.Texture; cards: Record<string, THREE.MeshStandardMaterial> = {}; wind = { value: 0 };
  constructor(public stage: Stage) {}
  async load(tick: (k: number) => void) {
    const L = new THREE.TextureLoader(), A = Math.min(this.stage.q.aniso, this.stage.r.capabilities.getMaxAnisotropy()), names = ['sand', 'rock', 'gravel', 'concrete', 'plaster', 'corrugated', 'wood', 'paint', 'camo', 'canvas', 'polymer'].flatMap(n => [n + '_c', n + '_n', n + '_r']).concat(['soldier_foe', 'soldier_officer', 'soldier_ally', 'soldier_n']); let done = 0;
    const one = (n: string, ext: string) => L.loadAsync(`./tex/${n}.${ext}`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = A; if (!/_(n|r)$/.test(n)) t.colorSpace = THREE.SRGBColorSpace; this.tex[n] = t; tick(++done / (names.length + 3)); }, () => { throw new Error('texture ' + n + ' did not load'); });
    await Promise.all([...names.map(n => one(n, 'jpg')), ...['grass', 'shrub', 'pine'].map(n => one(n, 'png'))]);
    for (const n of ['soldier_foe', 'soldier_officer', 'soldier_ally', 'soldier_n']) { this.tex[n].flipY = false; this.tex[n].needsUpdate = true; }
    const b = atob(soldierData), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.soldier = await new GLTFLoader().parseAsync(u.buffer, '');
    const n = 256, d = new Uint8Array(n * n * 4), bl = (f: number, x: number, y: number, o: number) => { const u = x / n, v = y / n, g = (a: number, b: number) => fbm(a * f + o, b * f + o, 5); const w = (t: number) => t * t * (3 - 2 * t), U = w(u), W = w(v); return (g(u, v) * (1 - U) + g(u - 1, v) * U) * (1 - W) + (g(u, v - 1) * (1 - U) + g(u - 1, v - 1) * U) * W; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = clamp((bl([5, 9, 18][k], x, y, 40 + k * 20) - .5) * 2.1 + .5, 0, 1) * 255; d[i + 3] = 255; } const t = this.noise = new THREE.DataTexture(d, n, n); Object.assign(t, { wrapS: 1000, wrapT: 1000, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); this.stage.cloudTex.value = t;
    const S = this.stage, mk = (k: string, o: any = {}) => S.lit(new THREE.MeshStandardMaterial({ map: this.tex[k + '_c'], normalMap: this.tex[k + '_n'], roughnessMap: this.tex[k + '_r'], metalnessMap: this.tex[k + '_r'], aoMap: this.tex[k + '_r'], roughness: 1, metalness: 1, vertexColors: true, ...o }), { key: 'std', apply: () => {} });
    for (const k of ['concrete', 'plaster', 'corrugated', 'wood', 'paint', 'polymer'] as const) this.mat[k] = mk(k); this.mat.camo = mk('camo', { side: THREE.DoubleSide }); this.mat.canvas = mk('canvas', { side: THREE.DoubleSide }); this.mat.steel = mk('paint', { metalness: 1.6, roughness: .72, map: null }); this.mat.rubber = mk('polymer', { roughness: 1.25 });
    this.glass = S.lit(new THREE.MeshPhysicalMaterial({ color: 0x0d1518, roughness: .06, metalness: .2, transparent: true, opacity: .82, envMapIntensity: 1.6 }), { key: 'glass', apply: () => {} });
    const sway = (k: string, amp: number) => S.lit(new THREE.MeshStandardMaterial({ map: this.tex[k], alphaTest: k === 'pine' ? .3 : .36, side: THREE.DoubleSide, roughness: .95, vertexColors: false }), { key: 'card' + amp, uniforms: { uW: this.wind }, apply: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 ip=instanceMatrix[3].xyz; float sw=sin(uW*1.9+ip.x*.4+ip.z*.3)*.5+sin(uW*4.3+ip.x*1.7)*.22; transformed.x+=sw*uv.y*uv.y*${amp.toFixed(3)}; transformed.z+=sw*uv.y*uv.y*${(amp * .6).toFixed(3)};\n#endif`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(normal.x*.35,1.,normal.z*.35));'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); } });
    this.cards = { grass: sway('grass', .10), shrub: sway('shrub', .06), pine: sway('pine', .07) };
  }
  tinted(k: MatName, c: number, o: any = {}) { const m = this.mat[k].clone(); m.color.set(c); m.vertexColors = false; Object.assign(m, o); return this.stage.lit(m, { key: 'std', apply: () => {} }); }
}
