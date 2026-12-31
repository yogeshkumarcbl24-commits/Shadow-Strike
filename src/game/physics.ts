// Thin Rapier wrapper: static level, dynamic props, bullet and sight rays.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Collider, Surface } from './kit';
export interface Hit { d: number; p: THREE.Vector3; n: THREE.Vector3; s: Surface | 'glass' | 'prop' | 'fence'; ref?: any; c: RAPIER.Collider }
export class Physics {
  world: RAPIER.World; fixed: RAPIER.RigidBody; meta = new Map<number, { s: any; ref?: any; thin?: boolean }>(); bodies: { b: RAPIER.RigidBody; o: THREE.Object3D; life: number }[] = []; private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  static init() { return RAPIER.init(); }
  constructor() { this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = 1 / 60; this.fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); }
  box(c: Collider, ref?: any, s: any = c.s, thin = false) { const k = this.world.createCollider(RAPIER.ColliderDesc.cuboid(...c.h).setTranslation(c.p.x, c.p.y, c.p.z).setRotation(c.q).setFriction(.8), this.fixed); this.meta.set(k.handle, { s, ref, thin }); return k; }
  mesh(p: Float32Array, i: Uint32Array, s: Surface) { const k = this.world.createCollider(RAPIER.ColliderDesc.trimesh(p, i).setFriction(.9), this.fixed); this.meta.set(k.handle, { s }); }
  dynamic(o: THREE.Object3D, desc: RAPIER.ColliderDesc, mass: number, life = 1e9, ref?: any, s: any = 'prop') { const p = o.position, q = o.quaternion, b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setAngularDamping(.4)), k = this.world.createCollider(desc.setMass(mass).setFriction(.7).setRestitution(.25), b); this.meta.set(k.handle, { s, ref }); const e = { b, o, life }; this.bodies.push(e); return e; }
  remove(k: RAPIER.Collider) { this.meta.delete(k.handle); this.world.removeCollider(k, false); }
  drop(e: { b: RAPIER.RigidBody; o: THREE.Object3D }) { this.world.removeRigidBody(e.b); this.bodies = this.bodies.filter(x => x !== e); e.o.removeFromParent(); }
  cast(o: THREE.Vector3, d: THREE.Vector3, max: number, thin = true): Hit | null { Object.assign(this.ray.origin, { x: o.x, y: o.y, z: o.z }); Object.assign(this.ray.dir, { x: d.x, y: d.y, z: d.z }); const h = this.world.castRayAndGetNormal(this.ray, max, true, undefined, undefined, undefined, undefined, thin ? undefined : (c: RAPIER.Collider) => !this.meta.get(c.handle)?.thin); if (!h) return null; const m = this.meta.get(h.collider.handle), n = new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z); if (n.dot(d) > 0) n.negate(); return { d: h.timeOfImpact, p: o.clone().addScaledVector(d, h.timeOfImpact), n, s: m?.s || 'dirt', ref: m?.ref, c: h.collider }; }
  // True when nothing solid stands between two points (glass and fences do not block sight)
  clear(a: THREE.Vector3, b: THREE.Vector3) { const d = b.clone().sub(a), l = d.length(); return !this.cast(a, d.divideScalar(l), l - .15, false); }
  step(dt: number) { this.world.timestep = dt; this.world.step(); for (const e of [...this.bodies]) { const p = e.b.translation(), q = e.b.rotation(); e.o.position.set(p.x, p.y, p.z); e.o.quaternion.set(q.x, q.y, q.z, q.w); if ((e.life -= dt) < 0) this.drop(e); } }
}
export { RAPIER };
