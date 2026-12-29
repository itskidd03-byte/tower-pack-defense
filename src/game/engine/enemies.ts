import type { TroopLook } from '../types';

export type EnemyKind = 'skeleton' | 'raider' | 'armored' | 'archer' | 'brute' | 'mage' | 'elite';
export type BossKind = 'bone_tyrant' | 'ember_warlord' | 'dread_colossus' | 'frost_sovereign';
export type EnemyTypeId = EnemyKind | BossKind;

export type BossAbility =
  | { type: 'slam'; name: string; cooldown: number; initial: number; radius: number; mult: number }
  | { type: 'summon'; name: string; cooldown: number; initial: number; kind: EnemyKind; count: number; cap: number }
  | { type: 'bombard'; name: string; cooldown: number; initial: number; mult: number; splashRadius: number }
  | { type: 'enrage'; name: string; threshold: number; speedMult: number; attackMult: number };

export interface EnemyDef {
  id: EnemyTypeId;
  name: string;
  title?: string;
  role: 'melee' | 'ranged' | 'boss';
  isBoss: boolean;
  hp: number;
  dmg: number;
  speed: number;
  atkRange: number;
  atkInterval: number;
  armor: number;
  scale: number;
  look: TroopLook;
  attackStyle?: 'melee' | 'bow' | 'crossbow' | 'chakram' | 'cast';
  projectile?: 'arrow' | 'orb' | 'fire' | 'boulder';
  splashRadius?: number;
  splashPct?: number;
  goldLoot: number;
  foliumValue: number;
  /** True for the gilded Folium form of an enemy. */
  folium?: boolean;
  enrageAt?: number;
  abilities?: BossAbility[];
}

