import * as THREE from 'three';
import { getGlowTexture } from './models';

interface Particle {
  alive: boolean;
  px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number;
  size: number;
  gravity: number;
  drag: number;
  color: THREE.Color;
}

export interface BurstOptions {
  speed?: number;
  life?: number;
  size?: number;
  gravity?: number;
  drag?: number;
  up?: number;
  radius?: number;
}

/**
 * Pooled instanced glow particles. One draw call handles every spark, dust puff,
 * death burst and celebration flash.
 */
export class ParticlePool {
  readonly mesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private cursor = 0;
  private dummy = new THREE.Object3D();
  private tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene, max = 300) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.castShadow = false;
    for (let i = 0; i < max; i++) {
      this.particles.push({
        alive: false, px: 0, py: -10, pz: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1, size: 1, gravity: 0, drag: 0, color: new THREE.Color(0xffffff),
      });
      this.dummy.position.set(0, -100, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.tmpColor.set(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  burst(x: number, y: number, z: number, color: string, count: number, opts: BurstOptions = {}): void {
    const speed = opts.speed ?? 2.6;
    const life = opts.life ?? 0.55;
    const size = opts.size ?? 0.42;
    const gravity = opts.gravity ?? 2.4;
    const drag = opts.drag ?? 1.6;
    const up = opts.up ?? 0.35;
    const radius = opts.radius ?? 0.15;
    const baseColor = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const elev = Math.random() * Math.PI * 0.5 * (1 - up * 0.3) + up * 0.6;
      const sp = speed * (0.35 + Math.random() * 0.8);
      p.alive = true;
      p.px = x + Math.cos(angle) * radius * Math.random();
      p.py = y + Math.random() * radius * 0.8;
      p.pz = z + Math.sin(angle) * radius * Math.random();
      p.vx = Math.cos(angle) * Math.cos(elev) * sp;
      p.vy = Math.sin(elev) * sp + 0.4;
      p.vz = Math.sin(angle) * Math.cos(elev) * sp;
      p.life = life * (0.6 + Math.random() * 0.6);
      p.maxLife = p.life;
      p.size = size * (0.55 + Math.random() * 0.75);
      p.gravity = gravity;
      p.drag = drag;
      p.color.copy(baseColor).offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.18);
    }
  }

  ring(x: number, y: number, z: number, color: string, count: number, radius: number, speed: number, opts: BurstOptions = {}): void {
    const baseColor = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % this.particles.length;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.1;
      const sp = speed * (0.8 + Math.random() * 0.35);
      p.alive = true;
      p.px = x + Math.cos(angle) * radius;
      p.py = y + 0.05;
      p.pz = z + Math.sin(angle) * radius;
      p.vx = Math.cos(angle) * sp;
      p.vy = 0.8 + Math.random() * 0.6;
      p.vz = Math.sin(angle) * sp;
      p.life = (opts.life ?? 0.55) * (0.75 + Math.random() * 0.4);
      p.maxLife = p.life;
      p.size = (opts.size ?? 0.36) * (0.65 + Math.random() * 0.5);
      p.gravity = opts.gravity ?? 1.4;
      p.drag = opts.drag ?? 1.7;
      p.color.copy(baseColor);
    }
  }

  update(dt: number, cameraQuat: THREE.Quaternion): void {
    const d = this.dummy;
    let anyColor = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.alive) {
        d.position.set(0, -100, 0);
        d.scale.setScalar(0);
        d.quaternion.copy(cameraQuat);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        d.position.set(0, -100, 0);
        d.scale.setScalar(0);
        d.quaternion.copy(cameraQuat);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        continue;
      }
      p.vy -= p.gravity * dt;
      const dragFactor = Math.max(0, 1 - p.drag * dt);
      p.vx *= dragFactor;
      p.vz *= dragFactor;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      if (p.py < 0.05) {
        p.py = 0.05;
        p.vy *= -0.25;
      }
      const t = p.life / p.maxLife;
      const scale = p.size * Math.sin(Math.min(1, Math.sqrt(t)) * Math.PI * 0.5) * (0.35 + 0.65 * t);
      d.position.set(p.px, p.py, p.pz);
      d.quaternion.copy(cameraQuat);
      d.scale.setScalar(scale);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
      this.mesh.setColorAt(i, p.color);
      anyColor = true;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (anyColor && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
