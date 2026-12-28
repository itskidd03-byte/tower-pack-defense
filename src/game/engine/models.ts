import * as THREE from 'three';
import type { TroopDef, TroopLook } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Shared low-poly material and geometry cache
// ─────────────────────────────────────────────────────────────────────────────

const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const geometryCache = new Map<string, THREE.BufferGeometry>();

export interface MatOptions {
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  doubleSide?: boolean;
  depthWrite?: boolean;
  blending?: THREE.Blending;
  vertexColors?: boolean;
}

export function mat(color: string, options: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${JSON.stringify(options)}`;
  let m = materialCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      flatShading: true,
      metalness: options.metalness ?? 0.05,
      roughness: options.roughness ?? 0.82,
      emissive: options.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: options.emissiveIntensity ?? (options.emissive ? 1 : 0),
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      depthWrite: options.depthWrite ?? true,
      side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      vertexColors: options.vertexColors ?? false,
      blending: options.blending ?? THREE.NormalBlending,
    });
    materialCache.set(key, m);
  }
  return m;
}

export function metalMat(color: string, rough = 0.34): THREE.MeshStandardMaterial {
  return mat(color, { metalness: 0.72, roughness: rough });
}

export function glowMat(color: string, intensity = 1.5): THREE.MeshStandardMaterial {
  return mat(color, { emissive: color, emissiveIntensity: intensity, metalness: 0.25, roughness: 0.3 });
}

export function clothMat(color: string): THREE.MeshStandardMaterial {
  return mat(color, { metalness: 0.0, roughness: 0.95 });
}

export function additiveMat(color: string, opacity = 1): THREE.MeshStandardMaterial {
  return mat(color, {
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    emissive: color,
    emissiveIntensity: 1.4,
    roughness: 0.4,
    metalness: 0,
  });
}

function keyOf(parts: (string | number)[]): string {
  return parts.join(':');
}

export function boxGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const k = keyOf(['box', w.toFixed(3), h.toFixed(3), d.toFixed(3)]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    geometryCache.set(k, g);
  }
  return g;
}

export function cylGeo(rTop: number, rBottom: number, h: number, seg = 6): THREE.BufferGeometry {
  const k = keyOf(['cyl', rTop.toFixed(3), rBottom.toFixed(3), h.toFixed(3), seg]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
    geometryCache.set(k, g);
  }
  return g;
}

export function coneGeo(r: number, h: number, seg = 5): THREE.BufferGeometry {
  const k = keyOf(['cone', r.toFixed(3), h.toFixed(3), seg]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.ConeGeometry(r, h, seg);
    geometryCache.set(k, g);
  }
  return g;
}

export function icoGeo(r: number, detail = 1): THREE.BufferGeometry {
  const k = keyOf(['ico', r.toFixed(3), detail]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.IcosahedronGeometry(r, detail);
    geometryCache.set(k, g);
  }
  return g;
}

export function octaGeo(r: number, detail = 0): THREE.BufferGeometry {
  const k = keyOf(['octa', r.toFixed(3), detail]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.OctahedronGeometry(r, detail);
    geometryCache.set(k, g);
  }
  return g;
}

export function dodecaGeo(r: number): THREE.BufferGeometry {
  const k = keyOf(['dodeca', r.toFixed(3)]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.DodecahedronGeometry(r, 0);
    geometryCache.set(k, g);
  }
  return g;
}

export function torusGeo(r: number, tube: number, radialSeg = 6, tubularSeg = 14, arc = Math.PI * 2): THREE.BufferGeometry {
  const k = keyOf(['torus', r.toFixed(3), tube.toFixed(3), radialSeg, tubularSeg, arc.toFixed(3)]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.TorusGeometry(r, tube, radialSeg, tubularSeg, arc);
    geometryCache.set(k, g);
  }
  return g;
}

export function planeGeo(w: number, h: number): THREE.BufferGeometry {
  const k = keyOf(['plane', w.toFixed(3), h.toFixed(3)]);
  let g = geometryCache.get(k);
  if (!g) {
    g = new THREE.PlaneGeometry(w, h);
    geometryCache.set(k, g);
  }
  return g;
}

export function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0, y = 0, z = 0,
  rx = 0, ry = 0, rz = 0,
  cast = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

export function addBox(
  parent: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material,
  x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true,
): THREE.Mesh {
  return addMesh(parent, boxGeo(w, h, d), material, x, y, z, rx, ry, rz, cast);
}

const UP = new THREE.Vector3(0, 1, 0);

export function beamBetween(
  parent: THREE.Object3D,
  from: [number, number, number],
  to: [number, number, number],
  radius: number,
  material: THREE.Material,
  segments = 5,
  cast = true,
): THREE.Mesh {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = new THREE.Mesh(cylGeo(1, 1, 1, segments), material);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(radius, len, radius);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.castShadow = cast;
  parent.add(m);
  return m;
}

// Textures built on a canvas (glow sprite, particles, signs).
export function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let glowTexture: THREE.CanvasTexture | null = null;
export function getGlowTexture(): THREE.CanvasTexture {
  if (!glowTexture) glowTexture = makeGlowTexture();
  return glowTexture;
}

export function makeGlowSprite(color: string, scale: number, opacity = 0.7): THREE.Sprite {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(scale);
  return sprite;
}

// ─────────────────────────────────────────────────────────────────────────────
// Actor rig and builder
// ─────────────────────────────────────────────────────────────────────────────

export type AttackStyle = 'melee' | 'bow' | 'crossbow' | 'chakram' | 'cast';

export interface ActorRig {
  wrapper: THREE.Group;
  root: THREE.Group;
  upper: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftBase: number;
  rightBase: number;
  attackStyle: AttackStyle;
  height: number;
  baseScale: number;
  glowColor: string;
  cape?: THREE.Mesh;
  wingsL?: THREE.Group;
  wingsR?: THREE.Group;
  wingsBaseL?: number;
  wingsBaseR?: number;
  caster?: THREE.Group;
  casterCore?: THREE.Object3D;
  offhand?: THREE.Group;
  weaponR?: THREE.Group;
  weaponL?: THREE.Group;
  floatingBits?: THREE.Object3D[];
  phase: number;
}

export interface ActorVisual {
  wrapper: THREE.Group;
  rig: ActorRig;
}

export function buildTroopVisual(def: TroopDef): ActorVisual {
  let attackStyle: AttackStyle | undefined;
  if (def.role === 'Ranged') {
    if (def.look.weapon === 'bow') attackStyle = 'bow';
    else if (def.look.weapon === 'crossbow') attackStyle = 'crossbow';
    else if (def.look.weapon === 'chakram') attackStyle = 'chakram';
    else attackStyle = 'cast';
  }
  return buildActorFromLook(def.look, { attackStyle, rarityGlow: def.rarity === 'legendary' || def.rarity === 'folium' });
}

export interface LookBuildOptions {
  attackStyle?: AttackStyle;
  rarityGlow?: boolean;
  noCape?: boolean;
}

function hideEyes(parent: THREE.Object3D, y: number, z: number, spread = 0.075, color = '#16111c'): void {
  const em = mat(color, { roughness: 0.6 });
  addBox(parent, 0.045, 0.05, 0.03, em, -spread, y, z, 0, 0, 0, false);
  addBox(parent, 0.045, 0.05, 0.03, em, spread, y, z, 0, 0, 0, false);
}

function addHalo(upper: THREE.Group, color: string, y: number): void {
  const halo = addMesh(upper, torusGeo(0.28, 0.028, 5, 18), glowMat(color, 1.8), 0, y, -0.02, Math.PI / 2, 0, 0, false);
  halo.userData.isHalo = true;
}

function addPlume(upper: THREE.Group, y: number, color: string, scale = 1): void {
  const g = new THREE.Group();
  g.position.set(0, y, -0.04);
  upper.add(g);
  const pm = clothMat(color);
  addBox(g, 0.12, 0.34, 0.075, pm, 0, 0.13, -0.16, 0.48, 0, 0, false).scale.setScalar(scale);
  addBox(g, 0.1, 0.26, 0.06, pm, 0, 0.27, -0.34, 0.95, 0, 0, false).scale.setScalar(scale);
  addMesh(g, icoGeo(0.075, 0), glowMat(color, 0.6), 0, 0.01, -0.03, 0, 0, 0, false);
}

function addHeadDetails(upper: THREE.Group, look: TroopLook, headY: number, s: number): void {
  const skin = clothMat(look.skin ?? '#e2b088');
  const hair = clothMat(look.hair ?? '#4a3324');
  const metal = metalMat(look.metal ?? '#b8c1cc');
  const primary = clothMat(look.primary);
  const accent = look.glow ? glowMat(look.glow, 1.5) : metalMat(look.accent);
  const dark = mat('#11131b', { roughness: 0.7 });
  const glow = look.glow ? glowMat(look.glow, 1.7) : accent;
  const h = new THREE.Group();
  h.position.set(0, headY, 0);
  h.scale.setScalar(s);
  upper.add(h);

  // Base head and neck.
  addMesh(upper, cylGeo(0.105, 0.13, 0.16, 6), skin, 0, headY - 0.27, 0, 0, 0, 0, false);
  addMesh(h, icoGeo(0.225, 1), skin, 0, 0, 0.02, 0, 0, 0, true).scale.set(0.95, 1.04, 0.95);
  hideEyes(h, 0.03, 0.205);

  switch (look.head) {
    case 'bare': {
      addMesh(h, icoGeo(0.238, 1), hair, 0, 0.075, -0.035, 0, 0, 0, false).scale.set(1, 0.82, 1.0);
      addBox(h, 0.38, 0.09, 0.2, hair, 0, 0.13, -0.08, 0.2, 0, 0, false);
      break;
    }
    case 'hood': {
      const hood = addMesh(h, icoGeo(0.3, 1), primary, 0, 0.055, -0.055, 0, 0, 0, false);
      hood.scale.set(1.02, 1.12, 1.08);
      addMesh(h, coneGeo(0.22, 0.36, 5), primary, 0, 0.34, -0.14, -0.35, 0, 0, false);
      // Face peeks out of the hood.
      addMesh(h, icoGeo(0.185, 1), skin, 0, -0.015, 0.15, 0, 0, 0, false).scale.set(0.9, 1, 0.65);
      hideEyes(h, 0.02, 0.265);
      // Cowl over the shoulders.
      addMesh(upper, cylGeo(0.3, 0.44, 0.26, 7), primary, 0, headY - 0.34, -0.04, 0, 0, 0, false);
      break;
    }
    case 'kettle': {
      addMesh(h, icoGeo(0.255, 1), metal, 0, 0.11, -0.01, 0, 0, 0, false).scale.set(1, 0.72, 1);
      addMesh(h, cylGeo(0.37, 0.37, 0.045, 8), metal, 0, 0.06, 0.03, 0, 0, 0, false);
      addMesh(h, coneGeo(0.06, 0.15, 5), metal, 0, 0.27, -0.02, 0, 0, 0, false);
      break;
    }
    case 'knight': {
      addMesh(h, icoGeo(0.255, 1), metal, 0, 0.07, 0, 0, 0, 0, false).scale.set(1, 1.02, 1);
      addBox(h, 0.34, 0.24, 0.11, metal, 0, -0.02, 0.18, 0, 0, 0, false);
      addBox(h, 0.29, 0.05, 0.03, dark, 0, 0.035, 0.245, 0, 0, 0, false);
      addBox(h, 0.055, 0.28, 0.42, metal, 0, 0.25, -0.02, 0, 0, 0, false);
      addPlume(h, 0.27, look.accent, 0.9);
      break;
    }
    case 'plume': {
      addMesh(h, icoGeo(0.25, 1), metal, 0, 0.1, -0.01, 0, 0, 0, false).scale.set(1, 0.73, 1.02);
      addMesh(h, cylGeo(0.34, 0.34, 0.045, 8), metal, 0, 0.055, 0.03, 0, 0, 0, false);
      addBox(h, 0.05, 0.2, 0.28, metal, 0, 0.23, -0.03, 0.12, 0, 0, false);
      addPlume(h, 0.27, look.accent, 1.15);
      break;
    }
    case 'horned': {
      addMesh(h, icoGeo(0.255, 1), metal, 0, 0.075, -0.005, 0, 0, 0, false).scale.set(1, 0.92, 1);
      addBox(h, 0.33, 0.18, 0.1, metal, 0, 0.0, 0.2, 0, 0, 0, false);
      addBox(h, 0.07, 0.14, 0.05, metal, 0, -0.02, 0.255, 0, 0, 0, false);
      const hornMat = clothMat('#e6d6b8');
      addMesh(h, coneGeo(0.075, 0.42, 5), hornMat, -0.26, 0.25, 0.0, 0, 0, 0.85, false);
      addMesh(h, coneGeo(0.075, 0.42, 5), hornMat, 0.26, 0.25, 0.0, 0, 0, -0.85, false);
      break;
    }
    case 'crown': {
      addMesh(h, icoGeo(0.238, 1), hair, 0, 0.07, -0.035, 0, 0, 0, false).scale.set(1, 0.8, 1);
      const crownMat = metalMat('#f0c95c', 0.3);
      addMesh(h, cylGeo(0.255, 0.265, 0.12, 8), crownMat, 0, 0.16, -0.01, 0, 0, 0, false);
      for (let i = -2; i <= 2; i++) {
        addMesh(h, coneGeo(0.055, i === 0 ? 0.19 : 0.13, 4), crownMat, i * 0.095, 0.27, 0.19, 0, 0, 0, false);
      }
      addMesh(h, octaGeo(0.055, 0), glowMat(look.accent), 0, 0.17, 0.26, 0, 0, 0, false);
      break;
    }
    case 'wizard': {
      addMesh(h, cylGeo(0.43, 0.43, 0.05, 9), primary, 0, 0.16, -0.01, 0, 0, 0, false);
      addMesh(h, coneGeo(0.27, 0.72, 7), primary, 0, 0.52, -0.06, -0.16, 0, 0, false);
      addMesh(h, torusGeo(0.27, 0.045, 5, 12), accent, 0, 0.2, -0.02, Math.PI / 2, 0, 0, false);
      addMesh(h, octaGeo(0.07, 0), glowMat(look.glow ?? look.accent), 0, 0.21, 0.27, 0, 0, 0, false);
      addMesh(h, coneGeo(0.09, 0.26, 5), hair, 0, -0.25, 0.18, 0.25, 0, 0, false);
      break;
    }
    case 'circlet': {
      addMesh(h, icoGeo(0.238, 1), hair, 0, 0.075, -0.035, 0, 0, 0, false).scale.set(1, 0.85, 1.0);
      addBox(h, 0.34, 0.32, 0.15, hair, 0, -0.13, -0.1, 0.12, 0, 0, false);
      const cMat = metalMat('#f2cf74', 0.3);
      addMesh(h, cylGeo(0.257, 0.26, 0.05, 8), cMat, 0, 0.16, -0.01, 0, 0, 0, false);
      addMesh(h, octaGeo(0.065, 0), glowMat(look.glow ?? look.accent), 0, 0.17, 0.255, 0, 0, 0, false);
      // Long beard for Archmage of Dawn.
      if (look.hair && (look.hair === '#f1e4ce' || look.hair === '#e6d7b2')) {
        addMesh(h, coneGeo(0.18, 0.48, 6), hair, 0, -0.36, 0.16, 0.16, 0, 0, false);
      }
      break;
    }
    case 'paladin': {
      addMesh(h, icoGeo(0.255, 1), metal, 0, 0.07, 0, 0, 0, 0, false).scale.set(1, 1.0, 1);
      addBox(h, 0.32, 0.18, 0.1, metal, 0, -0.04, 0.2, 0, 0, 0, false);
      addBox(h, 0.27, 0.04, 0.03, dark, 0, 0.025, 0.255, 0, 0, 0, false);
      const gold = metalMat('#e2b959', 0.3);
      addBox(h, 0.055, 0.3, 0.34, gold, 0, 0.24, -0.01, 0.05, 0, 0, false);
      addMesh(h, coneGeo(0.1, 0.36, 4), accent, -0.26, 0.26, -0.02, 0.3, 0, 0.9, false);
      addMesh(h, coneGeo(0.1, 0.36, 4), accent, 0.26, 0.26, -0.02, 0.3, 0, -0.9, false);
      if (look.halo) addHalo(h, look.glow ?? '#ffe28a', 0.62);
      break;
    }
    case 'valkyrie': {
      addMesh(h, icoGeo(0.24, 1), hair, 0, 0.075, -0.035, 0, 0, 0, false).scale.set(1, 0.88, 1.0);
      addBox(h, 0.36, 0.34, 0.16, hair, 0, -0.14, -0.11, 0.1, 0, 0, false);
      const gold = metalMat(look.metal ?? '#e9dcc0', 0.3);
      addMesh(h, cylGeo(0.255, 0.26, 0.055, 8), gold, 0, 0.16, -0.01, 0, 0, 0, false);
      const wingMat = glowMat(look.glow ?? '#fff2bd', 0.45);
      for (const side of [-1, 1]) {
        addMesh(h, coneGeo(0.085, 0.42, 4), wingMat, side * 0.3, 0.32, -0.02, 0.2, 0, side * -0.95, false).scale.set(0.4, 1, 1);
        addMesh(h, coneGeo(0.07, 0.3, 4), wingMat, side * 0.26, 0.24, -0.02, 0.15, 0, side * -1.25, false).scale.set(0.4, 1, 1);
      }
      if (look.halo) addHalo(h, look.glow ?? '#ffe9a8', 0.58);
      break;
    }
    case 'lion': {
      addMesh(h, icoGeo(0.255, 1), metalMat(look.metal ?? '#e3b95b', 0.32), 0, 0.06, 0.02, 0, 0, 0, false);
      addBox(h, 0.34, 0.22, 0.12, metalMat(look.metal ?? '#e3b95b', 0.32), 0, -0.03, 0.18, 0, 0, 0, false);
      addBox(h, 0.26, 0.045, 0.03, dark, 0, 0.025, 0.25, 0, 0, 0, false);
      const mane = clothMat('#8c4b26');
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const px = Math.cos(a) * 0.29;
        const py = Math.sin(a) * 0.25;
        addMesh(h, coneGeo(0.115, 0.32, 4), mane, px, py + 0.02, -0.08 + Math.abs(Math.sin(a)) * 0.02, 0, 0, -a + Math.PI / 2, false);
      }
      addMesh(h, icoGeo(0.09, 0), clothMat('#d0a04a'), -0.21, 0.32, -0.02, 0, 0, 0, false);
      addMesh(h, icoGeo(0.09, 0), clothMat('#d0a04a'), 0.21, 0.32, -0.02, 0, 0, 0, false);
      break;
    }
    case 'dragon': {
      addMesh(h, icoGeo(0.26, 1), metal, 0, 0.065, 0, 0, 0, 0, false).scale.set(1, 0.95, 1.02);
      addBox(h, 0.33, 0.2, 0.1, metal, 0, -0.02, 0.19, 0, 0, 0, false);
      addBox(h, 0.09, 0.05, 0.03, glowMat('#ff8a36', 2.0), -0.1, 0.035, 0.25, 0, 0, 0, false);
      addBox(h, 0.09, 0.05, 0.03, glowMat('#ff8a36', 2.0), 0.1, 0.035, 0.25, 0, 0, 0, false);
      addBox(h, 0.06, 0.3, 0.3, glowMat(look.secondary, 0.8), 0, 0.27, -0.03, 0.2, 0, 0, false);
      const horn = mat('#1d1817', { roughness: 0.6 });
      addMesh(h, coneGeo(0.09, 0.5, 5), horn, -0.27, 0.27, -0.03, -0.1, 0, 0.95, false);
      addMesh(h, coneGeo(0.09, 0.5, 5), horn, 0.27, 0.27, -0.03, -0.1, 0, -0.95, false);
      addMesh(h, coneGeo(0.06, 0.26, 4), horn, -0.36, 0.18, 0.02, 0, 0, 1.2, false);
      addMesh(h, coneGeo(0.06, 0.26, 4), horn, 0.36, 0.18, 0.02, 0, 0, -1.2, false);
      break;
    }
    case 'skull': {
      addMesh(h, icoGeo(0.245, 1), clothMat(look.skin ?? '#ded6c2'), 0, 0.04, 0.02, 0, 0, 0, false).scale.set(1, 1, 0.94);
      addBox(h, 0.3, 0.16, 0.25, clothMat(look.skin ?? '#ded6c2'), 0, -0.16, 0.07, 0, 0, 0, false);
      addMesh(h, icoGeo(0.068, 0), mat('#0a0b12'), -0.09, 0.045, 0.215, 0, 0, 0, false);
      addMesh(h, icoGeo(0.068, 0), mat('#0a0b12'), 0.09, 0.045, 0.215, 0, 0, 0, false);
      addMesh(h, icoGeo(0.035, 0), glowMat(glowColorOf(look)), -0.09, 0.05, 0.27, 0, 0, 0, false);
      addMesh(h, icoGeo(0.035, 0), glowMat(glowColorOf(look)), 0.09, 0.05, 0.27, 0, 0, 0, false);
      addBox(h, 0.055, 0.08, 0.04, mat('#0a0b12'), 0, -0.04, 0.25, 0.2, 0, 0, false);
      for (let i = -2; i <= 2; i++) addBox(h, 0.035, 0.1, 0.035, clothMat(look.skin ?? '#ded6c2'), i * 0.062, -0.23, 0.19, 0, 0, 0, false);
      break;
    }
    case 'ogre': {
      addMesh(h, icoGeo(0.275, 1), skin, 0, 0.02, 0.03, 0, 0, 0, false).scale.set(1.05, 0.95, 1.0);
      addBox(h, 0.42, 0.16, 0.26, clothMat(look.skin ?? '#7c8a56'), 0, -0.17, 0.11, 0, 0, 0, false);
      addMesh(h, coneGeo(0.05, 0.22, 4), clothMat('#efe6cf'), -0.17, -0.12, 0.25, 0.35, 0, 0, false);
      addMesh(h, coneGeo(0.05, 0.22, 4), clothMat('#efe6cf'), 0.17, -0.12, 0.25, 0.35, 0, 0, false);
      addMesh(h, icoGeo(0.055, 0), mat('#121419'), -0.1, 0.07, 0.25, 0, 0, 0, false);
      addMesh(h, icoGeo(0.055, 0), mat('#121419'), 0.1, 0.07, 0.25, 0, 0, 0, false);
      addMesh(h, icoGeo(0.07, 0), glowMat(glowColorOf(look)), -0.1, 0.075, 0.29, 0, 0, 0, false);
      addMesh(h, icoGeo(0.07, 0), glowMat(glowColorOf(look)), 0.1, 0.075, 0.29, 0, 0, 0, false);
      addBox(h, 0.28, 0.08, 0.1, clothMat(look.hair ?? '#3f3329'), 0, 0.2, 0.02, -0.1, 0, 0, false);
      break;
    }
  }
}

function glowColorOf(look: TroopLook): string {
  return look.glow ?? look.accent ?? '#ffd36b';
}

// ─────────────────────────────────────────────────────────────────────────────
// Weapons
// ─────────────────────────────────────────────────────────────────────────────

function buildMeleeWeapon(kind: TroopLook['weapon'], look: TroopLook): THREE.Group {
  const g = new THREE.Group();
  const metal = metalMat(look.metal ?? '#c7cfda', 0.32);
  const accent = metalMat(look.accent, 0.34);
  const wood = clothMat(look.secondary);
  const leather = clothMat('#3a2a22');
  const glowColor = look.glow ?? look.accent;
  const bladeMat = look.glow ? glowMat(glowColor, 1.6) : metal;

  const grip = (len = 0.25, y = 0.02) => addMesh(g, cylGeo(0.036, 0.042, len, 6), leather, 0, y, 0, 0, 0, 0, false);
  const pommel = (y = 0.16) => addMesh(g, icoGeo(0.055, 0), accent, 0, y, 0, 0, 0, 0, false);

  switch (kind) {
    case 'sword':
    case 'sun_sword': {
      const sun = kind === 'sun_sword';
      grip(sun ? 0.3 : 0.25);
      pommel(sun ? 0.2 : 0.17);
      addBox(g, sun ? 0.38 : 0.28, 0.065, 0.085, accent, 0, -0.12, 0, 0, 0, 0, false);
      if (sun) {
        addMesh(g, torusGeo(0.11, 0.032, 5, 12), glowMat(glowColor, 1.7), 0, -0.12, 0.08, 0, 0, 0, false);
        addBox(g, 0.12, 0.98, 0.055, glowMat('#ffe792', 2.0), 0, -0.62, 0, 0, 0, 0, false);
        addBox(g, 0.035, 0.92, 0.065, metalMat('#fff6cf', 0.3), 0, -0.62, 0, 0, 0, 0, false);
      } else {
        addBox(g, 0.092, 0.84, 0.04, bladeMat, 0, -0.58, 0, 0, 0, 0, false);
        addMesh(g, coneGeo(0.055, 0.2, 4), bladeMat, 0, -1.09, 0, Math.PI, 0, 0, false);
      }
      break;
    }
    case 'greatsword':
    case 'dragon_sword': {
      const dragon = kind === 'dragon_sword';
      grip(0.36, 0.02);
      pommel(0.24);
      addBox(g, dragon ? 0.44 : 0.36, 0.075, 0.1, dragon ? glowMat(look.accent, 1.0) : accent, 0, -0.18, 0, 0, 0, 0, false);
      if (dragon) {
        addBox(g, 0.15, 1.22, 0.065, metalMat(look.metal ?? '#544b49', 0.38), 0, -0.85, 0, 0, 0, 0, false);
        addBox(g, 0.055, 1.25, 0.075, glowMat(look.glow ?? '#ff8b36', 1.8), 0.09, -0.85, 0, 0, 0, 0.035, false);
        addMesh(g, coneGeo(0.075, 0.28, 4), glowMat(look.glow ?? '#ff8b36', 1.8), 0.02, -1.57, 0, Math.PI, 0, -0.05, false);
      } else {
        addBox(g, 0.14, 1.22, 0.055, bladeMat, 0, -0.85, 0, 0, 0, 0, false);
        addMesh(g, coneGeo(0.085, 0.3, 4), bladeMat, 0, -1.6, 0, Math.PI, 0, 0, false);
        addBox(g, 0.035, 1.16, 0.065, metalMat(look.metal ?? '#dbe3ec', 0.28), 0, -0.85, 0, 0, 0, 0, false);
      }
      break;
    }
    case 'axe':
    case 'dual_axe': {
      const dual = kind === 'dual_axe';
      grip(dual ? 0.82 : 0.94, dual ? -0.22 : -0.26);
      addMesh(g, icoGeo(0.065, 0), accent, 0, dual ? 0.2 : 0.22, 0, 0, 0, 0, false);
      const bladeMatA = look.glow ? glowMat(look.glow, 1.3) : metal;
      const y = dual ? -0.65 : -0.78;
      addBox(g, 0.075, 0.36, 0.2, accent, 0, y, 0, 0, 0, 0, false);
      addBox(g, 0.06, 0.42, 0.25, bladeMatA, 0, y, 0.2, 0, 0, 0, false).scale.set(1, 1, 0.82);
      addBox(g, 0.06, 0.42, 0.25, bladeMatA, 0, y, -0.2, 0, 0, 0, false).scale.set(1, 1, 0.82);
      addMesh(g, coneGeo(0.15, 0.34, 4), bladeMatA, 0, y, 0.4, Math.PI / 2, 0, 0, false).scale.set(0.3, 0.9, 1);
      addMesh(g, coneGeo(0.15, 0.34, 4), bladeMatA, 0, y, -0.4, -Math.PI / 2, 0, 0, false).scale.set(0.3, 0.9, 1);
      break;
    }
    case 'mace': {
      grip(0.72, -0.3);
      addMesh(g, icoGeo(0.2, 0), metal, 0, -0.76, 0, 0, 0, 0, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addMesh(g, coneGeo(0.06, 0.2, 4), metal, Math.cos(a) * 0.2, -0.76, Math.sin(a) * 0.2, Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57, false);
      }
      addMesh(g, torusGeo(0.085, 0.03, 5, 10), accent, 0, -0.55, 0, Math.PI / 2, 0, 0, false);
      break;
    }
    case 'hammer': {
      grip(0.94, -0.34);
      addBox(g, 0.28, 0.32, 0.54, metal, 0, -0.88, 0, 0, 0, 0, false);
      addBox(g, 0.32, 0.09, 0.58, accent, 0, -0.88, 0, 0, 0, 0, false);
      addMesh(g, icoGeo(0.082, 0), glowMat(glowColor, 1.5), 0, -0.67, 0, 0, 0, 0, false);
      break;
    }
    case 'maul': {
      grip(1.12, -0.4);
      const head = look.archetype === 'golem' ? metalMat(look.metal ?? '#a6a09a', 0.45) : metal;
      addBox(g, 0.38, 0.46, 0.68, head, 0, -1.04, 0, 0, 0, 0, false);
      addBox(g, 0.42, 0.11, 0.72, accent, 0, -1.04, 0, 0, 0, 0, false);
      addBox(g, 0.42, 0.1, 0.72, accent, 0, -0.82, 0, 0, 0, 0, false);
      if (look.glow) addMesh(g, icoGeo(0.1, 0), glowMat(look.glow, 1.7), 0, -1.04, 0.36, 0, 0, 0, false);
      break;
    }
    case 'halberd': {
      grip(1.62, -0.48);
      addMesh(g, coneGeo(0.1, 0.36, 4), bladeMat, 0, -1.48, 0, Math.PI, 0, 0, false);
      addBox(g, 0.06, 0.42, 0.34, bladeMat, 0, -1.28, 0.21, 0, 0, 0, false);
      addMesh(g, coneGeo(0.12, 0.28, 4), bladeMat, 0, -1.28, 0.42, Math.PI / 2, 0, 0, false).scale.set(0.3, 1, 1);
      addBox(g, 0.06, 0.22, 0.22, bladeMat, 0, -1.2, -0.15, 0, 0, 0, false);
      addMesh(g, icoGeo(0.075, 0), accent, 0, -0.07, 0, 0, 0, 0, false);
      break;
    }
    case 'twin_sabers': {
      grip(0.23, 0.02);
      addBox(g, 0.22, 0.055, 0.075, accent, 0, -0.1, 0, 0, 0, 0, false);
      addBox(g, 0.075, 0.62, 0.035, bladeMat, -0.035, -0.43, 0, 0, 0, 0.09, false);
      addBox(g, 0.07, 0.42, 0.03, bladeMat, -0.11, -0.88, 0, 0, 0, 0.28, false);
      addMesh(g, coneGeo(0.06, 0.2, 4), bladeMat, -0.17, -1.09, 0, Math.PI, 0, 0.4, false);
      break;
    }
    case 'chakram': {
      addMesh(g, torusGeo(0.24, 0.048, 5, 14), accent, 0, -0.25, 0, 0, 0, 0, true);
      const ringMat = look.glow ? glowMat(look.glow, 1.5) : metal;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addMesh(g, coneGeo(0.09, 0.28, 4), ringMat, Math.cos(a) * 0.36, -0.25 + Math.sin(a) * 0.36, 0, 0, 0, a - Math.PI / 2, false);
      }
      addMesh(g, octaGeo(0.075, 0), glowMat(glowColor, 1.6), 0, -0.25, 0, 0, 0, 0, false);
      break;
    }
    default:
      break;
  }
  return g;
}

function buildStaff(kind: 'staff' | 'ice_staff' | 'storm_staff', look: TroopLook): { group: THREE.Group; core: THREE.Object3D } {
  const g = new THREE.Group();
  const wood = clothMat(look.secondary);
  const metal = metalMat(look.metal ?? look.accent, 0.36);
  const glowColor = look.glow ?? look.accent;
  addMesh(g, cylGeo(0.038, 0.05, 2.1, 6), wood, 0, 1.05, 0, 0, 0, 0, true);
  addMesh(g, cylGeo(0.06, 0.06, 0.12, 6), metal, 0, 0.1, 0, 0, 0, 0, false);
  addMesh(g, torusGeo(0.11, 0.028, 5, 10), metal, 0, 2.08, 0, Math.PI / 2, 0, 0, false);
  let core: THREE.Object3D;
  if (kind === 'ice_staff') {
    core = addMesh(g, octaGeo(0.19, 0), glowMat(glowColor, 1.8), 0, 2.32, 0, 0, 0.4, 0, false);
    core.scale.set(0.8, 1.35, 0.8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addMesh(g, coneGeo(0.06, 0.28, 4), glowMat(glowColor, 1.1), Math.cos(a) * 0.16, 2.2, Math.sin(a) * 0.16, Math.sin(a) * 0.4, 0, Math.PI + Math.cos(a) * 0.4, false);
    }
  } else if (kind === 'storm_staff') {
    core = addMesh(g, icoGeo(0.17, 1), glowMat(glowColor, 2.0), 0, 2.3, 0, 0, 0, 0, false);
    const prong = glowMat('#ffe07a', 0.8);
    addBox(g, 0.055, 0.42, 0.055, prong, -0.14, 2.3, 0, 0, 0, 0.55, false);
    addBox(g, 0.055, 0.42, 0.055, prong, 0.14, 2.3, 0, 0, 0, -0.55, false);
    addBox(g, 0.22, 0.045, 0.055, prong, 0, 2.46, 0, 0, 0, 0.22, false);
  } else {
    core = addMesh(g, icoGeo(0.18, 1), glowMat(glowColor, 1.8), 0, 2.3, 0, 0, 0, 0, false);
    addMesh(g, torusGeo(0.27, 0.035, 5, 12), metal, 0, 2.3, 0, 0, 0, 0.55, false);
  }
  return { group: g, core };
}

function buildBow(look: TroopLook): THREE.Group {
  const g = new THREE.Group();
  const wood = clothMat(look.secondary);
  const metal = metalMat(look.accent, 0.4);
  const stringMat = clothMat('#e8e1d2');
  addBox(g, 0.075, 0.3, 0.085, clothMat('#3b2a22'), 0, 0, 0.12, 0, 0, 0, false);
  addMesh(g, icoGeo(0.055, 0), metal, 0, 0.16, 0.15, 0, 0, 0, false);
  beamBetween(g, [0, 0.12, 0.12], [0, 0.34, 0.2], 0.03, wood, 5, false);
  beamBetween(g, [0, 0.34, 0.2], [0, 0.64, 0.02], 0.026, wood, 5, false);
  beamBetween(g, [0, -0.12, 0.12], [0, -0.34, 0.2], 0.03, wood, 5, false);
  beamBetween(g, [0, -0.34, 0.2], [0, -0.64, 0.02], 0.026, wood, 5, false);
  beamBetween(g, [0, 0.64, 0.02], [0, -0.64, 0.02], 0.008, stringMat, 4, false);
  addMesh(g, coneGeo(0.035, 0.16, 4), metal, 0, 0.69, 0.02, 0, 0, 0, false);
  addMesh(g, coneGeo(0.035, 0.16, 4), metal, 0, -0.69, 0.02, Math.PI, 0, 0, false);
  return g;
}

function buildCrossbow(look: TroopLook): THREE.Group {
  const g = new THREE.Group();
  const wood = clothMat(look.secondary);
  const metal = metalMat(look.metal ?? '#b5bdc7', 0.35);
  const accent = clothMat(look.accent);
  addBox(g, 0.11, 0.11, 0.8, wood, 0, 0, 0.2, 0, 0, 0, true);
  addBox(g, 0.17, 0.085, 0.34, wood, 0, -0.04, -0.22, 0.15, 0, 0, false);
  addBox(g, 0.13, 0.045, 0.22, accent, 0, 0.06, 0.12, 0, 0, 0, false);
  beamBetween(g, [0, 0.02, 0.46], [-0.58, 0.02, 0.3], 0.032, metal, 5, false);
  beamBetween(g, [0, 0.02, 0.46], [0.58, 0.02, 0.3], 0.032, metal, 5, false);
  beamBetween(g, [-0.58, 0.02, 0.3], [0.58, 0.02, 0.3], 0.01, clothMat('#e8e1d2'), 4, false);
  addBox(g, 0.05, 0.05, 0.42, metal, 0, 0.11, 0.24, 0, 0, 0, false);
  addBox(g, 0.09, 0.09, 0.18, accent, 0, 0.14, 0.24, 0, 0, 0, false);
  return g;
}

function buildShield(kind: NonNullable<TroopLook['offhand']>, look: TroopLook): THREE.Group | null {
  if (kind === 'none' || kind === 'quiver') return null;
  const g = new THREE.Group();
  const secondary = clothMat(look.secondary);
  const metal = metalMat(look.metal ?? '#b9c2cd', 0.32);
  const accent = metalMat(look.accent, 0.34);
  const primary = clothMat(look.primary);
  if (kind === 'round_shield') {
    addMesh(g, cylGeo(0.4, 0.4, 0.075, 10), secondary, 0, 0, 0, Math.PI / 2, 0, 0, true);
    addMesh(g, torusGeo(0.38, 0.042, 5, 14), metal, 0, 0, 0.045, 0, 0, 0, false);
    addMesh(g, icoGeo(0.13, 0), metal, 0, 0, 0.075, 0, 0, 0, false);
    addMesh(g, octaGeo(0.06, 0), accent, 0, 0, 0.126, 0, 0, 0, false);
    addBox(g, 0.64, 0.055, 0.035, primary, 0, 0, 0.05, 0, 0, 0, false);
  } else if (kind === 'tower_shield' || kind === 'lion_shield') {
    const gold = kind === 'lion_shield';
    addBox(g, 0.74, 1.04, 0.075, gold ? accent : metal, 0, 0, -0.015, 0, 0, 0, true);
    addBox(g, 0.64, 0.92, 0.07, gold ? primary : secondary, 0, 0.015, 0.025, 0, 0, 0, false);
    addBox(g, 0.12, 0.86, 0.045, accent, 0, 0.01, 0.07, 0, 0, 0, false);
    addBox(g, 0.5, 0.12, 0.05, accent, 0, -0.4, 0.07, 0, 0, 0, false);
    addBox(g, 0.16, 0.16, 0.09, metal, -0.26, 0.44, -0.01, 0, 0, 0, false);
    addBox(g, 0.16, 0.16, 0.09, metal, 0.26, 0.44, -0.01, 0, 0, 0, false);
    const emblem = addMesh(g, icoGeo(0.16, 1), gold ? clothMat('#c97634') : accent, 0, 0.12, 0.085, 0, 0, 0, false);
    emblem.scale.set(1, 1.1, 0.35);
    if (gold) addMesh(g, torusGeo(0.2, 0.055, 5, 12), clothMat('#7c4020'), 0, 0.12, 0.075, 0, 0, 0, false);
  } else {
    // Kite, sun, and heater shields.
    const sun = kind === 'sun_shield';
    const radius = sun ? 0.43 : 0.4;
    if (sun) {
      addMesh(g, cylGeo(radius, radius, 0.08, 12), accent, 0, 0, 0, Math.PI / 2, 0, 0, true);
      addMesh(g, torusGeo(radius - 0.025, 0.045, 5, 16), glowMat(look.glow ?? '#ffcf5e', 0.8), 0, 0, 0.05, 0, 0, 0, false);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addMesh(g, coneGeo(0.085, 0.25, 4), accent, Math.cos(a) * (radius + 0.08), Math.sin(a) * (radius + 0.08), 0, 0, 0, a - Math.PI / 2, false);
      }
      addMesh(g, icoGeo(0.17, 1), glowMat('#fff1aa', 1.9), 0, 0, 0.09, 0, 0, 0, false).scale.set(1, 1, 0.45);
    } else {
      // Heater shield silhouette built from three overlapping pieces.
      addBox(g, 0.68, 0.42, 0.075, metal, 0, 0.22, -0.018, 0, 0, 0, true);
      addBox(g, 0.62, 0.38, 0.07, primary, 0, 0.22, 0.02, 0, 0, 0, false);
      const lower = addMesh(g, coneGeo(0.38, 0.56, 4), metal, 0, -0.22, -0.018, Math.PI, Math.PI / 4, 0, true);
      lower.scale.set(0.95, 1, 0.16);
      const lowerFront = addMesh(g, coneGeo(0.34, 0.52, 4), primary, 0, -0.2, 0.025, Math.PI, Math.PI / 4, 0, false);
      lowerFront.scale.set(0.95, 1, 0.14);
      addBox(g, 0.68, 0.085, 0.06, accent, 0, 0.23, 0.045, 0, 0, 0, false);
      addBox(g, 0.09, 0.5, 0.055, accent, 0, -0.03, 0.05, 0, 0, 0, false);
      addMesh(g, octaGeo(0.1, 0), accent, 0, 0.2, 0.1, 0, 0, 0, false).scale.set(1, 1.15, 0.4);
    }
  }
  return g;
}

function buildQuiver(look: TroopLook): THREE.Group {
  const g = new THREE.Group();
  addMesh(g, cylGeo(0.11, 0.14, 0.6, 6), clothMat(look.secondary), -0.22, 1.25, -0.27, 0, 0, 0.28, false);
  const fm = clothMat(look.accent);
  for (let i = 0; i < 3; i++) {
    addBox(g, 0.05, 0.24, 0.035, fm, -0.36 + i * 0.045, 1.65, -0.25, 0, 0, 0.28, false);
    addBox(g, 0.022, 0.2, 0.022, clothMat('#5b4634'), -0.36 + i * 0.045, 1.58, -0.25, 0, 0, 0.28, false);
  }
  return g;
}

function addCape(upper: THREE.Group, color: string, scale = 1): THREE.Mesh {
  const m = mat(color, { doubleSide: true, roughness: 0.95, metalness: 0 });
  const cape = addMesh(upper, planeGeo(0.68 * scale, 1.02 * scale), m, 0, 1.08, -0.22, 0.14, 0, 0, true);
  addBox(upper, 0.56 * scale, 0.12, 0.1, metalMat('#d6b25b', 0.4), 0, 1.54, -0.2, -0.08, 0, 0, false);
  return cape;
}

function addWings(upper: THREE.Group, look: TroopLook): { left: THREE.Group; right: THREE.Group } {
  const wm = clothMat('#f6f1e3');
  const wg = glowMat(look.glow ?? '#fff2bd', 0.4);
  const left = new THREE.Group();
  const right = new THREE.Group();
  left.position.set(-0.25, 1.42, -0.22);
  right.position.set(0.25, 1.42, -0.22);
  left.rotation.z = 0.5;
  right.rotation.z = -0.5;
  upper.add(left, right);
  for (const [grp, side] of [[left, -1], [right, 1]] as [THREE.Group, number][]) {
    addMesh(grp, coneGeo(0.17, 0.95, 4), wm, side * 0.34, 0.28, -0.02, 0.05, 0, side * -0.7, false).scale.set(0.45, 1, 0.12);
    addMesh(grp, coneGeo(0.14, 0.78, 4), wg, side * 0.24, 0.08, -0.02, 0.02, 0, side * -0.95, false).scale.set(0.42, 1, 0.12);
    addMesh(grp, coneGeo(0.12, 0.6, 4), wm, side * 0.13, -0.08, -0.03, 0, 0, side * -1.15, false).scale.set(0.42, 1, 0.12);
  }
  return { left, right };
}

// ─────────────────────────────────────────────────────────────────────────────
// Humanoid builder
// ─────────────────────────────────────────────────────────────────────────────

function buildHumanoid(look: TroopLook, options: LookBuildOptions): ActorVisual {
  const wrapper = new THREE.Group();
  const root = new THREE.Group();
  wrapper.add(root);
  const baseScale = look.scale ?? 0.92;
  root.scale.setScalar(baseScale);

  const upper = new THREE.Group();
  root.add(upper);
  const build = look.build ?? 'normal';
  const bulk = build === 'bulky' ? 1.16 : build === 'slim' ? 0.88 : 1;
  const primary = clothMat(look.primary);
  const secondary = clothMat(look.secondary);
  const accentCloth = clothMat(look.accent);
  const metal = metalMat(look.metal ?? '#b8c1cc', 0.34);
  const skin = clothMat(look.skin ?? '#e2b088');
  const glowColor = glowColorOf(look);
  const accent = look.glow ? glowMat(look.glow, 1.3) : metalMat(look.accent, 0.36);

  // Legs.
  const makeLeg = (side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.19 * bulk, 0.84, 0);
    root.add(pivot);
    addBox(pivot, 0.215 * bulk, 0.44, 0.25, secondary, 0, -0.23, 0, 0, 0, 0, true);
    addBox(pivot, 0.235 * bulk, 0.34, 0.27, primary, 0, -0.55, 0.005, 0, 0, 0, true);
    addBox(pivot, 0.26 * bulk, 0.17, 0.36, clothMat('#3a2a22'), 0, -0.76, 0.055, 0, 0, 0, true);
    addBox(pivot, 0.275 * bulk, 0.075, 0.25, metal, 0, -0.35, 0.02, 0, 0, 0, false);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Torso and hip armor.
  addBox(upper, 0.52 * bulk, 0.22, 0.33, secondary, 0, 0.93, 0, 0, 0, 0, true);
  addBox(upper, 0.64 * bulk, 0.64, 0.38, primary, 0, 1.28, 0, 0, 0, 0, true);
  addBox(upper, 0.55 * bulk, 0.34, 0.08, look.archetype === 'golem' ? metal : metal, 0, 1.38, 0.19, 0.01, 0, 0, true);
  addBox(upper, 0.66 * bulk, 0.105, 0.4, clothMat('#2c221d'), 0, 0.99, 0, 0, 0, 0, false);
  addBox(upper, 0.13, 0.13, 0.075, accent, 0, 0.99, 0.215, 0, 0, 0.78, false);
  // Cloth tabard piece.
  addBox(upper, 0.24 * bulk, 0.46, 0.035, accentCloth, 0, 0.74, 0.2, 0.05, 0, 0, false);
  // Shoulder plates.
  for (const side of [-1, 1]) {
    addMesh(upper, icoGeo(0.19, 1), metal, side * 0.47 * bulk, 1.52, 0, 0, 0, 0, true).scale.set(1.16, 0.86, 1.06);
    addBox(upper, 0.22 * bulk, 0.065, 0.34, accent, side * 0.48 * bulk, 1.62, 0, 0, 0, side * -0.14, false);
  }

  // Head.
  addHeadDetails(upper, look, 1.8, 1);

  // Arms.
  const makeArm = (side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.5 * bulk, 1.48, 0);
    upper.add(pivot);
    addBox(pivot, 0.19 * bulk, 0.34, 0.22, primary, 0, -0.18, 0, 0, 0, 0, true);
    addBox(pivot, 0.175 * bulk, 0.33, 0.2, metal, 0, -0.49, 0, 0, 0, 0, true);
    addMesh(pivot, icoGeo(0.135 * Math.sqrt(bulk), 0), skin, 0, -0.69, 0, 0, 0, 0, true);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Weapons and offhand gear.
  let weaponR: THREE.Group | undefined;
  let weaponL: THREE.Group | undefined;
  let caster: THREE.Group | undefined;
  let casterCore: THREE.Object3D | undefined;
  let cape: THREE.Mesh | undefined;
  let wingsL: THREE.Group | undefined;
  let wingsR: THREE.Group | undefined;
  let wingsBaseL = 0;
  let wingsBaseR = 0;
  let floatingBits: THREE.Object3D[] = [];

  const wpn = look.weapon;
  let attackStyle: AttackStyle = options.attackStyle ?? 'melee';
  let leftBase = -0.28;
  let rightBase = -0.52;

  const attachMelee = (arm: THREE.Group, kind: TroopLook['weapon']): THREE.Group => {
    const w = buildMeleeWeapon(kind, look);
    w.position.set(0, -0.68, 0.07);
    arm.add(w);
    return w;
  };

  if (wpn === 'bow') {
    attackStyle = options.attackStyle ?? 'bow';
    const bow = buildBow(look);
    bow.position.set(-0.36, 1.34, 0.36);
    bow.rotation.y = 0.16;
    upper.add(bow);
    leftBase = -0.92;
    rightBase = -0.72;
  } else if (wpn === 'crossbow') {
    attackStyle = options.attackStyle ?? 'crossbow';
    const cb = buildCrossbow(look);
    cb.position.set(-0.22, 1.32, 0.34);
    upper.add(cb);
    leftBase = -0.9;
    rightBase = -0.82;
  } else if (wpn === 'staff' || wpn === 'ice_staff' || wpn === 'storm_staff') {
    attackStyle = options.attackStyle ?? 'cast';
    const staff = buildStaff(wpn, look);
    staff.group.position.set(0.56, 0.03, 0.2);
    staff.group.rotation.z = -0.06;
    upper.add(staff.group);
    caster = staff.group;
    casterCore = staff.core;
    rightBase = -0.58;
    leftBase = -0.24;
  } else if (wpn === 'orb') {
    attackStyle = options.attackStyle ?? 'cast';
    const orb = new THREE.Group();
    orb.position.set(0.16, 1.62, 0.48);
    upper.add(orb);
    addMesh(orb, icoGeo(0.2, 1), glowMat(look.glow ?? '#ffe28a', 2.0), 0, 0, 0, 0, 0, 0, false);
    addMesh(orb, torusGeo(0.34, 0.028, 5, 16), metalMat(look.metal ?? '#e4b35a', 0.3), 0, 0, 0, 0.5, 0.2, 0, false);
    addMesh(orb, torusGeo(0.42, 0.022, 5, 16), metalMat(look.metal ?? '#e4b35a', 0.3), 0, 0, 0, 1.2, 0.5, 0.4, false);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addMesh(orb, octaGeo(0.055, 0), glowMat(look.glow ?? '#ffe28a', 1.5), Math.cos(a) * 0.38, Math.sin(a) * 0.1, Math.sin(a) * 0.28, 0, 0, 0, false);
    }
    caster = orb;
    casterCore = orb.children[0];
    rightBase = -0.9;
    leftBase = -0.82;
  } else if (wpn === 'chakram') {
    attackStyle = options.attackStyle ?? 'chakram';
    weaponR = attachMelee(rightArm, 'chakram');
    weaponL = attachMelee(leftArm, 'chakram');
    rightBase = -0.6;
    leftBase = -0.6;
  } else if (wpn === 'dual_axe' || wpn === 'twin_sabers') {
    weaponR = attachMelee(rightArm, wpn);
    weaponL = attachMelee(leftArm, wpn);
    rightBase = -0.58;
    leftBase = -0.58;
  } else if (wpn !== 'none') {
    weaponR = attachMelee(rightArm, wpn);
    if (wpn === 'greatsword' || wpn === 'dragon_sword' || wpn === 'maul' || wpn === 'halberd') {
      rightBase = wpn === 'halberd' ? -0.95 : -0.66;
      leftBase = -0.34;
    } else if (wpn === 'hammer') {
      rightBase = -0.6;
      leftBase = -0.34;
    }
  }

  // Offhand shield or quiver.
  let offhandGroup: THREE.Group | undefined;
  if (look.offhand && look.offhand !== 'none' && look.offhand !== 'quiver' && wpn !== 'chakram' && wpn !== 'dual_axe' && wpn !== 'twin_sabers') {
    const shield = buildShield(look.offhand, look);
    if (shield) {
      shield.position.set(-0.04, -0.62, 0.16);
      leftArm.add(shield);
      offhandGroup = shield;
      leftBase = -0.36;
    }
  }
  if (look.offhand === 'quiver') {
    const quiver = buildQuiver(look);
    upper.add(quiver);
    offhandGroup = quiver;
  }

  if (look.cape && !options.noCape) {
    cape = addCape(upper, look.capeColor ?? look.secondary, bulk);
  }

  if (look.wings) {
    const wings = addWings(upper, look);
    wingsL = wings.left;
    wingsR = wings.right;
    wingsBaseL = wings.left.rotation.z;
    wingsBaseR = wings.right.rotation.z;
  }

  if (look.banner) {
    const pole = new THREE.Group();
    pole.position.set(0.32, 1.2, -0.3);
    pole.rotation.z = -0.12;
    upper.add(pole);
    addMesh(pole, cylGeo(0.028, 0.03, 1.65, 5), metalMat('#6d4c33', 0.6), 0, 0.7, 0, 0, 0, 0, false);
    addBox(pole, 0.46, 0.34, 0.035, clothMat(look.capeColor ?? look.secondary), 0.25, 1.28, 0, 0, 0, 0.04, true);
    addMesh(pole, coneGeo(0.06, 0.18, 4), metalMat('#e6c069', 0.3), 0, 1.56, 0, 0, 0, 0, false);
  }

  if (look.halo && look.head !== 'paladin' && look.head !== 'valkyrie') {
    addHalo(upper, look.glow ?? '#ffe28a', 2.25);
  }

  // A soft point of glow at the chest for magic users.
  if (look.glow) {
    const core = addMesh(upper, octaGeo(0.065, 0), glowMat(look.glow, 1.6), 0, 1.42, 0.23, 0, 0, 0, false);
    floatingBits.push(core);
    const sprite = makeGlowSprite(look.glow, 0.85, 0.42);
    sprite.position.set(0, 1.42, 0.25);
    upper.add(sprite);
  }

  // Character height in local units before scale; good enough for targeting.
  const height = (look.head === 'wizard' ? 2.55 : look.head === 'horned' || look.head === 'dragon' ? 2.25 : 2.12) * baseScale;

  const rig: ActorRig = {
    wrapper, root, upper, leftArm, rightArm, leftLeg, rightLeg,
    leftBase, rightBase, attackStyle, height, baseScale, glowColor,
    cape, wingsL, wingsR, wingsBaseL, wingsBaseR, caster, casterCore, offhand: offhandGroup,
    weaponR, weaponL, floatingBits, phase: Math.random() * Math.PI * 2,
  };
  return { wrapper, rig };
}

// ─────────────────────────────────────────────────────────────────────────────
// Golem builder
// ─────────────────────────────────────────────────────────────────────────────

function buildGolem(look: TroopLook, options: LookBuildOptions): ActorVisual {
  const wrapper = new THREE.Group();
  const root = new THREE.Group();
  wrapper.add(root);
  const baseScale = look.scale ?? 1.12;
  root.scale.setScalar(baseScale);
  const upper = new THREE.Group();
  root.add(upper);
  const stone = clothMat(look.primary);
  const stoneLight = clothMat(look.secondary);
  const darkStone = clothMat('#3d3c46');
  const glowColor = glowColorOf(look);
  const glow = glowMat(glowColor, 1.8);
  const metal = metalMat(look.metal ?? '#8b8172', 0.45);
  const floatingBits: THREE.Object3D[] = [];

  // Legs: heavy stone columns with block feet.
  const makeLeg = (side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 1.02, 0);
    root.add(pivot);
    addBox(pivot, 0.34, 0.46, 0.4, stone, 0, -0.24, 0, 0, 0, 0, true);
    addBox(pivot, 0.42, 0.42, 0.48, stoneLight, 0, -0.66, 0.02, 0, 0, 0, true);
    addBox(pivot, 0.5, 0.22, 0.64, darkStone, 0, -0.95, 0.1, 0, 0, 0, true);
    addBox(pivot, 0.36, 0.1, 0.12, glow, 0, -0.62, 0.24, 0, 0, 0, false);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Hips and torso.
  addBox(upper, 0.95, 0.32, 0.56, darkStone, 0, 1.04, 0, 0, 0, 0, true);
  const torso = addMesh(upper, icoGeo(0.62, 1), stone, 0, 1.62, 0, 0, 0, 0, true);
  torso.scale.set(1.05, 0.98, 0.76);
  addBox(upper, 0.54, 0.5, 0.16, stoneLight, 0, 1.68, 0.42, -0.06, 0, 0, true);
  addMesh(upper, octaGeo(0.17, 0), glow, 0, 1.68, 0.56, 0, 0, 0, false).scale.set(0.85, 1.15, 0.55);
  addBox(upper, 0.075, 0.36, 0.05, glow, -0.23, 1.67, 0.54, 0, 0, 0.3, false);
  addBox(upper, 0.075, 0.36, 0.05, glow, 0.23, 1.67, 0.54, 0, 0, -0.3, false);
  addBox(upper, 0.64, 0.14, 0.5, metal, 0, 1.24, 0, 0, 0, 0, false);

  // Head, nested low between the shoulders.
  const head = new THREE.Group();
  head.position.set(0, 2.2, 0.14);
  upper.add(head);
  addBox(head, 0.42, 0.34, 0.4, stoneLight, 0, 0, 0, 0.06, 0, 0, true);
  addBox(head, 0.3, 0.065, 0.04, glow, 0, 0.035, 0.215, 0.06, 0, 0, false);
  addBox(head, 0.46, 0.08, 0.44, darkStone, 0, 0.17, 0, 0.05, 0, 0, false);
  if (look.glow) {
    addMesh(head, coneGeo(0.055, 0.24, 4), glow, -0.2, -0.11, 0.22, 0.7, 0, 0.5, false);
    addMesh(head, coneGeo(0.055, 0.24, 4), glow, 0.2, -0.11, 0.22, 0.7, 0, -0.5, false);
  }

  // Massive shoulders and arms.
  const makeArm = (side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.84, 1.96, 0);
    upper.add(pivot);
    addMesh(pivot, icoGeo(0.36, 1), stoneLight, side * 0.04, 0.02, 0, 0, 0, 0, true).scale.set(1.05, 0.95, 0.95);
    addMesh(pivot, icoGeo(0.28, 1), stone, 0, -0.4, 0, 0, 0, 0, true).scale.set(1, 1.15, 1);
    addBox(pivot, 0.4, 0.58, 0.42, stoneLight, 0, -0.88, 0.02, 0, 0, 0, true);
    addMesh(pivot, icoGeo(0.31, 0), darkStone, 0, -1.24, 0.04, 0, 0, 0, true).scale.set(1, 0.92, 1);
    addBox(pivot, 0.3, 0.075, 0.22, metal, 0, -0.74, 0.06, 0, 0, 0, false);
    addBox(pivot, 0.22, 0.06, 0.05, glow, 0, -1.08, 0.3, 0, 0, 0, false);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  let weaponR: THREE.Group | undefined;
  if (look.weapon === 'maul' || look.weapon === 'hammer') {
    weaponR = buildMeleeWeapon(look.weapon, look);
    weaponR.position.set(0, -1.18, 0.1);
    rightArm.add(weaponR);
  } else if (look.weapon !== 'none') {
    weaponR = buildMeleeWeapon(look.weapon, look);
    weaponR.position.set(0, -1.18, 0.1);
    rightArm.add(weaponR);
  }

  let cape: THREE.Mesh | undefined;
  if (look.cape && !options.noCape) cape = addCape(upper, look.capeColor ?? look.secondary, 1.35);

  // Floating rune stones.
  const runeCount = look.glow ? 4 : 2;
  for (let i = 0; i < runeCount; i++) {
    const a = (i / runeCount) * Math.PI * 2;
    const bit = addMesh(upper, octaGeo(0.085, 0), glow, Math.cos(a) * 0.96, 1.65 + Math.sin(a * 2) * 0.28, Math.sin(a) * 0.42 - 0.18, 0, 0, 0, false);
    floatingBits.push(bit);
  }
  const glowSprite = makeGlowSprite(glowColor, 2.2, 0.34);
  glowSprite.position.set(0, 1.68, 0.42);
  upper.add(glowSprite);

  const rig: ActorRig = {
    wrapper, root, upper, leftArm, rightArm, leftLeg, rightLeg,
    leftBase: -0.3, rightBase: look.weapon === 'none' ? -0.3 : -0.55, attackStyle: 'melee',
    height: 2.78 * baseScale, baseScale, glowColor,
    cape, casterCore: torso, floatingBits, weaponR, phase: Math.random() * Math.PI * 2,
  };
  return { wrapper, rig };
}

export function buildActorFromLook(look: TroopLook, options: LookBuildOptions = {}): ActorVisual {
  if (look.archetype === 'golem') return buildGolem(look, options);
  return buildHumanoid(look, options);
}

// ─────────────────────────────────────────────────────────────────────────────
// Procedural animation
// ─────────────────────────────────────────────────────────────────────────────

export interface AnimInput {
  time: number;
  moving: boolean;
  walkPhase: number;
  attack: number; // 0..1 while attacking, 0 otherwise
  hit: number; // 0..1 brief flinch
  dead?: number; // 0..1 death progress
}

export function animateActor(rig: ActorRig, input: AnimInput): void {
  const { time, moving, walkPhase, attack, hit, dead = 0 } = input;
  const step = moving ? Math.sin(walkPhase) : 0;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 0.055 : Math.sin(time * 1.9 + rig.phase) * 0.022;
  const swing = attack > 0 ? Math.sin(Math.min(1, attack * 1.08) * Math.PI) : 0;

  rig.root.position.set(0, bob, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.upper.position.set(0, 0, 0);
  rig.upper.rotation.set(0, 0, 0);

  rig.leftLeg.rotation.set(step * 0.68, 0, 0);
  rig.rightLeg.rotation.set(-step * 0.68, 0, 0);

  let la = rig.leftBase + (moving ? -step * 0.28 : Math.sin(time * 1.4 + rig.phase) * 0.025);
  let ra = rig.rightBase + (moving ? step * 0.28 : Math.sin(time * 1.4 + rig.phase + 0.7) * 0.025);

  if (attack > 0) {
    switch (rig.attackStyle) {
      case 'melee':
        ra = rig.rightBase - swing * 1.28;
        la = rig.leftBase + swing * 0.28;
        rig.upper.rotation.y = -swing * 0.42;
        rig.upper.rotation.z = swing * 0.06;
        rig.root.position.z = swing * 0.2;
        break;
      case 'bow':
        ra = rig.rightBase + swing * 0.55;
        la = rig.leftBase - swing * 0.08;
        rig.upper.rotation.y = swing * 0.12;
        break;
      case 'crossbow':
        ra = rig.rightBase + swing * 0.22;
        la = rig.leftBase - swing * 0.1;
        rig.upper.rotation.x = swing * 0.05;
        break;
      case 'chakram':
        ra = rig.rightBase - swing * 1.2;
        la = rig.leftBase - swing * 1.05;
        rig.upper.rotation.y = swing * 0.55;
        rig.root.position.z = swing * 0.12;
        break;
      case 'cast':
        ra = rig.rightBase - swing * 0.75;
        la = rig.leftBase - swing * 0.55;
        rig.upper.rotation.y = swing * 0.14;
        rig.root.position.y = bob + swing * 0.06;
        break;
    }
  }

  if (hit > 0) {
    const flinch = Math.sin(hit * Math.PI);
    rig.upper.rotation.x = flinch * 0.16;
    rig.root.position.z = (attack > 0 ? rig.root.position.z : 0) - flinch * 0.1;
  }

  rig.leftArm.rotation.x = la;
  rig.rightArm.rotation.x = ra;
  rig.leftArm.rotation.z = 0.07 + (attack > 0 && rig.attackStyle !== 'cast' ? -Math.abs(rig.leftArm.rotation.x) * 0.05 : 0);
  rig.rightArm.rotation.z = -0.07;

  if (rig.cape) {
    rig.cape.rotation.x = 0.14 + (moving ? 0.26 + Math.sin(walkPhase * 2) * 0.08 : 0.035 + Math.sin(time * 1.5 + rig.phase) * 0.025) + swing * 0.1;
    rig.cape.rotation.z = step * 0.055;
  }
  if (rig.wingsL && rig.wingsR) {
    const flap = Math.sin(time * 3.2 + rig.phase) * 0.08 + swing * 0.22;
    rig.wingsL.rotation.z = (rig.wingsBaseL ?? 0.5) + flap;
    rig.wingsR.rotation.z = (rig.wingsBaseR ?? -0.5) - flap;
  }
  if (rig.floatingBits) {
    for (let i = 0; i < rig.floatingBits.length; i++) {
      const b = rig.floatingBits[i];
      if (b.userData.isHalo) continue;
      b.rotation.y = time * 1.4 + i * 1.3;
      b.position.y += Math.sin(time * 2.4 + i + rig.phase) * 0.0008;
    }
  }
  if (rig.caster) {
    const pulse = 1 + swing * 0.22 + Math.sin(time * 3.1 + rig.phase) * 0.025;
    rig.caster.scale.setScalar(pulse);
  }
  if (rig.weaponR && rig.weaponR.children.length > 0) {
    // Spinning chakrams read clearly even while idle.
    const wr = rig.weaponR.children[0] as THREE.Mesh | undefined;
    if (wr?.geometry && wr.geometry.type === 'TorusGeometry') {
      rig.weaponR.rotation.z = time * 3.6;
    }
  }
  const wl = rig.weaponL?.children[0] as THREE.Mesh | undefined;
  if (rig.weaponL && wl?.geometry && wl.geometry.type === 'TorusGeometry') {
    rig.weaponL.rotation.z = -time * 3.6;
  }

  if (dead > 0) {
    // Toppling backward with a slow sink.
    rig.root.rotation.x = -dead * 1.35;
    rig.root.position.y = -dead * dead * 0.25;
    rig.root.position.z = -dead * 0.3;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pack visual (physical card pack)
// ─────────────────────────────────────────────────────────────────────────────

export interface PackVisual {
  group: THREE.Group;
  face: THREE.Mesh;
  gem: THREE.Mesh;
  beam: THREE.Mesh;
  ring: THREE.Mesh;
  glow: THREE.Sprite;
  hitbox: THREE.Mesh;
}

export function buildPackVisual(color: string, accent: string, iconColor: string): PackVisual {
  const group = new THREE.Group();
  const bodyMat = clothMat('#efe2c4');
  const trimMat = metalMat(accent, 0.32);
  const colorMat = clothMat(color);
  const glow = glowMat(iconColor, 1.8);

  const tilt = new THREE.Group();
  tilt.position.y = 1.3;
  tilt.rotation.set(-0.16, 0.0, 0.12);
  group.add(tilt);

  // Booster pack body: back sheet, art panel, edge banding.
  addBox(tilt, 1.05, 1.42, 0.22, bodyMat, 0, 0, 0, 0, 0, 0, true);
  addBox(tilt, 1.11, 0.16, 0.26, trimMat, 0, 0.62, 0, 0, 0, 0, false);
  addBox(tilt, 1.11, 0.16, 0.26, trimMat, 0, -0.62, 0, 0, 0, 0, false);
  addBox(tilt, 0.89, 0.92, 0.03, colorMat, 0, 0.02, 0.125, 0, 0, 0, false);
  addBox(tilt, 0.72, 0.18, 0.035, trimMat, 0, -0.38, 0.14, 0, 0, 0, false);
  addBox(tilt, 0.56, 0.09, 0.04, glow, 0, 0.36, 0.145, 0, 0, 0, false);
  // Top tear notches.
  addBox(tilt, 0.22, 0.06, 0.24, trimMat, -0.3, 0.72, 0, 0, 0, 0, false);
  addBox(tilt, 0.22, 0.06, 0.24, trimMat, 0.3, 0.72, 0, 0, 0, 0, false);

  const gem = addMesh(tilt, octaGeo(0.25, 0), glow, 0, 0.02, 0.26, 0, 0, 0, false);
  gem.scale.set(0.9, 1.1, 0.42);
  addMesh(tilt, torusGeo(0.34, 0.045, 5, 16), trimMat, 0, 0.02, 0.22, 0, 0, 0, false);

  const glowSprite = makeGlowSprite(iconColor, 3.4, 0.5);
  glowSprite.position.set(0, 1.25, 0.1);
  group.add(glowSprite);

  // Light beam and landing ring.
  const beamMat = additiveMat(iconColor, 0.14);
  const beam = new THREE.Mesh(cylGeo(0.65, 1.15, 4.2, 10), beamMat);
  beam.position.y = 2.3;
  group.add(beam);

  const ringMat = additiveMat(iconColor, 0.65);
  const ring = new THREE.Mesh(torusGeo(0.95, 0.045, 5, 28), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 4.2, 2.4),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
  );
  hitbox.position.y = 1.9;
  group.add(hitbox);

  return { group, face: tilt as unknown as THREE.Mesh, gem, beam, ring, glow: glowSprite, hitbox };
}

// Used for the Victory / Prestige trophy visuals without building full models.
export function buildGemMesh(color: string, size = 0.4): THREE.Group {
  const g = new THREE.Group();
  addMesh(g, octaGeo(size, 0), glowMat(color, 1.8), 0, 0, 0, 0, 0, 0, false).scale.set(0.78, 1.25, 0.78);
  addMesh(g, octaGeo(size * 0.58, 0), glowMat('#ffffff', 1.0), 0, 0, 0, 0.4, 0.6, 0, false);
  return g;
}