const ENEMY_DEFS: Record<EnemyTypeId, EnemyDef> = {
  skeleton: {
    id: 'skeleton', name: 'Skeleton', role: 'melee', isBoss: false,
    hp: 36, dmg: 6, speed: 2.65, atkRange: 1.5, atkInterval: 1.05, armor: 0,
    scale: 0.88, goldLoot: 0.25, foliumValue: 0.06,
    look: {
      archetype: 'humanoid', build: 'slim', scale: 0.88,
      primary: '#494158', secondary: '#675c4d', accent: '#b8b09c', skin: '#ddd5c1', hair: '#ddd5c1',
      metal: '#80786b', head: 'skull', weapon: 'sword', offhand: 'round_shield', glow: '#b58bff',
    },
  },
  raider: {
    id: 'raider', name: 'Raider', role: 'melee', isBoss: false,
    hp: 54, dmg: 9, speed: 3.0, atkRange: 1.55, atkInterval: 1.0, armor: 0.03,
    scale: 0.97, goldLoot: 0.35, foliumValue: 0.07,
    look: {
      archetype: 'humanoid', build: 'normal', scale: 0.97,
      primary: '#6b3a2e', secondary: '#3e2b25', accent: '#c9a15d', skin: '#c58f6b', hair: '#2c1e18',
      metal: '#8f9097', head: 'horned', weapon: 'axe', offhand: 'round_shield',
    },
  },
  armored: {
    id: 'armored', name: 'Armored Warrior', role: 'melee', isBoss: false,
    hp: 120, dmg: 12, speed: 2.1, atkRange: 1.65, atkInterval: 1.15, armor: 0.2,
    scale: 1.07, goldLoot: 0.5, foliumValue: 0.08,
    look: {
      archetype: 'humanoid', build: 'bulky', scale: 1.07,
      primary: '#4a505b', secondary: '#2c2f38', accent: '#b34a3f', skin: '#000000', hair: '#000000',
      metal: '#6e757f', head: 'knight', weapon: 'mace', offhand: 'kite_shield', cape: true, capeColor: '#3d1f22',
    },
  },
  archer: {
    id: 'archer', name: 'Dark Archer', role: 'ranged', isBoss: false,
    hp: 34, dmg: 8, speed: 2.35, atkRange: 7.2, atkInterval: 1.8, armor: 0,
    scale: 0.9, projectile: 'arrow', goldLoot: 0.3, foliumValue: 0.07,
    look: {
      archetype: 'humanoid', build: 'slim', scale: 0.9,
      primary: '#33463a', secondary: '#4b3527', accent: '#b9a56a', skin: '#cdb09b', hair: '#241c19',
      metal: '#8e9496', head: 'hood', weapon: 'bow', offhand: 'quiver', cape: true, capeColor: '#26352b',
    },
  },
  brute: {
    id: 'brute', name: 'Heavy Brute', role: 'melee', isBoss: false,
    hp: 235, dmg: 24, speed: 1.65, atkRange: 1.95, atkInterval: 0.58, armor: 0.16,
    scale: 1.36, goldLoot: 0.8, foliumValue: 0.12, splashRadius: 1.55, splashPct: 0.42,
    look: {
      archetype: 'humanoid', build: 'bulky', scale: 1.36,
      primary: '#7b6a4e', secondary: '#4e3b2e', accent: '#c95a3e', skin: '#76835a', hair: '#3a2a20',
      metal: '#7c7a76', head: 'ogre', weapon: 'maul', offhand: 'none',
    },
  },
  mage: {
    id: 'mage', name: 'Dark Mage', role: 'ranged', isBoss: false,
    hp: 72, dmg: 16, speed: 2.05, atkRange: 6.8, atkInterval: 2.35, armor: 0,
    scale: 0.98, projectile: 'orb', splashRadius: 1.7, splashPct: 0.65, goldLoot: 0.5, foliumValue: 0.11,
    attackStyle: 'cast',
    look: {
      archetype: 'humanoid', build: 'slim', scale: 0.98,
      primary: '#3c2b5e', secondary: '#1f1b33', accent: '#d86bff', skin: '#bda6b8', hair: '#1d1526',
      metal: '#9c7ad6', head: 'hood', weapon: 'storm_staff', offhand: 'none', cape: true, capeColor: '#1e1532', glow: '#d86bff',
    },
  },
  elite: {
    id: 'elite', name: 'Elite Monster', role: 'melee', isBoss: false,
    hp: 380, dmg: 30, speed: 2.0, atkRange: 1.85, atkInterval: 0.72, armor: 0.26,
    scale: 1.42, goldLoot: 1.1, foliumValue: 0.2, splashRadius: 2.0, splashPct: 0.4,
    look: {
      archetype: 'humanoid', build: 'bulky', scale: 1.42,
      primary: '#2b2a33', secondary: '#4b1f2b', accent: '#b071ff', skin: '#000000', hair: '#000000',
      metal: '#686273', head: 'horned', weapon: 'greatsword', offhand: 'none', cape: true, capeColor: '#5a1624', glow: '#a56cff',
    },
  },
  bone_tyrant: {
    id: 'bone_tyrant', name: 'Bone Tyrant', title: 'Lord of the Barrow', role: 'boss', isBoss: true,
    hp: 850, dmg: 26, speed: 1.5, atkRange: 2.7, atkInterval: 1.25, armor: 0.15,
    scale: 2.1, goldLoot: 4, foliumValue: 0.6,
    abilities: [
      { type: 'slam', name: 'Grave Quake', cooldown: 7.5, initial: 5.5, radius: 3.7, mult: 1.35 },
      { type: 'summon', name: 'Raise Dead', cooldown: 9.5, initial: 6.5, kind: 'skeleton', count: 2, cap: 8 },
    ],
    look: {
      archetype: 'humanoid', build: 'slim', scale: 2.1,
      primary: '#3d2d56', secondary: '#5b4c3e', accent: '#e6c36a', skin: '#e7dfc9', hair: '#e7dfc9',
      metal: '#b6a67f', head: 'skull', weapon: 'greatsword', offhand: 'none', cape: true, capeColor: '#2a1b3c', glow: '#b78cff',
    },
  },
  ember_warlord: {
    id: 'ember_warlord', name: 'Ember Warlord', title: 'Scourge of the Red March', role: 'boss', isBoss: true,
    hp: 1080, dmg: 34, speed: 1.8, atkRange: 2.6, atkInterval: 1.1, armor: 0.2,
    scale: 2.05, goldLoot: 5, foliumValue: 0.8, enrageAt: 0.4,
    abilities: [
      { type: 'slam', name: 'Cinder Cleave', cooldown: 6.6, initial: 5, radius: 3.8, mult: 1.25 },
      { type: 'bombard', name: 'Meteor Brand', cooldown: 6.8, initial: 4.4, mult: 1.25, splashRadius: 2.5 },
      { type: 'enrage', name: 'Inferno Rage', threshold: 0.4, speedMult: 1.32, attackMult: 1.25 },
    ],
    look: {
      archetype: 'humanoid', build: 'bulky', scale: 2.05,
      primary: '#36282b', secondary: '#8f2f25', accent: '#ff9a3d', skin: '#a9745e', hair: '#1b1212',
      metal: '#6f5f59', head: 'dragon', weapon: 'dragon_sword', offhand: 'none', cape: true, capeColor: '#5a1f1c', glow: '#ff8233',
    },
  },
  dread_colossus: {
    id: 'dread_colossus', name: 'Dread Colossus', title: 'The Mountain That Walks', role: 'boss', isBoss: true,
    hp: 1350, dmg: 46, speed: 1.35, atkRange: 3.0, atkInterval: 1.45, armor: 0.25,
    scale: 1.6, goldLoot: 6, foliumValue: 1.0, enrageAt: 0.4,
    abilities: [
      { type: 'slam', name: 'Abyssal Stomp', cooldown: 7.6, initial: 5.6, radius: 4.3, mult: 1.5 },
      { type: 'bombard', name: 'Boulder Toss', cooldown: 7.2, initial: 4.8, mult: 1.5, splashRadius: 2.8 },
      { type: 'summon', name: 'Call the Legion', cooldown: 11, initial: 7.5, kind: 'armored', count: 2, cap: 6 },
      { type: 'enrage', name: 'Unshackled Fury', threshold: 0.4, speedMult: 1.28, attackMult: 1.22 },
    ],
    look: {
      archetype: 'golem', build: 'bulky', scale: 1.6,
      primary: '#3a3b49', secondary: '#675e52', accent: '#ff7b3a', skin: '#3a3b49', hair: '#000000',
      metal: '#5b544d', head: 'bare', weapon: 'maul', offhand: 'none', glow: '#ff8738',
    },
  },
  frost_sovereign: {
    id: 'frost_sovereign', name: 'Frost Sovereign', title: 'The Winter Crown', role: 'boss', isBoss: true,
    hp: 1550, dmg: 50, speed: 1.45, atkRange: 2.8, atkInterval: 1.3, armor: 0.22,
    scale: 2.0, goldLoot: 7, foliumValue: 1.1, enrageAt: 0.4,
    abilities: [
      { type: 'slam', name: 'Glacial Stomp', cooldown: 7.4, initial: 5.4, radius: 4.1, mult: 1.45 },
      { type: 'bombard', name: 'Shard Storm', cooldown: 7.0, initial: 4.6, mult: 1.4, splashRadius: 2.7 },
      { type: 'summon', name: 'Call the Winter Guard', cooldown: 10.5, initial: 7.0, kind: 'armored', count: 2, cap: 6 },
      { type: 'enrage', name: 'Crown of Blizzards', threshold: 0.4, speedMult: 1.3, attackMult: 1.24 },
    ],
    look: {
      archetype: 'humanoid', build: 'bulky', scale: 2.0,
      primary: '#263a5c', secondary: '#3f5f86', accent: '#9fe8ff', skin: '#b8d4e6', hair: '#d7eefc',
      metal: '#bfe6ff', head: 'crown', weapon: 'ice_staff', offhand: 'none', cape: true, capeColor: '#1d3352', glow: '#7fdcff',
    },
  },
};

