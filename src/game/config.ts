// Gameplay and rendering constants. Metres, seconds, radians unless noted.
export type RifleId = 'vantage' | 'longbow';
export interface Rifle { id: RifleId; name: string; caliber: string; v0: number; drag: number; mag: number; reserve: number; damage: number; zoom: number[]; bolt: number; reload: number; recoil: number; sway: number; barrel: number; unlock: number; note: string }
export const RIFLES: Record<RifleId, Rifle> = {
  vantage: { id: 'vantage', name: 'Vantage SR-7', caliber: '7.62 mm', v0: 870, drag: 0.00052, mag: 5, reserve: 30, damage: 100, zoom: [4, 6, 9, 12], bolt: 1.15, reload: 2.7, recoil: 1, sway: 1, barrel: 0.60, unlock: 0, note: 'Light and quick to cycle' },
  longbow: { id: 'longbow', name: 'Longbow LR-33', caliber: '8.6 mm', v0: 940, drag: 0.00034, mag: 5, reserve: 25, damage: 160, zoom: [5, 8, 12, 20], bolt: 1.35, reload: 3.1, recoil: 1.45, sway: 1.2, barrel: 0.72, unlock: 2, note: 'Flatter shot, 20x scope, heavier recoil' }
};
export type Difficulty = 'Recruit' | 'Marksman' | 'Veteran';
export const DIFFICULTY: Record<Difficulty, { damage: number; accuracy: number; react: number; marker: boolean; readout: boolean; note: string }> = {
  Recruit: { damage: 9, accuracy: .55, react: 1.5, marker: true, readout: true, note: 'A red dot shows where the bullet will land' },
  Marksman: { damage: 15, accuracy: .85, react: 1, marker: false, readout: true, note: 'You get range and wind, and hold for them yourself' },
  Veteran: { damage: 22, accuracy: 1.15, react: .7, marker: false, readout: false, note: 'No range or wind readout' }
};
export type Quality = 'Low' | 'Medium' | 'High' | 'Ultra';
export const QUALITY: Record<Quality, { pr: number; shadow: number; cascades: number; ao: boolean; msaa: number; veg: number; aniso: number }> = {
  Low: { pr: .75, shadow: 1024, cascades: 2, ao: false, msaa: 0, veg: .35, aniso: 2 }, Medium: { pr: 1, shadow: 1024, cascades: 3, ao: false, msaa: 2, veg: .7, aniso: 4 },
  High: { pr: 1.25, shadow: 2048, cascades: 3, ao: true, msaa: 4, veg: 1, aniso: 8 }, Ultra: { pr: 2, shadow: 4096, cascades: 3, ao: true, msaa: 4, veg: 1.3, aniso: 16 }
};
export const LIGHT = { bias: -0.00022, normalBias: 0.035, maxFar: 720, exposure: 1.22, env: .95 };
export const POST = { bloom: .28, bloomThreshold: 1.6, vignette: .3, grain: .035 };
export interface Perch { x: number; z: number; h: number; name: string }
export const PERCH: Perch[] = [{ x: -22, z: 236, h: 33, name: 'South ridge' }, { x: 196, z: 58, h: 27, name: 'East spur' }, { x: -118, z: -252, h: 46, name: 'North cliff' }];
export const EYE = { stand: 1.62, crouch: 1.12 };
export const settings = { quality: 'High' as Quality, difficulty: 'Recruit' as Difficulty, sensitivity: 1, volume: .8, invert: false, rifle: 'vantage' as RifleId };
export type Settings = typeof settings;
