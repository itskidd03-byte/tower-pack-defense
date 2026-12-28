import * as THREE from 'three';
import type { TroopPackType } from '../types';
import {
  addBox,
  addMesh,
  additiveMat,
  beamBetween,
  boxGeo,
  clothMat,
  coneGeo,
  cylGeo,
  dodecaGeo,
  getGlowTexture,
  glowMat,
  icoGeo,
  makeGlowSprite,
  mat,
  metalMat,
  octaGeo,
  torusGeo,
} from './models';

export const TOWN_RADIUS = 4.5;
export const SPAWN_RADIUS = 15.4;
export const ISLAND_RADIUS = 20.2;

export const STRUCTURE_POSITIONS: Record<'tavern' | 'barracks' | 'temple' | 'garrison', { x: number; z: number }> = {
  tavern: { x: -8.9, z: 5.6 },
  barracks: { x: 8.9, z: 5.6 },
  temple: { x: -8.9, z: -4.9 },
  garrison: { x: 8.9, z: -4.9 },
};

export const GRAVEYARD_POS = { x: 0, z: -11.2 };

export const PORTAL_ANGLES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8);
export const PORTAL_POSITIONS: THREE.Vector3[] = PORTAL_ANGLES.map(
  (a) => new THREE.Vector3(Math.cos(a) * (SPAWN_RADIUS + 0.4), 0, Math.sin(a) * (SPAWN_RADIUS + 0.4)),
);

function makePackSpot(thetaDeg: number, radius: number): { x: number; z: number } {
  const t = (thetaDeg * Math.PI) / 180;
  return { x: Math.round(Math.sin(t) * radius * 100) / 100, z: Math.round(Math.cos(t) * radius * 100) / 100 };
}

// Front-facing arc of physical pack landing pads. It keeps packs readable on mobile.
export const PACK_LANDING_SPOTS: { x: number; z: number }[] = [
  makePackSpot(-118, 7.2), makePackSpot(-100, 7.8), makePackSpot(-82, 7.0), makePackSpot(-64, 7.5),
  makePackSpot(-46, 6.9), makePackSpot(-28, 7.6), makePackSpot(-10, 7.1), makePackSpot(10, 7.1),
  makePackSpot(28, 7.6), makePackSpot(46, 6.9), makePackSpot(64, 7.5), makePackSpot(82, 7.0),
  makePackSpot(100, 7.8), makePackSpot(118, 7.2),
];