export const ENEMY_BY_ID: Record<EnemyTypeId, EnemyDef> = ENEMY_DEFS;
export const BOSS_ORDER: BossKind[] = ['bone_tyrant', 'ember_warlord', 'dread_colossus', 'frost_sovereign'];
export const REGULAR_ENEMY_KINDS: EnemyKind[] = ['skeleton', 'raider', 'armored', 'archer', 'brute', 'mage', 'elite'];

/** Diamonds granted the first time a new enemy type is met. */
export const ENEMY_DISCOVERY_DIAMONDS = 3;
/** Folium granted the first time a Folium form of an enemy is met. */
export const FOLIUM_DISCOVERY_FOLIUM = 3;
/** Chance that a regular enemy appears as its Folium form. */
export const FOLIUM_ENEMY_CHANCE = 0.08;
/** Chance that a boss appears as its Folium form. */
export const FOLIUM_BOSS_CHANCE = 0.25;

/** Save id for an enemy form: `skeleton` or `folium:skeleton`. */
export function enemyFormId(kind: EnemyTypeId, folium: boolean): string {
  return folium ? `folium:${kind}` : kind;
}

export function rollFoliumForm(isBoss: boolean, rng: () => number = Math.random): boolean {
  return rng() < (isBoss ? FOLIUM_BOSS_CHANCE : FOLIUM_ENEMY_CHANCE);
}

const FOLIUM_FORMS: Partial<Record<EnemyTypeId, EnemyDef>> = {};

/** Returns the base enemy, or its Folium form: a rarer, gilded, stronger variant. */
export function enemyFormDef(kind: EnemyTypeId, folium: boolean): EnemyDef {
  if (!folium) return ENEMY_BY_ID[kind];
  const cached = FOLIUM_FORMS[kind];
  if (cached) return cached;
  const base = ENEMY_BY_ID[kind];
  const form: EnemyDef = {
    ...base,
    name: `Folium ${base.name}`,
    folium: true,
    hp: base.hp * 1.35,
    dmg: base.dmg * 1.15,
    scale: base.scale * 1.05,
    goldLoot: base.goldLoot * 1.5,
    foliumValue: base.foliumValue * 3,
    look: {
      ...base.look,
      scale: (base.look.scale ?? 1) * 1.05,
      primary: '#3f2c6e',
      secondary: '#2a1d47',
      accent: '#ffd76a',
      metal: '#c2a558',
      glow: '#ffcf5e',
      ...(base.look.capeColor ? { capeColor: '#3a2560' } : {}),
    },
  };
  FOLIUM_FORMS[kind] = form;
  return form;
}

export function bossForWave(waveIndex: number): BossKind {
  return BOSS_ORDER[waveIndex % BOSS_ORDER.length];
}

export interface WaveComposition {
  interval: number;
  weights: Partial<Record<EnemyKind, number>>;
}

export function waveComposition(waveIndex: number): WaveComposition {
  if (waveIndex <= 0) {
    return { interval: 1.62, weights: { skeleton: 0.52, raider: 0.27, archer: 0.11, armored: 0.1 } };
  }
  if (waveIndex === 1) {
    return { interval: 1.27, weights: { skeleton: 0.24, raider: 0.24, archer: 0.14, armored: 0.18, brute: 0.1, mage: 0.1 } };
  }
  if (waveIndex === 2) {
    return { interval: 0.98, weights: { skeleton: 0.06, raider: 0.18, archer: 0.14, armored: 0.2, brute: 0.14, mage: 0.12, elite: 0.16 } };
  }
  const cycle = waveIndex - 2;
  return {
    interval: Math.max(0.62, 0.92 - 0.05 * (cycle - 1)),
    weights: { raider: 0.1, armored: 0.18, archer: 0.12, brute: 0.18, mage: 0.14, elite: 0.28 },
  };
}

export function pickWeightedEnemy(weights: Partial<Record<EnemyKind, number>>, rng: () => number = Math.random): EnemyKind {
  const entries = Object.entries(weights) as [EnemyKind, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [kind, w] of entries) {
    r -= w;
    if (r <= 0) return kind;
  }
  return entries[entries.length - 1][0];
}

export function waveDisplayLabel(waveIndex: number): string {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  if (waveIndex < 3) return `Wave ${romans[waveIndex]} / III`;
  const cycle = waveIndex - 2;
  return `Overtime ${romans[Math.min(cycle - 1, romans.length - 1)]}`;
}

export function waveBannerTitle(waveIndex: number): string {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  if (waveIndex < 3) return `Wave ${romans[waveIndex]}`;
  return `Overtime ${romans[Math.min(waveIndex - 3, romans.length - 1)]}`;
}

export interface ScaledWave {
  hpFactor: number;
  dmgFactor: number;
  speedFactor: number;
}

export function waveScaling(waveIndex: number, prestige: number): ScaledWave {
  const main = Math.min(waveIndex, 2);
  const cycle = Math.max(0, waveIndex - 2);
  const hpFactor = (1 + 0.45 * main) * Math.pow(1.24, cycle) * (1 + 0.4 * prestige);
  const dmgFactor = (1 + 0.18 * main) * Math.pow(1.12, cycle) * (1 + 0.28 * prestige);
  const speedFactor = 1 + Math.min(0.2, 0.025 * prestige);
  return { hpFactor, dmgFactor, speedFactor };
}