export function makeTextSprite(
  text: string,
  color = '#f6e7c7',
  options: { width?: number; height?: number; bg?: string; sub?: string; fontSize?: number } = {},
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  if (options.bg) {
    ctx.fillStyle = options.bg;
    const grd = ctx.createLinearGradient(0, 30, 0, 160);
    grd.addColorStop(0, 'rgba(12,17,31,.86)');
    grd.addColorStop(1, 'rgba(12,17,31,.32)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.roundRect(96, 32, 576, 120, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233,189,114,.42)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.font = `700 ${options.fontSize ?? 60}px Cinzel, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(8,11,20,.9)';
  ctx.strokeText(text, 384, options.sub ? 82 : 98);
  ctx.fillStyle = color;
  ctx.fillText(text, 384, options.sub ? 82 : 98);
  if (options.sub) {
    ctx.font = '600 32px "DM Sans", sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(options.sub, 384, 132);
    ctx.fillStyle = 'rgba(243,237,226,.84)';
    ctx.fillText(options.sub, 384, 132);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(options.width ?? 3.8, options.height ?? 0.95, 1);
  sprite.renderOrder = 5;
  return sprite;
}

function random(rng: () => number): number {
  return rng();
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePineTree(rng: () => number): THREE.Group {
  const g = new THREE.Group();
  const scale = 0.8 + rng() * 0.7;
  g.scale.setScalar(scale);
  const trunk = clothMat('#5d4631');
  addMesh(g, cylGeo(0.15, 0.22, 0.95, 5), trunk, 0, 0.48, 0, 0, 0, 0, true);
  const greens = ['#2f5d4a', '#386a50', '#2b5345', '#417558'];
  for (let i = 0; i < 3; i++) {
    const r = 0.92 - i * 0.22;
    const y = 1.22 + i * 0.6;
    const m = clothMat(greens[(i + Math.floor(rng() * 2)) % greens.length]);
    addMesh(g, coneGeo(r, 1.15, 6), m, 0, y, 0, 0, rng() * 2, 0, true);
  }
  // A touch of lighter foliage on top.
  addMesh(g, coneGeo(0.34, 0.6, 5), clothMat('#5d9762'), 0, 2.95, 0, 0, rng() * 2, 0, false);
  return g;
}

function makeBroadleafTree(rng: () => number): THREE.Group {
  const g = new THREE.Group();
  const scale = 0.72 + rng() * 0.45;
  g.scale.setScalar(scale);
  addMesh(g, cylGeo(0.13, 0.2, 1.05, 5), clothMat('#5e4530'), 0, 0.52, 0, 0, 0, 0.08, true);
  const palettes = [
    ['#b06435', '#d0833c', '#8c4a2a'],
    ['#3e7a56', '#559568', '#2f6046'],
    ['#c9913f', '#e2ac4d', '#a87332'],
  ];
  const pal = palettes[Math.floor(rng() * palettes.length)];
  addMesh(g, icoGeo(0.82, 1), clothMat(pal[0]), 0, 1.65, 0, 0, 0, 0, true).scale.set(1, 0.8, 1);
  addMesh(g, icoGeo(0.56, 1), clothMat(pal[1]), 0.5, 1.85, 0.1, 0, 0.6, 0, true).scale.set(1, 0.82, 1);
  addMesh(g, icoGeo(0.5, 1), clothMat(pal[2]), -0.45, 1.75, -0.16, 0, 0.2, 0, true).scale.set(1, 0.8, 1);
  addMesh(g, icoGeo(0.45, 1), clothMat(pal[1]), 0.05, 2.2, -0.1, 0, 0.9, 0, true).scale.set(1, 0.8, 1);
  return g;
}

function makeRock(rng: () => number): THREE.Mesh {
  const r = 0.28 + rng() * 0.55;
  const m = addMesh(new THREE.Group(), dodecaGeo(r), clothMat(rng() > 0.5 ? '#7f8792' : '#6d7480'), 0, r * 0.5, 0, rng(), rng() * 3, rng(), true);
  return m;
}

// ─────────────────────────────────────────────────────────────────────────────
// Town
// ─────────────────────────────────────────────────────────────────────────────

function buildTown(animated: WorldAnimated): THREE.Group {
  const town = new THREE.Group();
  const stone = clothMat('#b8ad98');
  const stoneLight = clothMat('#d3c7ad');
  const stoneDark = clothMat('#817b78');
  const roofBlue = clothMat('#2f5e8d');
  const roofBlueDark = clothMat('#254b73');
  const gold = metalMat('#e6ba61', 0.3);
  const wood = clothMat('#6c4a31');
  const glowWarm = glowMat('#ffcb75', 1.9);

  // Raised terrace.
  const terrace = addMesh(town, cylGeo(4.3, 4.62, 0.55, 22), stone, 0, 0.22, 0, 0, 0, 0, true);
  terrace.receiveShadow = true;
  addMesh(town, cylGeo(4.04, 4.1, 0.12, 22), clothMat('#c8bda5'), 0, 0.52, 0, 0, 0, 0, false);
  // Decorative inlaid ring.
  const ringMat = metalMat('#c49a4f', 0.38);
  addMesh(town, torusGeo(3.45, 0.045, 4, 26), ringMat, 0, 0.532, 0, Math.PI / 2, 0, 0, false);

  // Front stairs.
  for (let i = 0; i < 3; i++) {
    addBox(town, 2.3 - i * 0.18, 0.16, 0.42, stoneLight, 0, 0.08 + i * 0.16, 4.56 - i * 0.35, 0, 0, 0, true);
  }

  // Crenellated low wall around the terrace, with gates at the cardinal points.
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) continue; // gate gaps
    const a = (i / 20) * Math.PI * 2 + Math.PI / 20;
    const r = 3.92;
    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;
    const seg = new THREE.Group();
    seg.position.set(px, 0.54, pz);
    seg.rotation.y = -(a + Math.PI / 2);
    addBox(seg, 1.12, 0.62, 0.36, stone, 0, 0.31, 0, 0, 0, 0, true);
    addBox(seg, 0.38, 0.24, 0.42, stoneLight, -0.32, 0.74, 0, 0, 0, 0, true);
    addBox(seg, 0.38, 0.24, 0.42, stoneLight, 0.32, 0.74, 0, 0, 0, 0, true);
    addBox(seg, 1.16, 0.08, 0.42, stoneDark, 0, 0.64, 0, 0, 0, 0, false);
    town.add(seg);
  }

  // Gate pillars.
  for (const [gx, gz] of [[-1.55, 4.08], [1.55, 4.08], [-4.08, -1.55], [-4.08, 1.55], [4.08, -1.55], [4.08, 1.55]] as [number, number][]) {
    addBox(town, 0.46, 1.15, 0.46, stoneLight, gx, 1.08, gz, 0, 0, 0, true);
    addBox(town, 0.56, 0.14, 0.56, stoneDark, gx, 1.7, gz, 0, 0, 0, false);
    addMesh(town, coneGeo(0.2, 0.32, 4), roofBlue, gx, 1.94, gz, 0, 0.78, 0, true);
    addMesh(town, octaGeo(0.07, 0), gold, gx, 2.15, gz, 0, 0, 0, false);
  }

  // Corner towers.
  const makeTower = (x: number, z: number): void => {
    const g = new THREE.Group();
    g.position.set(x, 0.54, z);
    town.add(g);
    addMesh(g, cylGeo(0.64, 0.78, 2.5, 8), stone, 0, 1.25, 0, 0, 0, 0, true).receiveShadow = true;
    addMesh(g, cylGeo(0.84, 0.84, 0.16, 8), stoneDark, 0, 2.52, 0, 0, 0, 0, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addBox(g, 0.24, 0.3, 0.2, stoneLight, Math.cos(a) * 0.64, 2.76, Math.sin(a) * 0.64, 0, -a, 0, false);
    }
    addMesh(g, coneGeo(0.95, 1.25, 8), roofBlue, 0, 3.5, 0, 0, 0.3, 0, true);
    addMesh(g, torusGeo(0.7, 0.035, 4, 12), gold, 0, 2.9, 0, Math.PI / 2, 0, 0, false);
    addMesh(g, cylGeo(0.045, 0.045, 0.5, 5), gold, 0, 4.32, 0, 0, 0, 0, false);
    addMesh(g, icoGeo(0.11, 0), glowMat('#ffd379', 1.2), 0, 4.62, 0, 0, 0, 0, false);
    // Windows facing away from the keep.
    const dx = Math.sign(x);
    const dz = Math.sign(z);
    addBox(g, 0.16, 0.36, 0.06, glowWarm, dx * 0.58, 1.65, dz * 0.05, 0, Math.atan2(dx, dz), 0, false);
    // Little banner.
    addBox(g, 0.06, 0.06, 0.7, wood, dx * 0.75, 2.2, dz * 0.2, 0, Math.atan2(dx, dz), 0, false);
    const banner = addBox(g, 0.36, 0.5, 0.035, clothMat(dx < 0 ? '#b74636' : '#3268a3'), dx * 0.98, 2.02, dz * 0.2, 0, Math.atan2(dx, dz), 0.08, false);
    animated.banners.push(banner);
  };
  for (const [x, z] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]] as [number, number][]) makeTower(x, z);

  // Central keep.
  const keep = new THREE.Group();
  keep.position.y = 0.54;
  town.add(keep);
  addBox(keep, 2.85, 3.2, 2.85, stoneLight, 0, 1.6, 0, 0, 0, 0, true).receiveShadow = true;
  // Stone courses.
  for (const y of [0.85, 1.65, 2.45, 3.05]) addBox(keep, 2.92, 0.075, 2.92, stone, 0, y, 0, 0, 0, 0, false);
  // Corner stones.
  for (const [sx, sz] of [[-1.38, -1.38], [1.38, -1.38], [-1.38, 1.38], [1.38, 1.38]] as [number, number][]) {
    for (let y = 0.45; y < 3.2; y += 0.55) {
      addBox(keep, 0.38, 0.26, 0.38, y % 1.1 < 0.5 ? stone : stoneDark, sx, y, sz, 0, 0, 0, false);
    }
  }
  // Upper keep tier.
  addBox(keep, 2.25, 1.42, 2.25, stoneLight, 0, 3.86, 0, 0, 0, 0, true);
  addBox(keep, 2.36, 0.16, 2.36, stoneDark, 0, 4.6, 0, 0, 0, 0, false);
  // Crenellations on the upper tier.
  for (let i = -2; i <= 2; i++) {
    for (const [cx, cz, ry] of [[i * 0.48, 1.08, 0], [i * 0.48, -1.08, 0], [1.08, i * 0.48, Math.PI / 2], [-1.08, i * 0.48, Math.PI / 2]] as [number, number, number][]) {
      if (Math.abs(i) === 2) continue;
      addBox(keep, 0.32, 0.32, 0.24, stoneLight, cx, 4.83, cz, 0, ry, 0, false);
    }
  }
  // Steep blue roof and golden finial.
  const roof = addMesh(keep, coneGeo(1.8, 1.62, 4), roofBlue, 0, 5.77, 0, 0, Math.PI / 4, 0, true);
  roof.castShadow = true;
  addMesh(keep, coneGeo(1.86, 0.16, 4), roofBlueDark, 0, 5.02, 0, 0, Math.PI / 4, 0, false);
  addMesh(keep, cylGeo(0.06, 0.08, 0.42, 6), gold, 0, 6.68, 0, 0, 0, 0, false);
  addMesh(keep, icoGeo(0.15, 0), gold, 0, 6.95, 0, 0, 0, 0, true);
  const roofGlow = makeGlowSprite('#ffd27a', 2.6, 0.32);
  roofGlow.position.set(0, 6.95, 0);
  keep.add(roofGlow);
  // Flag on the roof.
  addMesh(keep, cylGeo(0.03, 0.035, 1.35, 5), wood, 0, 7.42, 0, 0, 0, 0, false);
  const topFlag = addBox(keep, 0.86, 0.48, 0.035, clothMat('#b84535'), 0.42, 7.8, 0, 0, 0, 0.05, false);
  addBox(keep, 0.88, 0.08, 0.05, gold, 0.42, 7.8, 0, 0, 0, 0.05, false);
  animated.banners.push(topFlag);

  // Windows and main door.
  for (const [wx, wy, wz, ry] of [
    [-0.72, 2.6, 1.445, 0], [0.72, 2.6, 1.445, 0], [0, 3.82, 1.145, 0],
    [-1.445, 2.35, 0.25, -Math.PI / 2], [-1.445, 2.35, -0.55, -Math.PI / 2],
    [1.445, 2.35, 0.25, Math.PI / 2], [1.445, 2.35, -0.55, Math.PI / 2],
    [-0.6, 3.85, -1.145, Math.PI], [0.6, 3.85, -1.145, Math.PI],
  ] as [number, number, number, number][]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    keep.add(wg);
    addBox(wg, 0.32, 0.52, 0.07, stoneDark, 0, 0, -0.02, 0, 0, 0, false);
    addBox(wg, 0.2, 0.4, 0.085, glowWarm, 0, 0, 0.01, 0, 0, 0, false);
    addBox(wg, 0.07, 0.4, 0.09, stoneDark, 0, 0, 0.03, 0, 0, 0, false);
    addBox(wg, 0.2, 0.06, 0.09, stoneDark, 0, 0.02, 0.03, 0, 0, 0, false);
  }
  // Door arch.
  const doorG = new THREE.Group();
  doorG.position.set(0, 0, 1.44);
  keep.add(doorG);
  addBox(doorG, 1.22, 1.95, 0.16, stone, 0, 1.18, -0.02, 0, 0, 0, false);
  addBox(doorG, 0.9, 1.5, 0.14, wood, 0, 1.0, 0.04, 0, 0, 0, false);
  addMesh(doorG, cylGeo(0.45, 0.45, 0.14, 12), wood, 0, 1.75, 0.04, Math.PI / 2, 0, 0, false);
  addBox(doorG, 0.07, 1.52, 0.17, stoneDark, 0, 1.04, 0.05, 0, 0, 0, false);
  for (const y of [0.6, 1.1, 1.55]) addBox(doorG, 0.9, 0.075, 0.18, metalMat('#c9a253', 0.4), 0, y, 0.065, 0, 0, 0, false);
  addMesh(doorG, icoGeo(0.075, 0), gold, 0.22, 1.05, 0.14, 0, 0, 0, false);
  addMesh(doorG, icoGeo(0.075, 0), gold, -0.22, 1.05, 0.14, 0, 0, 0, false);
  const doorGlow = makeGlowSprite('#ffc66e', 2.2, 0.3);
  doorGlow.position.set(0, 1.15, 0.45);
  doorG.add(doorGlow);

  // Hanging banners on the keep front.
  for (const side of [-1, 1]) {
    const bg = new THREE.Group();
    bg.position.set(side * 0.96, 3.12, 1.47);
    keep.add(bg);
    addBox(bg, 0.72, 0.07, 0.08, gold, 0, 0.36, 0, 0, 0, 0, false);
    const banner = addBox(bg, 0.52, 0.95, 0.04, clothMat(side < 0 ? '#b74636' : '#3268a3'), 0, -0.14, 0, 0, 0, 0, false);
    addBox(bg, 0.52, 0.1, 0.05, gold, 0, -0.55, 0, 0, 0, 0, false);
    addMesh(bg, octaGeo(0.11, 0), glowMat(side < 0 ? '#ffd27a' : '#bfe2ff', 0.9), 0, -0.12, 0.04, 0, 0, 0, false);
    animated.banners.push(banner);
  }

  // Braziers at four entrances.
  for (const [bx, bz] of [[-1.3, 4.0], [1.3, 4.0], [-4.0, -1.3], [-4.0, 1.3], [4.0, -1.3], [4.0, 1.3]] as [number, number][]) {
    const br = new THREE.Group();
    br.position.set(bx, 0.54, bz);
    town.add(br);
    addMesh(br, cylGeo(0.16, 0.22, 0.46, 6), stoneDark, 0, 0.23, 0, 0, 0, 0, true);
    addMesh(br, cylGeo(0.26, 0.15, 0.2, 7), metalMat('#615d5a', 0.5), 0, 0.56, 0, 0, 0, 0, false);
    const flame = addMesh(br, coneGeo(0.16, 0.48, 5), glowMat('#ffb347', 2.4), 0, 0.88, 0, 0, 0, 0, false);
    const gl = makeGlowSprite('#ffb347', 1.9, 0.55);
    gl.position.set(0, 0.84, 0);
    br.add(gl);
    animated.flames.push({ mesh: flame, glow: gl, baseY: 0.88, phase: Math.random() * 6 });
  }

  // Warm town light spilling over the plaza.
  const townLight = new THREE.PointLight('#ffb867', 30, 15, 2);
  townLight.position.set(0, 3.2, 3.6);
  town.add(townLight);
  animated.townLight = townLight;
  return town;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pack structures
// ─────────────────────────────────────────────────────────────────────────────

interface StructureBuildResult {
  group: THREE.Group;
  roofLocal: THREE.Vector3;
}

function buildTavern(): StructureBuildResult {
  const g = new THREE.Group();
  const plaster = clothMat('#d8c4a0');
  const timber = clothMat('#5e402c');
  const stone = clothMat('#8c857d');
  const roofMat = clothMat('#b45236');
  const roofDark = clothMat('#8f3f2b');
  const glow = glowMat('#ffc76e', 1.9);
  const gold = metalMat('#e5b75c', 0.34);

  addBox(g, 2.7, 0.32, 2.3, stone, 0, 0.16, 0, 0, 0, 0, true);
  addBox(g, 2.45, 1.65, 2.05, plaster, 0, 1.12, 0, 0, 0, 0, true).receiveShadow = true;
  // Timber frame.
  for (const x of [-1.24, 0, 1.24]) addBox(g, 0.14, 1.72, 0.11, timber, x, 1.12, 1.065, 0, 0, 0, false);
  for (const y of [0.38, 1.82]) addBox(g, 2.52, 0.14, 0.12, timber, 0, y, 1.06, 0, 0, 0, false);
  addBox(g, 1.55, 0.13, 0.1, timber, 0, 1.08, 1.085, 0, 0, 0.76, false);
  addBox(g, 1.55, 0.13, 0.1, timber, 0, 1.08, 1.085, 0, 0, -0.76, false);
  for (const x of [-1.22, 1.22]) addBox(g, 0.14, 1.72, 2.1, timber, x, 1.12, 0, 0, 0, 0, false);
  // Roof slabs.
  const roofL = addBox(g, 2.95, 0.16, 1.52, roofMat, 0, 2.35, 0.6, 0.72, 0, 0, true);
  const roofR = addBox(g, 2.95, 0.16, 1.52, roofDark, 0, 2.35, -0.6, -0.72, 0, 0, true);
  roofL.castShadow = true;
  roofR.castShadow = true;
  addBox(g, 2.99, 0.2, 0.24, timber, 0, 2.86, 0, 0, 0, 0, false);
  // Gable ends.
  for (const x of [-1.26, 1.26]) {
    addMesh(g, coneGeo(1.18, 0.88, 4), plaster, x, 2.3, 0, 0, Math.PI / 4, 0, false).scale.set(0.1, 1, 1.16);
  }
  // Chimney.
  addBox(g, 0.48, 1.3, 0.48, stone, 0.72, 2.82, -0.35, 0, 0, 0, true);
  addBox(g, 0.58, 0.16, 0.58, clothMat('#77716b'), 0.72, 3.5, -0.35, 0, 0, 0, false);
  for (let i = 0; i < 3; i++) {
    const smoke = addMesh(g, icoGeo(0.18 + i * 0.04, 1), mat('#c8c5c9', { transparent: true, opacity: 0.28, roughness: 1, depthWrite: false }), 0.78 + i * 0.1, 3.85 + i * 0.35, -0.35 + i * 0.06, 0, 0, 0, false);
    smoke.userData.smoke = { baseX: smoke.position.x, baseY: smoke.position.y, phase: i * 0.33 };
  }
  // Door and windows.
  addBox(g, 0.72, 1.12, 0.12, clothMat('#4d3222'), -0.55, 0.92, 1.08, 0, 0, 0, false);
  addMesh(g, icoGeo(0.06, 0), gold, -0.32, 0.92, 1.16, 0, 0, 0, false);
  for (const [wx, wy] of [[0.52, 1.15], [0.92, 1.15]] as [number, number][]) {
    addBox(g, 0.34, 0.4, 0.08, clothMat('#463328'), wx, wy, 1.075, 0, 0, 0, false);
    addBox(g, 0.24, 0.3, 0.09, glow, wx, wy, 1.09, 0, 0, 0, false);
  }
  addBox(g, 0.08, 0.44, 0.1, timber, 0.62, 1.15, 1.1, 0, 0, 0, false);
  // Hanging sign with a golden tankard.
  addBox(g, 0.07, 0.1, 0.78, timber, -1.4, 1.98, 0.48, 0, 0, 0, false);
  addBox(g, 0.07, 0.44, 0.07, metalMat('#b9a16a', 0.5), -1.4, 1.8, 0.82, 0, 0, 0, false);
  addBox(g, 0.1, 0.38, 0.48, clothMat('#e8c174'), -1.4, 1.65, 0.48, 0, 0, 0, false);
  addMesh(g, cylGeo(0.12, 0.12, 0.08, 7), gold, -1.34, 1.66, 0.48, 0, 0, Math.PI / 2, false);
  addBox(g, 0.08, 0.16, 0.06, gold, -1.32, 1.66, 0.68, 0, 0, 0, false);
  // Barrels.
  for (const [bx, bz] of [[1.5, 0.72], [1.72, 0.32]] as [number, number][]) {
    addMesh(g, cylGeo(0.26, 0.28, 0.56, 8), clothMat('#765233'), bx, 0.28, bz, 0, 0, 0, true);
    addMesh(g, torusGeo(0.275, 0.028, 4, 12), metalMat('#8a8783', 0.5), bx, 0.44, bz, Math.PI / 2, 0, 0, false);
    addMesh(g, torusGeo(0.275, 0.028, 4, 12), metalMat('#8a8783', 0.5), bx, 0.14, bz, Math.PI / 2, 0, 0, false);
  }
  const gl = makeGlowSprite('#ffc76e', 2.8, 0.32);
  gl.position.set(0, 1.4, 1.3);
  g.add(gl);
  return { group: g, roofLocal: new THREE.Vector3(0, 2.95, 0) };
}

function buildBarracks(): StructureBuildResult {
  const g = new THREE.Group();
  const stone = clothMat('#9a938a');
  const stoneDark = clothMat('#716d6d');
  const roof = clothMat('#32679b');
  const roofDark = clothMat('#27517d');
  const wood = clothMat('#5e412d');
  const metal = metalMat('#aab3be', 0.36);
  const gold = metalMat('#e4b75d', 0.34);
  addBox(g, 2.8, 0.34, 2.35, stoneDark, 0, 0.17, 0, 0, 0, 0, true);
  addBox(g, 2.55, 1.85, 2.1, stone, 0, 1.26, 0, 0, 0, 0, true).receiveShadow = true;
  // Stone courses.
  for (const y of [0.72, 1.2, 1.68, 2.12]) addBox(g, 2.6, 0.06, 2.15, stoneDark, 0, y, 0, 0, 0, 0, false);
  // Crenellated front parapet.
  for (let i = -2; i <= 2; i++) {
    addBox(g, 0.42, 0.3, 0.26, stone, i * 0.55, 2.36, 1.0, 0, 0, 0, false);
  }
  addBox(g, 2.65, 0.26, 0.3, stone, 0, 2.22, 1.0, 0, 0, 0, true);
  // Tall blue hall roof behind the parapet.
  addBox(g, 2.75, 0.16, 1.45, roof, 0, 2.72, -0.5, -0.55, 0, 0, true);
  addBox(g, 2.75, 0.16, 1.45, roofDark, 0, 2.72, 0.42, 0.55, 0, 0, true);
  addBox(g, 2.8, 0.16, 0.2, gold, 0, 3.09, -0.05, 0, 0, 0, false);
  // Door.
  addBox(g, 1.25, 1.72, 0.16, stoneDark, 0, 1.08, 1.05, 0, 0, 0, false);
  addBox(g, 0.86, 1.42, 0.16, wood, 0, 1.02, 1.1, 0, 0, 0, false);
  addBox(g, 0.08, 1.44, 0.18, metal, 0, 1.02, 1.11, 0, 0, 0, false);
  for (const y of [0.55, 1.46]) addBox(g, 0.9, 0.085, 0.19, gold, 0, y, 1.12, 0, 0, 0, false);
  // Crossed swords emblem over the door.
  addBox(g, 0.07, 0.72, 0.06, metal, 0, 2.14, 1.18, 0, 0, 0.65, false);
  addBox(g, 0.07, 0.72, 0.06, metal, 0, 2.14, 1.18, 0, 0, -0.65, false);
  addMesh(g, octaGeo(0.15, 0), glowMat('#7cc0ff', 1.2), 0, 2.05, 1.19, 0, 0, 0, false).scale.set(1, 1, 0.4);
  // Arrow slits.
  for (const x of [-0.85, 0.85]) addBox(g, 0.11, 0.36, 0.06, clothMat('#1f222c'), x, 1.55, 1.075, 0, 0, 0, false);
  // Banners and shield racks on the sides.
  for (const side of [-1, 0, 1]) {
    addBox(g, 0.07, 1.1, 0.07, wood, side * 1.1 - 1.55, 1.15, 0.6, 0, 0, 0.1, false);
    addMesh(g, coneGeo(0.09, 0.3, 4), metal, side * 1.1 - 1.55, 1.77, 0.6, 0, 0, 0.1, false);
  }
  for (const side of [-1, 1]) {
    addBox(g, 0.44, 0.78, 0.045, clothMat(side < 0 ? '#3469a2' : '#b74636'), side * 1.02, 1.75, 1.16, 0, 0, side * 0.06, false);
    addBox(g, 0.44, 0.08, 0.055, gold, side * 1.02, 2.12, 1.16, 0, 0, side * 0.06, false);
  }
  // Training dummy by the right corner.
  const dummy = new THREE.Group();
  dummy.position.set(1.75, 0, 1.15);
  dummy.rotation.y = -0.35;
  g.add(dummy);
  addMesh(dummy, cylGeo(0.07, 0.1, 1.25, 5), wood, 0, 0.63, 0, 0, 0, 0, true);
  addBox(dummy, 0.65, 0.09, 0.09, wood, 0, 1.15, 0, 0, 0, 0, true);
  addMesh(dummy, icoGeo(0.22, 0), clothMat('#c7b482'), 0, 1.45, 0, 0, 0, 0, true).scale.set(0.92, 1.1, 0.92);
  addMesh(dummy, cylGeo(0.31, 0.33, 0.42, 7), clothMat('#7f5d3c'), 0, 0.92, 0, 0, 0, 0, true);
  // Blue glow.
  const gl = makeGlowSprite('#5fa8ff', 2.8, 0.3);
  gl.position.set(0, 2.0, 1.4);
  g.add(gl);
  const dummyRack = addMesh(g, icoGeo(0.13, 0), glowMat('#8fc9ff', 1.2), 0, 2.12, 1.2, 0, 0, 0, false);
  void dummyRack;
  return { group: g, roofLocal: new THREE.Vector3(0, 3.25, -0.2) };
}

function buildTemple(): StructureBuildResult {
  const g = new THREE.Group();
  const marble = clothMat('#e4dfd2');
  const marbleDark = clothMat('#c9c3b7');
  const gold = metalMat('#e8bd62', 0.3);
  const teal = clothMat('#3c8f99');
  const glow = glowMat('#a1f3f0', 1.9);
  // Stepped base.
  addBox(g, 3.05, 0.26, 2.65, marbleDark, 0, 0.13, 0, 0, 0, 0, true);
  addBox(g, 2.72, 0.26, 2.32, marble, 0, 0.39, 0, 0, 0, 0, true);
  addBox(g, 2.36, 0.26, 1.96, marbleDark, 0, 0.65, 0, 0, 0, 0, true);
  // Cellar core and glowing portal.
  addBox(g, 1.85, 1.5, 1.5, marble, 0, 1.52, -0.05, 0, 0, 0, true);
  addBox(g, 1.05, 1.25, 0.1, glowMat('#8ef1e9', 1.2), 0, 1.46, 0.73, 0, 0, 0, false);
  addBox(g, 0.2, 1.35, 0.12, marbleDark, 0, 1.46, 0.8, 0, 0, 0, false);
  // Columns around the front and back.
  for (const [cx, cz] of [[-1.16, 0.86], [1.16, 0.86], [-1.16, -0.92], [1.16, -0.92], [-0.55, 1.0], [0.55, 1.0], [-0.55, -1.0], [0.55, -1.0]] as [number, number][]) {
    addMesh(g, cylGeo(0.14, 0.17, 2.1, 7), marble, cx, 1.82, cz, 0, 0, 0, true);
    addBox(g, 0.42, 0.14, 0.42, marbleDark, cx, 2.92, cz, 0, 0, 0, false);
    addBox(g, 0.4, 0.12, 0.4, marbleDark, cx, 0.84, cz, 0, 0, 0, false);
  }
  // Entablature and dome.
  addBox(g, 2.72, 0.3, 2.4, marble, 0, 3.08, 0, 0, 0, 0, true);
  addBox(g, 2.86, 0.12, 2.54, gold, 0, 3.27, 0, 0, 0, 0, false);
  addMesh(g, icoGeo(1.12, 1), teal, 0, 3.55, 0, 0, 0.2, 0, true).scale.set(1, 0.72, 1);
  addMesh(g, cylGeo(0.78, 0.9, 0.24, 12), marbleDark, 0, 3.3, 0, 0, 0, 0, false);
  addMesh(g, cylGeo(0.08, 0.12, 0.75, 6), gold, 0, 4.48, 0, 0, 0, 0, false);
  addMesh(g, torusGeo(0.26, 0.05, 5, 16), gold, 0, 4.95, 0, 0, 0, 0, false);
  addMesh(g, octaGeo(0.17, 0), glow, 0, 4.95, 0, 0, 0, 0, false).scale.set(0.8, 1.25, 0.8);
  // Floating stones and light.
  const stoneOrbit: THREE.Object3D[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bit = addMesh(g, octaGeo(0.11, 0), glowMat('#a3f1ec', 1.1), Math.cos(a) * 1.45, 2.25 + Math.sin(a * 2) * 0.3, Math.sin(a) * 1.1, 0, 0, 0, false);
    stoneOrbit.push(bit);
  }
  g.userData.orbit = stoneOrbit;
  const gl = makeGlowSprite('#9df4ee', 3.2, 0.36);
  gl.position.set(0, 2.7, 0.5);
  g.add(gl);
  return { group: g, roofLocal: new THREE.Vector3(0, 4.45, 0) };
}

function buildGarrison(): StructureBuildResult {
  const g = new THREE.Group();
  const stone = clothMat('#77717b');
  const stoneDark = clothMat('#56525f');
  const stoneLight = clothMat('#908a92');
  const roof = clothMat('#6d4a8e');
  const roofDark = clothMat('#4e3469');
  const purple = clothMat('#6d3da1');
  const gold = metalMat('#e0b35a', 0.34);
  const metal = metalMat('#8d95a0', 0.4);
  addBox(g, 2.75, 0.32, 2.45, stoneDark, 0, 0.16, 0, 0, 0, 0, true);
  // Squat central keep.
  addBox(g, 2.25, 2.55, 2.05, stone, 0, 1.6, 0, 0, 0, 0, true).receiveShadow = true;
  addBox(g, 2.4, 0.28, 2.2, stoneDark, 0, 2.97, 0, 0, 0, 0, false);
  for (let i = -2; i <= 2; i++) {
    addBox(g, 0.34, 0.34, 0.25, stoneLight, i * 0.5, 3.27, 1.02, 0, 0, 0, false);
    addBox(g, 0.34, 0.34, 0.25, stoneLight, i * 0.5, 3.27, -1.02, 0, 0, 0, false);
  }
  for (let i = -1; i <= 1; i++) {
    addBox(g, 0.25, 0.34, 0.34, stoneLight, 1.05, 3.27, i * 0.5, 0, 0, 0, false);
    addBox(g, 0.25, 0.34, 0.34, stoneLight, -1.05, 3.27, i * 0.5, 0, 0, 0, false);
  }
  // Twin corner turrets.
  const turret = (side: number): void => {
    const tg = new THREE.Group();
    tg.position.set(side * 1.12, 0.32, 0.98);
    g.add(tg);
    addMesh(tg, cylGeo(0.42, 0.5, 2.1, 7), stoneLight, 0, 1.05, 0, 0, 0, 0, true);
    addMesh(tg, cylGeo(0.52, 0.52, 0.15, 7), stoneDark, 0, 2.12, 0, 0, 0, 0, false);
    addMesh(tg, coneGeo(0.62, 0.95, 7), roofDark, 0, 2.65, 0, 0, 0.3, 0, true);
    addMesh(tg, octaGeo(0.08, 0), gold, 0, 3.22, 0, 0, 0, 0, false);
    addBox(tg, 0.1, 0.32, 0.05, glowMat('#cf95ff', 1.2), 0, 1.45, 0.44, 0, 0, 0, false);
  };
  turret(-1);
  turret(1);
  // Heavy gate.
  addBox(g, 1.12, 1.88, 0.18, stoneDark, 0, 1.28, 1.0, 0, 0, 0, false);
  addBox(g, 0.72, 1.55, 0.16, clothMat('#362b32'), 0, 1.19, 1.07, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) addBox(g, 0.6, 0.09, 0.18, metal, 0, 0.62 + i * 0.38, 1.08, 0, 0, 0, false);
  addBox(g, 0.08, 1.58, 0.19, metal, 0, 1.19, 1.09, 0, 0, 0, false);
  addMesh(g, octaGeo(0.14, 0), glowMat('#d49aff', 1.5), 0, 2.55, 1.06, 0, 0, 0, false).scale.set(1.2, 1.2, 0.4);
  // Purple banners.
  for (const side of [-1, 1]) {
    addBox(g, 0.42, 0.82, 0.045, purple, side * 0.78, 2.4, 1.08, 0, 0, 0, false);
    addBox(g, 0.42, 0.08, 0.055, gold, side * 0.78, 2.8, 1.08, 0, 0, 0, false);
    addMesh(g, octaGeo(0.075, 0), gold, side * 0.78, 2.42, 1.11, 0, 0, 0, false);
  }
  // Side buttresses.
  for (const side of [-1, 1]) {
    addBox(g, 0.34, 1.6, 0.76, stoneDark, side * 1.2, 1.15, -0.35, 0, 0, side * 0.06, true);
    addBox(g, 0.36, 0.16, 0.9, stoneLight, side * 1.2, 1.95, -0.35, 0, 0, side * 0.06, false);
  }
  // Low supply crates.
  for (const [bx, bz] of [[-1.65, 0.7], [-1.42, 0.4]] as [number, number][]) {
    addBox(g, 0.36, 0.36, 0.36, clothMat('#5a4434'), bx, 0.18, bz, 0, 0.3, 0, true);
    addBox(g, 0.38, 0.04, 0.38, metal, bx, 0.37, bz, 0, 0.3, 0, false);
  }
  const gl = makeGlowSprite('#c07dff', 2.8, 0.32);
  gl.position.set(0, 2.2, 1.3);
  g.add(gl);
  return { group: g, roofLocal: new THREE.Vector3(0, 3.45, 0) };
}

// ─────────────────────────────────────────────────────────────────────────────
// Graveyard
// ─────────────────────────────────────────────────────────────────────────────

interface GraveyardBuildResult {
  group: THREE.Group;
  gems: { group: THREE.Group; filled: THREE.Mesh; empty: THREE.Mesh; socket: THREE.Mesh; inner: THREE.Mesh }[];
  activeRing: THREE.Mesh;
  aura: THREE.Sprite;
  gateFlames: { mesh: THREE.Mesh; glow: THREE.Sprite; phase: number }[];
  wisps: THREE.Object3D[];
  prestigeDecor: THREE.Object3D[];
  label: THREE.Sprite;
  hitbox: THREE.Mesh;
  cryptGlow: THREE.Mesh;
}

function buildGraveyard(): GraveyardBuildResult {
  const g = new THREE.Group();
  const stone = clothMat('#4f5065');
  const stoneDark = clothMat('#35364a');
  const stoneLight = clothMat('#72748b');
  const iron = metalMat('#4a4d5c', 0.55);
  const purpleGlow = glowMat('#b58cff', 1.7);
  const cyanGlow = glowMat('#7cefff', 2.1);

  // Raised, cracked courtyard.
  addBox(g, 7.0, 0.28, 5.8, stoneDark, 0, 0.14, 0, 0, 0, 0, true);
  addBox(g, 6.3, 0.16, 5.1, stone, 0, 0.34, 0, 0, 0, 0, false);
  // Central path.
  addBox(g, 1.75, 0.09, 3.3, stoneLight, 0, 0.41, 1.0, 0, 0, 0, false);
  for (let i = 0; i < 4; i++) addBox(g, 1.35, 0.04, 0.36, clothMat('#8a8ca2'), 0, 0.46, 0.05 + i * 0.55, 0, 0, 0, false);

  // Front gate arch.
  for (const side of [-1, 1]) {
    addBox(g, 0.58, 2.75, 0.62, stone, side * 1.36, 1.65, 2.55, 0, 0, 0, true);
    addBox(g, 0.7, 0.22, 0.74, stoneLight, side * 1.36, 0.52, 2.55, 0, 0, 0, false);
    addBox(g, 0.7, 0.2, 0.74, stoneLight, side * 1.36, 2.98, 2.55, 0, 0, 0, false);
    addMesh(g, coneGeo(0.34, 0.58, 4), stoneDark, side * 1.36, 3.36, 2.55, 0, 0.78, 0, true);
    const flame = addMesh(g, coneGeo(0.19, 0.55, 5), purpleGlow, side * 1.36, 3.45, 2.55, 0, 0, 0, false);
    const fglow = makeGlowSprite('#c193ff', 2.2, 0.5);
    fglow.position.set(side * 1.36, 3.45, 2.55);
    g.add(fglow);
    (g.userData.gateFlames ??= []).push({ mesh: flame, glow: fglow, phase: side * 1.7 });
  }
  addBox(g, 3.3, 0.42, 0.8, stone, 0, 3.05, 2.55, 0, 0, 0, true);
  addBox(g, 3.6, 0.18, 0.92, stoneLight, 0, 3.3, 2.55, 0, 0, 0, false);
  // Skull motif over gate.
  addMesh(g, icoGeo(0.29, 1), clothMat('#cfc8b9'), 0, 3.42, 2.98, 0, 0, 0, false).scale.set(1, 1.05, 0.6);
  addBox(g, 0.3, 0.16, 0.2, clothMat('#cfc8b9'), 0, 3.22, 2.98, 0, 0, 0, false);
  addMesh(g, icoGeo(0.06, 0), mat('#161422'), -0.11, 3.45, 3.15, 0, 0, 0, false);
  addMesh(g, icoGeo(0.06, 0), mat('#161422'), 0.11, 3.45, 3.15, 0, 0, 0, false);
  addMesh(g, icoGeo(0.032, 0), cyanGlow, -0.11, 3.46, 3.18, 0, 0, 0, false);
  addMesh(g, icoGeo(0.032, 0), cyanGlow, 0.11, 3.46, 3.18, 0, 0, 0, false);

  // Fence around the courtyard, with a gap for the gate.
  const fencePosts: [number, number][] = [];
  for (let i = -4; i <= 4; i++) {
    fencePosts.push([i * 0.78, 2.68]);
    if (Math.abs(i) > 1) fencePosts.push([i * 0.78, -2.68]);
  }
  for (let i = -3; i <= 3; i++) {
    fencePosts.push([-3.12, i * 0.78]);
    fencePosts.push([3.12, i * 0.78]);
  }
  for (const [fx, fz] of fencePosts) {
    addBox(g, 0.085, 0.95, 0.085, iron, fx, 0.78, fz, 0, 0, 0, false);
    addMesh(g, icoGeo(0.075, 0), iron, fx, 1.3, fz, 0, 0, 0, false);
  }
  for (const fz of [2.68, -2.68]) {
    if (fz === 2.68) {
      addBox(g, 2.0, 0.065, 0.065, iron, -2.35, 1.08, fz, 0, 0, 0, false);
      addBox(g, 2.0, 0.065, 0.065, iron, 2.35, 1.08, fz, 0, 0, 0, false);
      addBox(g, 2.0, 0.065, 0.065, iron, -2.35, 0.58, fz, 0, 0, 0, false);
      addBox(g, 2.0, 0.065, 0.065, iron, 2.35, 0.58, fz, 0, 0, 0, false);
    } else {
      addBox(g, 6.2, 0.065, 0.065, iron, 0, 1.08, fz, 0, 0, 0, false);
      addBox(g, 6.2, 0.065, 0.065, iron, 0, 0.58, fz, 0, 0, 0, false);
    }
  }
  for (const fx of [-3.12, 3.12]) {
    addBox(g, 0.065, 0.065, 4.8, iron, fx, 1.08, 0, 0, 0, 0, false);
    addBox(g, 0.065, 0.065, 4.8, iron, fx, 0.58, 0, 0, 0, 0, false);
  }

  // Mausoleum at the back.
  const crypt = new THREE.Group();
  crypt.position.set(0, 0.42, -1.55);
  g.add(crypt);
  addBox(crypt, 2.5, 2.1, 1.6, stone, 0, 1.05, 0, 0, 0, 0, true).receiveShadow = true;
  addBox(crypt, 2.75, 0.22, 1.85, stoneLight, 0, 2.16, 0, 0, 0, 0, false);
  addMesh(crypt, coneGeo(1.72, 1.1, 4), stoneDark, 0, 2.95, 0, 0, Math.PI / 4, 0, true).scale.set(1, 1, 0.78);
  addMesh(crypt, octaGeo(0.15, 0), purpleGlow, 0, 3.53, 0, 0, 0, 0, false);
  // Columns and doorway.
  for (const x of [-0.88, 0.88]) {
    addMesh(crypt, cylGeo(0.15, 0.18, 1.9, 7), stoneLight, x, 1.02, 0.86, 0, 0, 0, true);
    addBox(crypt, 0.42, 0.15, 0.42, stoneDark, x, 2.0, 0.86, 0, 0, 0, false);
  }
  addBox(crypt, 0.92, 1.7, 0.16, stoneDark, 0, 0.92, 0.8, 0, 0, 0, false);
  const cryptGlow = addBox(crypt, 0.62, 1.45, 0.08, glowMat('#a97cff', 1.35), 0, 0.9, 0.9, 0, 0, 0, false);
  addBox(crypt, 0.08, 1.5, 0.12, stoneLight, 0, 0.9, 0.92, 0, 0, 0, false);
  // Steps.
  addBox(crypt, 1.75, 0.16, 0.5, stoneLight, 0, 0.04, 1.05, 0, 0, 0, false);
  addBox(crypt, 1.3, 0.14, 0.38, stone, 0, 0.2, 0.95, 0, 0, 0, false);

  // Altar with three diamond sockets, facing the town/camera.
  const altar = new THREE.Group();
  altar.position.set(0, 0.42, 0.72);
  g.add(altar);
  addBox(altar, 2.35, 0.3, 0.95, stoneDark, 0, 0.15, 0, 0, 0, 0, true);
  addBox(altar, 2.1, 0.55, 0.74, stone, 0, 0.55, 0, 0, 0, 0, true);
  addBox(altar, 2.45, 0.17, 1.02, stoneLight, 0, 0.9, 0, 0, 0, 0, true);
  addBox(altar, 1.5, 0.2, 0.06, clothMat('#3d3e55'), 0, 0.56, 0.39, 0, 0, 0, false);
  const gems: GraveyardBuildResult['gems'] = [];
  for (let i = 0; i < 3; i++) {
    const gx = (i - 1) * 0.68;
    const gemGroup = new THREE.Group();
    gemGroup.position.set(gx, 1.55, 0);
    altar.add(gemGroup);
    // Pedestal stem.
    addMesh(altar, cylGeo(0.09, 0.15, 0.52, 6), stoneLight, gx, 1.22, 0, 0, 0, 0, false);
    const socket = addMesh(altar, torusGeo(0.26, 0.055, 5, 16), iron, gx, 1.5, 0, 0, 0, 0, false);
    const empty = addMesh(gemGroup, octaGeo(0.19, 0), mat('#2c2c40', { roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.55 }), 0, 0, 0, 0, 0, 0.0, false);
    empty.scale.set(0.78, 1.28, 0.78);
    const filled = addMesh(gemGroup, octaGeo(0.27, 0), glowMat('#86efff', 2.2), 0, 0, 0, 0, 0, 0, false);
    filled.scale.set(0.8, 1.34, 0.8);
    const inner = addMesh(gemGroup, octaGeo(0.15, 0), glowMat('#ffffff', 1.3), 0, 0, 0, 0.4, 0.5, 0, false);
    inner.scale.set(0.8, 1.25, 0.8);
    const spark = makeGlowSprite('#8df2ff', 1.8, 0.62);
    gemGroup.add(spark);
    // Pack spark as a child of filled so it hides with it? Keep manually synced.
    (filled as THREE.Mesh).userData.spark = spark;
    gemGroup.visible = true;
    filled.visible = false;
    spark.visible = false;
    gems.push({ group: gemGroup, filled, empty, socket, inner });
  }
  const aura = makeGlowSprite('#b181ff', 8.0, 0.24);
  aura.position.set(0, 2.2, 0.2);
  g.add(aura);

  // Ghost wisps that orbit once the grave awakens.
  const wisps: THREE.Object3D[] = [];
  for (let i = 0; i < 5; i++) {
    const w = new THREE.Group();
    const core = addMesh(w, icoGeo(0.16, 1), glowMat('#c9a6ff', 1.8), 0, 0, 0, 0, 0, 0, false);
    core.scale.set(1, 1.35, 1);
    const sp = makeGlowSprite('#b88cff', 1.8, 0.6);
    w.add(sp);
    w.position.set(0, 3, 0);
    g.add(w);
    wisps.push(w);
  }

  // Tombstones and a dead tree around the courtyard.
  const tombstones: [number, number, number, number][] = [
    [-2.3, 1.55, -0.2, 0.78], [2.35, 1.3, 0.25, 0.86], [-2.5, -0.55, 0.15, 0.66],
    [2.42, -0.6, -0.2, 0.72], [-1.78, -2.0, 0.1, 0.9], [1.72, -2.05, -0.15, 0.82],
  ];
  for (const [tx, tz, rot, sc] of tombstones) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.42, tz);
    tg.rotation.set(0.08, rot, 0.06);
    tg.scale.setScalar(sc);
    g.add(tg);
    addBox(tg, 0.5, 0.8, 0.2, stoneLight, 0, 0.4, 0, 0, 0, 0, true);
    addMesh(tg, cylGeo(0.25, 0.25, 0.2, 8), stoneLight, 0, 0.8, 0, Math.PI / 2, 0, 0, true);
    addBox(tg, 0.3, 0.075, 0.22, stoneDark, 0, 0.52, 0.01, 0, 0, 0, false);
    addBox(tg, 0.075, 0.34, 0.22, stoneDark, 0, 0.56, 0.01, 0, 0, 0, false);
  }
  // Dead tree at the left.
  const tree = new THREE.Group();
  tree.position.set(-3.65, 0.3, -0.8);
  g.add(tree);
  const bark = clothMat('#3c3641');
  beamBetween(tree, [0, 0, 0], [0.05, 1.45, 0], 0.16, bark, 5, true);
  beamBetween(tree, [0.02, 1.1, 0], [-0.6, 1.85, 0.05], 0.1, bark, 5, true);
  beamBetween(tree, [0.02, 1.25, 0], [0.68, 2.05, -0.1], 0.095, bark, 5, true);
  beamBetween(tree, [-0.3, 1.52, 0.02], [-0.95, 1.9, 0.12], 0.06, bark, 4, true);
  beamBetween(tree, [0.42, 1.78, -0.05], [0.95, 2.35, 0.04], 0.055, bark, 4, true);
  beamBetween(tree, [0.0, 1.42, 0], [0.22, 2.18, 0.12], 0.07, bark, 4, true);

  // Floating crystals that multiply with prestige.
  const prestigeDecor: THREE.Object3D[] = [];
  const crystalPositions: [number, number, number][] = [
    [-2.95, 3.2, -2.1], [2.95, 3.45, -2.15], [-2.7, 3.75, 0.2], [2.7, 3.8, 0.25],
    [-1.5, 4.1, -2.3], [1.5, 4.15, -2.35],
  ];
  for (const [cx, cy, cz] of crystalPositions) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const c = addMesh(cg, octaGeo(0.22, 0), glowMat('#c096ff', 1.6), 0, 0, 0, 0.25, 0.4, 0.2, false);
    c.scale.set(0.55, 1.8, 0.55);
    const sp = makeGlowSprite('#b889ff', 1.7, 0.45);
    cg.add(sp);
    g.add(cg);
    cg.visible = false;
    prestigeDecor.push(cg);
  }

  const activeRing = new THREE.Mesh(torusGeo(3.8, 0.075, 5, 40), additiveMat('#b486ff', 0.8));
  activeRing.rotation.x = Math.PI / 2;
  activeRing.position.y = 0.475;
  activeRing.visible = false;
  g.add(activeRing);

  const label = makeTextSprite('ETERNAL GRAVEYARD', '#f0d6ff', { width: 4.9, height: 1.1, sub: '0 / 3 REMEMBERED' });
  label.position.set(0, 5.35, 0.4);
  g.add(label);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 5.6, 6.4),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
  );
  hitbox.position.set(0, 2.3, 0);
  g.add(hitbox);

  return {
    group: g, gems, activeRing, aura, gateFlames: g.userData.gateFlames as GraveyardBuildResult['gateFlames'],
    wisps, prestigeDecor, label, hitbox, cryptGlow,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Environment + public handle
// ─────────────────────────────────────────────────────────────────────────────

export interface WorldAnimated {
  banners: THREE.Object3D[];
  flames: { mesh: THREE.Mesh; glow: THREE.Sprite; baseY: number; phase: number }[];
  townLight?: THREE.PointLight;
}

export interface StructureHandle {
  key: keyof typeof STRUCTURE_POSITIONS;
  color: string;
  group: THREE.Group;
  roof: THREE.Vector3;
  roofLocal: THREE.Vector3;
  activeRing: THREE.Mesh;
  glow: THREE.Sprite;
  lockSeal: THREE.Group;
  label: THREE.Sprite;
  active: boolean;
}

export interface GraveyardHandle {
  group: THREE.Group;
  gems: GraveyardBuildResult['gems'];
  activeRing: THREE.Mesh;
  aura: THREE.Sprite;
  gateFlames: GraveyardBuildResult['gateFlames'];
  wisps: THREE.Object3D[];
  prestigeDecor: THREE.Object3D[];
  label: THREE.Sprite;
  hitbox: THREE.Mesh;
  cryptGlow: THREE.Mesh;
  filled: number;
  active: boolean;
  prestige: number;
}

export interface WorldHandle {
  group: THREE.Group;
  town: THREE.Group;
  townLight: THREE.PointLight;
  structures: Record<keyof typeof STRUCTURE_POSITIONS, StructureHandle>;
  graveyard: GraveyardHandle;
  update: (time: number, dt: number) => void;
  setStructures: (unlocked: Record<'barracks' | 'temple' | 'garrison', boolean>) => void;
  setGraveyard: (filled: number, active: boolean, prestige: number) => void;
  hitGraveyard: (ray: THREE.Raycaster) => boolean;
}

export function buildWorld(scene: THREE.Scene, interactive: THREE.Object3D[]): WorldHandle {
  const group = new THREE.Group();
  scene.add(group);
  const animated: WorldAnimated = { banners: [], flames: [] };
  const rng = mulberry32(41827);

  // ── Sky lighting ──
  const hemi = new THREE.HemisphereLight('#c6e2ff', '#4e3b33', 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe1b0', 2.75);
  sun.position.set(16, 28, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);
  const rim = new THREE.DirectionalLight('#7297e8', 0.65);
  rim.position.set(-14, 10, -16);
  scene.add(rim);
  // A cooler fill from the front so dark armor keeps its shape.
  const fill = new THREE.DirectionalLight('#a8c4ff', 0.35);
  fill.position.set(4, 12, 20);
  scene.add(fill);

  // ── Floating island ──
  const grass = clothMat('#568b52');
  const grassDark = clothMat('#497c49');
  const cliff = clothMat('#655a63');
  const cliffDark = clothMat('#514855');
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(ISLAND_RADIUS, 15.0, 4.6, 18, 1),
    [cliff, grass, cliffDark],
  );
  island.position.y = -2.3;
  island.receiveShadow = true;
  island.castShadow = false;
  group.add(island);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(15.0, 4.8, 8.4, 12, 3), cliffDark);
  under.position.y = -8.6;
  under.rotation.y = 0.2;
  group.add(under);
  // Rock ribs around the underside.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const rib = addMesh(group, coneGeo(1.35 + rng() * 0.9, 4.6 + rng() * 2.8, 5), i % 2 ? cliff : cliffDark, Math.cos(a) * (11.5 + rng() * 2.0), -5.6 - rng() * 1.6, Math.sin(a) * (11.5 + rng() * 2.0), Math.PI + (rng() - 0.5) * 0.25, rng() * 3, (rng() - 0.5) * 0.25, false);
    rib.scale.set(1, 1, 0.8);
  }
  // Thin rim shelf.
  addMesh(group, torusGeo(ISLAND_RADIUS - 0.35, 0.24, 5, 42), grassDark, 0, -0.06, 0, Math.PI / 2, 0, 0, false);

  // ── Ground cover ──
  // Stone town plaza.
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(9.95, 10.15, 0.13, 36), clothMat('#8e8a82'));
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  group.add(plaza);
  const plazaInner = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.9, 0.06, 32), clothMat('#9d978c'));
  plazaInner.position.y = 0.1;
  plazaInner.receiveShadow = true;
  group.add(plazaInner);
  // Cobble rings.
  for (const r of [5.6, 8.8, 9.72]) {
    const ring = new THREE.Mesh(torusGeo(r, 0.055, 4, 48), clothMat(r === 8.8 ? '#77736f' : '#7f7a74'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.125;
    group.add(ring);
  }
  // Radial flagstone spokes.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(boxGeo(0.16, 0.035, 4.4), clothMat('#7a7672'));
    spoke.position.set(Math.cos(a) * 7.2, 0.125, Math.sin(a) * 7.2);
    spoke.rotation.y = -a + Math.PI / 2;
    spoke.receiveShadow = true;
    group.add(spoke);
  }

  // Paths toward outer ring.
  const pathMat = clothMat('#b09a78');
  const pathEdge = clothMat('#8d7d64');
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 3 / 2]) {
    const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const startR = 10.05;
    const len = 7.9;
    const g = new THREE.Group();
    g.position.set(dir.x * (startR + len / 2), 0.035, dir.z * (startR + len / 2));
    g.rotation.y = -angle;
    group.add(g);
    addBox(g, len, 0.06, 2.05, pathEdge, 0, 0, 0, 0, 0, 0, false);
    addBox(g, len, 0.075, 1.68, pathMat, 0, 0.01, 0, 0, 0, 0, false);
    // Broken stones scattered along the path.
    for (let s = 0; s < 6; s++) {
      addBox(g, 0.42 + rng() * 0.4, 0.035, 0.4 + rng() * 0.4, clothMat('#c1af8e'), -len / 2 + 0.8 + s * 1.2 + rng() * 0.4, 0.055, (rng() - 0.5) * 1.1, 0, rng() * 0.8, 0, false);
    }
  }

  // Grass colour patches.
  const patchColors = ['#4d814b', '#609657', '#47804b', '#5a8f52', '#69a15e'];
  for (let i = 0; i < 28; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 10.8 + rng() * 8.2;
    const patch = new THREE.Mesh(new THREE.CircleGeometry(1.2 + rng() * 2.2, 7), clothMat(patchColors[i % patchColors.length]));
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = rng() * Math.PI;
    patch.position.set(Math.cos(a) * rad, 0.048 + (i % 3) * 0.004, Math.sin(a) * rad);
    patch.receiveShadow = true;
    group.add(patch);
  }

  // Small town landing zone ring (where packs come to rest).
  for (const spot of PACK_LANDING_SPOTS) {
    const ring = new THREE.Mesh(torusGeo(0.78, 0.028, 4, 20), additiveMat('#f1c678', 0.22));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(spot.x, 0.13, spot.z);
    group.add(ring);
  }

  // Instanced grass tufts.
  const tuftGeo = coneGeo(0.07, 0.36, 3);
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, clothMat('#78ad67'), 220);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 220; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 10.7 + Math.pow(rng(), 0.7) * 8.8;
    dummy.position.set(Math.cos(a) * rad, 0.16, Math.sin(a) * rad);
    dummy.rotation.set((rng() - 0.5) * 0.25, rng() * 3, (rng() - 0.5) * 0.25);
    const s = 0.65 + rng() * 0.9;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(i, dummy.matrix);
  }
  tuftMesh.instanceMatrix.needsUpdate = true;
  tuftMesh.castShadow = false;
  tuftMesh.receiveShadow = true;
  group.add(tuftMesh);

  // Instanced tiny flowers.
  const flowerGeo = octaGeo(0.085, 0);
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, glowMat('#ffe4a3', 0.7), 70);
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 10.8 + rng() * 8.4;
    dummy.position.set(Math.cos(a) * rad, 0.28 + rng() * 0.1, Math.sin(a) * rad);
    dummy.rotation.set(rng(), rng() * 3, rng());
    const s = 0.6 + rng() * 0.7;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(i, dummy.matrix);
  }
  flowerMesh.instanceMatrix.needsUpdate = true;
  group.add(flowerMesh);
  // Second colour set.
  const flowerMesh2 = new THREE.InstancedMesh(flowerGeo, glowMat('#8dd8ff', 0.7), 40);
  for (let i = 0; i < 40; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 11 + rng() * 8;
    dummy.position.set(Math.cos(a) * rad, 0.28 + rng() * 0.1, Math.sin(a) * rad);
    dummy.rotation.set(rng(), rng() * 3, rng());
    const s = 0.55 + rng() * 0.65;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    flowerMesh2.setMatrixAt(i, dummy.matrix);
  }
  flowerMesh2.instanceMatrix.needsUpdate = true;
  group.add(flowerMesh2);

  // ── Outer ring trees, rocks, crystals ──
  // Keep clear of portals, buildings, and the graveyard.
  const keepClear = [
    { x: 0, z: -11.2, r: 5.6 }, { x: -8.9, z: 5.6, r: 3.6 }, { x: 8.9, z: 5.6, r: 3.6 },
    { x: -8.9, z: -4.9, r: 3.4 }, { x: 8.9, z: -4.9, r: 3.4 },
  ];
  let treesPlaced = 0;
  let guard = 0;
  while (treesPlaced < 27 && guard < 500) {
    guard++;
    const a = rng() * Math.PI * 2;
    const rad = 16.7 + rng() * 2.7;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    if (keepClear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.8)) continue;
    if (PORTAL_POSITIONS.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;
    const tree = rng() > 0.72 ? makeBroadleafTree(rng) : makePineTree(rng);
    tree.position.set(x, 0.05, z);
    tree.rotation.y = rng() * Math.PI * 2;
    group.add(tree);
    treesPlaced++;
  }
  // A few hero trees closer in, away from combat lanes.
  for (const [tx, tz, broad] of [[-12.9, 1.4, true], [12.9, 1.0, true], [-4.6, -14.9, false], [4.8, -15.0, false], [-12.6, 10.4, false], [12.6, 10.2, true]] as [number, number, boolean][]) {
    const tree = broad ? makeBroadleafTree(rng) : makePineTree(rng);
    tree.position.set(tx, 0.05, tz);
    tree.scale.multiplyScalar(1.15);
    group.add(tree);
  }
  for (let i = 0; i < 22; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 12.4 + rng() * 6.6;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    if (PACK_LANDING_SPOTS.some((p) => Math.hypot(p.x - x, p.z - z) < 1.2)) continue;
    if (keepClear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.3)) continue;
    const rock = makeRock(rng);
    const holder = new THREE.Group();
    holder.position.set(x, 0.06, z);
    holder.add(rock);
    group.add(holder);
  }
  // Crystal clusters.
  for (const [cx, cz, col] of [[-14.7, -6.6, '#79e8ff'], [14.6, -7.0, '#c48cff'], [-13.5, 11.2, '#ffd17b']] as [number, number, string][]) {
    const cl = new THREE.Group();
    cl.position.set(cx, 0.08, cz);
    group.add(cl);
    const cm = glowMat(col, 1.1);
    for (let i = 0; i < 4; i++) {
      const c = addMesh(cl, octaGeo(0.22 + rng() * 0.2, 0), cm, (rng() - 0.5) * 0.8, 0.35 + i * 0.12, (rng() - 0.5) * 0.8, (rng() - 0.5) * 0.5, rng() * 3, (rng() - 0.5) * 0.5, true);
      c.scale.set(0.55, 1.9 + rng(), 0.55);
    }
    const sp = makeGlowSprite(col, 3.0, 0.3);
    sp.position.set(0, 0.8, 0);
    cl.add(sp);
  }

  // ── Enemy spawn portals ──
  for (const [i, pp] of PORTAL_POSITIONS.entries()) {
    const pg = new THREE.Group();
    pg.position.set(pp.x, 0.05, pp.z);
    pg.rotation.y = -PORTAL_ANGLES[i] + Math.PI / 2;
    group.add(pg);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(1.35, 16), mat('#151122', { roughness: 0.9, emissive: '#3d1f6e', emissiveIntensity: 0.35 }));
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = 0.02;
    pg.add(disk);
    const ring = addMesh(pg, torusGeo(1.35, 0.085, 5, 28), glowMat('#9a67ff', 1.2), 0, 0.06, 0, Math.PI / 2, 0, 0, false);
    ring.userData.spin = true;
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      addMesh(pg, octaGeo(0.1, 0), glowMat('#c59cff', 1.4), Math.cos(a) * 1.34, 0.14, Math.sin(a) * 1.34, 0, a, 0, false);
    }
    for (const s of [-1, 1]) {
      addBox(pg, 0.34, 1.15, 0.34, clothMat('#3a384c'), s * 1.62, 0.58, 0.42, 0.05, 0, s * -0.08, true);
      addMesh(pg, coneGeo(0.2, 0.42, 4), clothMat('#4f4c66'), s * 1.68, 1.36, 0.42, 0.05, 0.78, s * -0.08, false);
      addMesh(pg, octaGeo(0.075, 0), glowMat('#b186ff', 1.4), s * 1.62, 1.08, 0.6, 0, 0, 0, false);
    }
    const sp = makeGlowSprite('#8d63ff', 3.4, 0.22);
    sp.position.set(0, 0.7, 0);
    pg.add(sp);
    // Hitbox not needed; portals are decorative.
  }

  // ── Town, structures, graveyard ──
  const town = buildTown(animated);
  group.add(town);

  const makeStructure = (
    key: keyof typeof STRUCTURE_POSITIONS,
    res: StructureBuildResult,
    color: string,
    labelText: string,
    labelColor: string,
  ): StructureHandle => {
    const pos = STRUCTURE_POSITIONS[key];
    res.group.position.set(pos.x, 0, pos.z);
    res.group.rotation.y = Math.atan2(-pos.x, -pos.z);
    group.add(res.group);
    // Roof world position for tossed packs.
    res.group.updateMatrixWorld(true);
    const roof = res.roofLocal.clone().applyMatrix4(res.group.matrixWorld);
    const activeRing = new THREE.Mesh(torusGeo(2.1, 0.065, 5, 30), additiveMat(color, 0.55));
    activeRing.rotation.x = Math.PI / 2;
    activeRing.position.set(pos.x, 0.15, pos.z);
    activeRing.visible = false;
    group.add(activeRing);
    const glow = makeGlowSprite(color, 5.6, 0.22);
    glow.position.set(pos.x, 2.7, pos.z);
    glow.visible = false;
    group.add(glow);
    // Lock seal: a heavy iron chain & padlock floating over the path.
    const lockSeal = new THREE.Group();
    lockSeal.position.set(pos.x, 2.5, pos.z);
    const dark = metalMat('#3b3d4a', 0.55);
    addMesh(lockSeal, torusGeo(0.35, 0.055, 5, 16, Math.PI * 1.25), dark, 0, 0.2, 0, 0, 0, Math.PI * -0.62, false);
    addBox(lockSeal, 0.62, 0.5, 0.2, dark, 0, 0, 0, 0, 0, 0, false);
    addMesh(lockSeal, octaGeo(0.1, 0), glowMat('#a27bd8', 0.8), 0, -0.02, 0.12, 0, 0, 0, false);
    group.add(lockSeal);
    const label = makeTextSprite(labelText, labelColor, { width: 3.6, height: 0.9 });
    label.position.set(pos.x, res.roofLocal.y + 1.75, pos.z + 0.2);
    label.material.color.set('#8f93a8');
    group.add(label);
    return { key, color, group: res.group, roof, roofLocal: res.roofLocal, activeRing, glow, lockSeal, label, active: false };
  };

  const structures = {
    tavern: makeStructure('tavern', buildTavern(), '#ffc46b', 'TAVERN', '#ffe2a6'),
    barracks: makeStructure('barracks', buildBarracks(), '#6bb5ff', 'BARRACKS', '#c2e3ff'),
    temple: makeStructure('temple', buildTemple(), '#7deae4', 'TEMPLE', '#c4fbf7'),
    garrison: makeStructure('garrison', buildGarrison(), '#bb85ff', 'GARRISON', '#e5d0ff'),
  };

  const graveBuild = buildGraveyard();
  graveBuild.group.position.set(GRAVEYARD_POS.x, 0, GRAVEYARD_POS.z);
  group.add(graveBuild.group);
  interactive.push(graveBuild.hitbox);

  const graveyard: GraveyardHandle = {
    ...graveBuild,
    filled: 0,
    active: false,
    prestige: 0,
  };

  // ── Fireflies ──
  const fireflyCount = 110;
  const fPositions = new Float32Array(fireflyCount * 3);
  const fColors = new Float32Array(fireflyCount * 3);
  const fBase: { x: number; y: number; z: number; phase: number; speed: number }[] = [];
  for (let i = 0; i < fireflyCount; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 3 + rng() * 17;
    const y = 0.6 + rng() * 5.2;
    fBase.push({ x: Math.cos(a) * rad, y, z: Math.sin(a) * rad, phase: rng() * Math.PI * 2, speed: 0.35 + rng() * 0.6 });
    fPositions[i * 3] = fBase[i].x;
    fPositions[i * 3 + 1] = y;
    fPositions[i * 3 + 2] = fBase[i].z;
    const warm = rng() > 0.32;
    const c = new THREE.Color(warm ? '#ffd88a' : '#9ee7ff');
    fColors[i * 3] = c.r;
    fColors[i * 3 + 1] = c.g;
    fColors[i * 3 + 2] = c.b;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fPositions, 3));
  fireflyGeo.setAttribute('color', new THREE.BufferAttribute(fColors, 3));
  const fireflyMat = new THREE.PointsMaterial({
    size: 0.28, map: getGlowTexture(), transparent: true, opacity: 0.9, depthWrite: false,
    blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true,
  });
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  fireflies.frustumCulled = false;
  group.add(fireflies);

  // ── State methods ──
  const setStructures = (unlocked: Record<'barracks' | 'temple' | 'garrison', boolean>): void => {
    for (const key of ['tavern', 'barracks', 'temple', 'garrison'] as const) {
      const handle = structures[key];
      const active = key === 'tavern' ? true : Boolean(unlocked[key]);
      if (handle.active === active) continue;
      handle.active = active;
      handle.activeRing.visible = active;
      handle.glow.visible = active;
      handle.lockSeal.visible = !active;
      handle.label.material.color.set(active ? '#ffffff' : '#8f93a8');
    }
  };

  const setGraveyard = (filled: number, active: boolean, prestige: number): void => {
    graveyard.filled = Math.max(0, Math.min(3, filled));
    graveyard.active = active;
    graveyard.prestige = prestige;
    graveBuild.gems.forEach((gem, i) => {
      const on = i < filled;
      gem.filled.visible = on;
      gem.inner.visible = on;
      gem.empty.visible = !on;
      const spark = gem.filled.userData.spark as THREE.Sprite | undefined;
      if (spark) spark.visible = on;
      gem.socket.visible = true;
    });
    graveBuild.activeRing.visible = active;
    for (const f of graveBuild.gateFlames) {
      f.mesh.visible = true;
      f.glow.visible = true;
    }
    // New label texture when status changes.
    const labelText = active ? 'GRAVEYARD AWAKENED' : 'ETERNAL GRAVEYARD';
    const newLabel = makeTextSprite(labelText, active ? '#d9bdff' : '#f0d6ff', {
      width: 5.1, height: 1.12, sub: active ? 'PRESTIGE & FOLIUM READY' : `${filled} / 3 REMEMBERED`,
    });
    newLabel.position.copy(graveBuild.label.position);
    newLabel.renderOrder = graveBuild.label.renderOrder;
    graveBuild.group.remove(graveBuild.label);
    (graveBuild.label.material as THREE.SpriteMaterial).map?.dispose();
    (graveBuild.label.material as THREE.SpriteMaterial).dispose();
    graveBuild.group.add(newLabel);
    graveBuild.label = newLabel;
    graveyard.label = newLabel;
    graveBuild.prestigeDecor.forEach((d, i) => {
      d.visible = i < Math.min(6, prestige * 2);
    });
    graveBuild.cryptGlow.visible = true;
  };

  const hitGraveyard = (ray: THREE.Raycaster): boolean => {
    const hits = ray.intersectObject(graveyard.hitbox, false);
    return hits.length > 0;
  };

  // Initial visibility.
  setStructures({ barracks: false, temple: false, garrison: false });
  setGraveyard(0, false, 0);

  const update = (time: number, dt: number): void => {
    // Banner flutter.
    for (let i = 0; i < animated.banners.length; i++) {
      const b = animated.banners[i];
      b.rotation.z = 0.06 + Math.sin(time * 2.1 + i * 1.7) * 0.055;
      b.rotation.y = Math.sin(time * 1.3 + i) * 0.06;
    }
    for (const f of animated.flames) {
      const flick = 0.88 + Math.sin(time * 8.5 + f.phase) * 0.13 + Math.sin(time * 13.1 + f.phase * 2) * 0.06;
      f.mesh.scale.set(flick, flick * 1.1, flick);
      f.glow.scale.setScalar(1.9 * (0.9 + flick * 0.15));
    }
    if (animated.townLight) animated.townLight.intensity = 30 + Math.sin(time * 6.2) * 3;
    // Tavern smoke from the chimney.
    structures.tavern.group.traverse((o) => {
      const smoke = (o as THREE.Mesh).userData?.smoke as { baseX: number; baseY: number; phase: number } | undefined;
      if (smoke) {
        const t = (time * 0.16 + smoke.phase) % 1;
        o.position.y = smoke.baseY + t * 1.5;
        o.position.x = smoke.baseX + Math.sin(t * 5 + smoke.phase * 6) * 0.22 + t * 0.35;
        const s = 0.7 + t * 1.2;
        o.scale.setScalar(s);
      }
    });
    // Temple orbit stones.
    const orbit = (structures.temple.group.userData.orbit as THREE.Object3D[] | undefined) ?? [];
    for (let i = 0; i < orbit.length; i++) {
      const o = orbit[i];
      const a = time * 0.55 + (i / Math.max(1, orbit.length)) * Math.PI * 2;
      // Positions are in temple-local coordinates; offset only on x/z.
      const old = o.userData.orbitBase as { x: number; z: number } | undefined;
      if (!old) o.userData.orbitBase = { x: o.position.x, z: o.position.z };
      const base = o.userData.orbitBase as { x: number; z: number };
      o.position.x = base.x * Math.cos(a) - base.z * Math.sin(a);
      o.position.z = base.x * Math.sin(a) + base.z * Math.cos(a);
      o.position.y += Math.sin(time * 2.4 + i) * 0.001;
    }
    // Spinning portal rings.
    for (const child of group.children) {
      if (child instanceof THREE.Group && child.children.length > 0) {
        const r = child.children.find((c) => (c as THREE.Mesh).userData?.spin) as THREE.Mesh | undefined;
        if (r) r.rotation.z = time * 0.25;
      }
    }
    // Graveyard gems and wisps.
    graveBuild.gems.forEach((gem, i) => {
      gem.group.rotation.y = time * (0.9 + i * 0.1) + i * 1.3;
      const on = i < graveyard.filled;
      gem.filled.position.y = on ? Math.sin(time * 2.1 + i * 1.4) * 0.13 : 0;
      gem.empty.position.y = on ? 0 : Math.sin(time * 1.3 + i) * 0.04;
    });
    const active = graveyard.active || graveyard.prestige > 0;
    const targetAura = active ? 0.36 + Math.sin(time * 1.8) * 0.06 : 0.12 + graveyard.filled * 0.07;
    graveBuild.aura.material.opacity += (targetAura - graveBuild.aura.material.opacity) * Math.min(1, dt * 2);
    graveBuild.aura.scale.setScalar(active ? 9.5 + Math.sin(time * 1.8) * 0.5 : 5.5 + graveyard.filled * 0.7);
    graveBuild.activeRing.rotation.z = time * 0.25;
    for (const gf of graveBuild.gateFlames) {
      const flick = 0.85 + Math.sin(time * 7.4 + gf.phase) * 0.16;
      gf.mesh.scale.set(flick, flick * 1.08, flick);
      gf.glow.scale.setScalar(2.2 * flick);
    }
    graveBuild.wisps.forEach((w, i) => {
      const visible = active || graveyard.prestige > 0;
      w.visible = visible;
      if (!visible) return;
      const a = time * 0.55 + (i / graveBuild.wisps.length) * Math.PI * 2;
      const rad = 2.6 + Math.sin(time * 0.6 + i) * 0.6;
      w.position.set(Math.cos(a) * rad, 2.0 + Math.sin(time * 1.2 + i * 1.6) * 0.75, 0.3 + Math.sin(a) * rad * 0.72);
      w.rotation.y = time;
    });
    graveBuild.prestigeDecor.forEach((d, i) => {
      d.position.y += Math.sin(time * 1.6 + i) * 0.0009;
      d.rotation.y = time * 0.35 + i;
    });
    // Fireflies drift.
    const pos = fireflyGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < fBase.length; i++) {
      const b = fBase[i];
      const tt = time * b.speed + b.phase;
      pos.setXYZ(
        i,
        b.x + Math.sin(tt) * 0.6,
        b.y + Math.sin(tt * 1.7 + i) * 0.35,
        b.z + Math.cos(tt * 0.8) * 0.6,
      );
    }
    pos.needsUpdate = true;
    // Structure rings gently pulse.
    for (const key of ['tavern', 'barracks', 'temple', 'garrison'] as const) {
      const h = structures[key];
      if (h.active) {
        const s = 1 + Math.sin(time * 1.8 + h.roof.x) * 0.035;
        h.activeRing.scale.setScalar(s);
        h.glow.material.opacity = 0.2 + Math.sin(time * 1.6 + h.roof.z) * 0.045;
      }
    }
  };

  return {
    group, town, townLight: animated.townLight!, structures, graveyard,
    update, setStructures, setGraveyard, hitGraveyard,
  };
}
