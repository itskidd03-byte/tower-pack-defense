import type { Rarity, Role, TroopAbility, TroopDef, TroopLook, TroopPackType, TroopStats } from '../types';
import { RARITY_META } from '../types';

const PACK_POWER: Record<TroopPackType, number> = {
  basic: 1,
  advanced: 1.28,
  magic: 1.58,
  elite: 1.92,
};

const ROLE_BASE: Record<Role, TroopStats> = {
  Warrior: { hp: 130, damage: 14, range: 1.85, attackSpeed: 1.05, moveSpeed: 4.15, armor: 0.08 },
  Tank: { hp: 265, damage: 8.5, range: 1.9, attackSpeed: 0.75, moveSpeed: 3.4, armor: 0.22 },
  Ranged: { hp: 78, damage: 12.5, range: 7.8, attackSpeed: 1.0, moveSpeed: 3.8, armor: 0.02 },
  Heavy: { hp: 210, damage: 31, range: 2.3, attackSpeed: 0.48, moveSpeed: 2.85, armor: 0.16, splashRadius: 1.7, splashPct: 0.45 },
};

interface TroopInput {
  id: string;
  name: string;
  title: string;
  role: Role;
  rarity: Rarity;
  pack: TroopPackType;
  ability?: TroopAbility;
  lore: string;
  look: TroopLook;
  stats?: Partial<TroopStats>;
  powerMult?: number;
  special?: boolean;
}

function makeTroop(input: TroopInput): TroopDef {
  const base = ROLE_BASE[input.role];
  const rarity = RARITY_META[input.rarity].weight;
  const tier = PACK_POWER[input.pack];
  const power = rarity * tier * (input.powerMult ?? 1);
  const round = (n: number) => Math.round(n * 10) / 10;
  const stats: TroopStats = {
    ...base,
    hp: Math.round(base.hp * power),
    damage: round(base.damage * power),
    attackSpeed: round(base.attackSpeed * (1 + (power - 1) * 0.14)),
    moveSpeed: round(base.moveSpeed * (1 + (power - 1) * 0.05)),
    range: round(base.range * (1 + (tier - 1) * 0.06)),
    armor: Math.min(0.6, Math.round((base.armor + (tier - 1) * 0.025) * 100) / 100),
    ...(base.splashRadius ? { splashRadius: base.splashRadius, splashPct: base.splashPct } : {}),
    ...(input.stats ?? {}),
  };
  if (input.ability?.type === 'burn' && !stats.burnDps) {
    stats.burnDps = round(stats.damage * 0.22);
    stats.burnDuration = stats.burnDuration ?? 3;
  }
  return {
    id: input.id,
    name: input.name,
    title: input.title,
    role: input.role,
    rarity: input.rarity,
    pack: input.pack,
    stats,
    ability: input.ability,
    lore: input.lore,
    look: input.look,
    special: input.special,
  };
}

export const TROOPS: TroopDef[] = [
  // ───────────────────────── BASIC PACK ─────────────────────────
  makeTroop({
    id: 'watchman',
    name: 'Watchman',
    title: 'The First Line',
    role: 'Warrior',
    rarity: 'common',
    pack: 'basic',
    lore: 'Every legend in Greyhaven began with a lantern, a blunt sword, and a stubborn refusal to run.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#3f6fa8', secondary: '#7c5a3a', accent: '#e0b15a',
      skin: '#e8b58d', hair: '#6b4428', metal: '#aeb8c4', head: 'bare', weapon: 'sword', offhand: 'round_shield',
    },
  }),
  makeTroop({
    id: 'bulwark',
    name: 'Bulwark',
    title: 'The Unbroken',
    role: 'Tank',
    rarity: 'common',
    pack: 'basic',
    lore: 'He has never taken a step backward. The cobblestones behind him are proof.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#58626f', secondary: '#8a6a42', accent: '#d7a85b',
      skin: '#c99772', hair: '#3b2b22', metal: '#9da7b3', head: 'kettle', weapon: 'mace', offhand: 'tower_shield',
    },
    stats: { armor: 0.25 },
    ability: { type: 'splash', name: 'Shield Sweep', description: 'Mace blows crash into nearby enemies for 30% damage.' },
  }),
  makeTroop({
    id: 'hedge_archer',
    name: 'Hedge Archer',
    title: 'Eyes of the Vale',
    role: 'Ranged',
    rarity: 'common',
    pack: 'basic',
    lore: 'Patient as moss, quiet as dusk, and always three paces ahead of trouble.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#4a704a', secondary: '#6d4c33', accent: '#d8b36a',
      skin: '#e0ad86', hair: '#4a3324', metal: '#9aa2a8', head: 'hood', weapon: 'bow', offhand: 'quiver',
    },
  }),
  makeTroop({
    id: 'stonehand',
    name: 'Stonehand',
    title: "The Quarry's Wrath",
    role: 'Heavy',
    rarity: 'uncommon',
    pack: 'basic',
    lore: 'He swung a miner’s mallet for thirty years. The enemies of Greyhaven are softer than granite.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#7f5a3d', secondary: '#5f4630', accent: '#c9a25a',
      skin: '#ca966c', hair: '#3a2b22', metal: '#8f969e', head: 'bare', weapon: 'maul', offhand: 'none',
    },
    stats: { splashRadius: 1.9, splashPct: 0.55 },
    ability: { type: 'splash', name: 'Earthshaker', description: 'Mallet strikes ripple outward, splashing 55% damage.' },
  }),
  makeTroop({
    id: 'knight_aspirant',
    name: 'Knight Aspirant',
    title: 'Oath in Bloom',
    role: 'Warrior',
    rarity: 'rare',
    pack: 'basic',
    lore: 'His shield is polished every dawn. He has not yet learned to be afraid.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#c2cad3', secondary: '#3a5d94', accent: '#e6b85d',
      skin: '#d9a883', hair: '#5a3a26', metal: '#c8d0da', head: 'plume', weapon: 'sword', offhand: 'kite_shield',
      cape: true, capeColor: '#31568c',
    },
    stats: { splashRadius: 1.5, splashPct: 0.35 },
    ability: { type: 'splash', name: 'Valiant Arc', description: 'Wide sword sweeps splash 35% damage to enemies nearby.' },
  }),
  makeTroop({
    id: 'sunward_squire',
    name: 'Sunward Squire',
    title: 'Bearer of Morning',
    role: 'Warrior',
    rarity: 'legendary',
    pack: 'basic',
    lore: 'When his blade rises, the dark remembers why it fears the dawn.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#f1d27a', secondary: '#8a5a2b', accent: '#fff0a8',
      skin: '#e6b48b', hair: '#c48b35', metal: '#f5c95a', head: 'plume', weapon: 'sun_sword', offhand: 'sun_shield',
      cape: true, capeColor: '#b4472e', halo: true, glow: '#ffcf5e',
    },
    ability: { type: 'burn', name: 'Solar Brand', description: 'Sun-forged cuts ignite enemies, burning them for 22% damage each second.' },
  }),

  // ───────────────────────── ADVANCED PACK ─────────────────────────
  makeTroop({
    id: 'crossbow_ranger',
    name: 'Crossbow Ranger',
    title: 'Steady Bolt',
    role: 'Ranged',
    rarity: 'common',
    pack: 'advanced',
    lore: 'No speeches, no ceremony. A bolt, a breath, and a mark that does not move.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#5f6b52', secondary: '#6d4a31', accent: '#d7b26a',
      skin: '#dfa97f', hair: '#3a2c22', metal: '#9ea6ad', head: 'hood', weapon: 'crossbow', offhand: 'quiver',
    },
    stats: { range: 8.4 },
  }),
  makeTroop({
    id: 'axe_reaver',
    name: 'Axe Reaver',
    title: 'Blood and Timber',
    role: 'Warrior',
    rarity: 'uncommon',
    pack: 'advanced',
    lore: 'The raiders of the north tell stories about the one who came back. They do not tell them to children.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#7a4a34', secondary: '#40342f', accent: '#cf5d42',
      skin: '#d49a6a', hair: '#2e211b', metal: '#8f959d', head: 'horned', weapon: 'dual_axe', offhand: 'none',
    },
    stats: { doubleChance: 0.3 },
    ability: { type: 'double', name: 'Rampage', description: 'Each swing has a 30% chance to strike again at once.' },
  }),
  makeTroop({
    id: 'siegebreaker',
    name: 'Siegebreaker',
    title: 'Gate Crasher',
    role: 'Heavy',
    rarity: 'uncommon',
    pack: 'advanced',
    lore: 'If the door is locked, Siegebreaker considers that a personal invitation.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#5b6472', secondary: '#834a3a', accent: '#d7a85b',
      skin: '#b98562', hair: '#2e2622', metal: '#909aa7', head: 'kettle', weapon: 'maul', offhand: 'none',
    },
    stats: { splashRadius: 2.0, splashPct: 0.6 },
    ability: { type: 'splash', name: 'Breach Force', description: 'Every hammer blow sends a shockwave for 60% damage.' },
  }),
  makeTroop({
    id: 'ironclad',
    name: 'Ironclad',
    title: 'The Iron Wall',
    role: 'Tank',
    rarity: 'rare',
    pack: 'advanced',
    lore: 'Under all that plate is a very calm person. Probably.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#737f8e', secondary: '#2f3e55', accent: '#e2b55e',
      skin: '#d1a07f', hair: '#4a3528', metal: '#a9b4c1', head: 'knight', weapon: 'mace', offhand: 'tower_shield',
      cape: true, capeColor: '#273b5a',
    },
    stats: { armor: 0.3, splashRadius: 1.35, splashPct: 0.3 },
    ability: { type: 'splash', name: 'Gate Ward', description: 'Shield counters rattle nearby enemies for 30% damage.' },
  }),
  makeTroop({
    id: 'crimson_duelist',
    name: 'Crimson Duelist',
    title: 'Scarlet Tempo',
    role: 'Warrior',
    rarity: 'rare',
    pack: 'advanced',
    lore: 'She fights like a dance step you were never taught. It usually ends poorly for you.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#9c2f3f', secondary: '#2d2430', accent: '#e8c26a',
      skin: '#e2ae85', hair: '#2b1e1e', metal: '#c8c9d2', head: 'plume', weapon: 'twin_sabers', offhand: 'none',
      cape: true, capeColor: '#6a1e2c',
    },
    stats: { attackSpeed: 1.55, damage: 0.8, doubleChance: 0.2 },
    powerMult: 1.0,
    ability: { type: 'double', name: 'Flourish', description: 'Blade dance grants two cuts at once 20% of the time.' },
  }),
  makeTroop({
    id: 'lion_vanguard',
    name: 'Lion Vanguard',
    title: 'Roar of Greyhaven',
    role: 'Tank',
    rarity: 'legendary',
    pack: 'advanced',
    lore: 'The lion on his shield has never roared. It has never needed to.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#d6a94a', secondary: '#7c2f2c', accent: '#ffe08a',
      skin: '#ca956c', hair: '#6e3f24', metal: '#e3b95b', head: 'lion', weapon: 'sword', offhand: 'lion_shield',
      cape: true, capeColor: '#8f2d2d', banner: true,
    },
    stats: { armor: 0.34, splashRadius: 1.8, splashPct: 0.45 },
    ability: { type: 'splash', name: 'Lion’s Roar', description: 'Every strike shakes the line, splashing 45% damage.' },
  }),

  // ───────────────────────── MAGIC PACK ─────────────────────────
  makeTroop({
    id: 'apprentice_mage',
    name: 'Apprentice Mage',
    title: 'Ember Student',
    role: 'Ranged',
    rarity: 'common',
    pack: 'magic',
    lore: 'The academy sent her out to practice. She has been practicing on monsters ever since.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#3e58a8', secondary: '#d9c48a', accent: '#ffd67a',
      skin: '#e9bd96', hair: '#6d4229', metal: '#d6b56a', head: 'wizard', weapon: 'staff', offhand: 'none', glow: '#ffcf70',
    },
    stats: { splashRadius: 1.45, splashPct: 0.35 },
    ability: { type: 'splash', name: 'Cinder Bolt', description: 'Fire bolts burst for 35% splash damage.' },
  }),
  makeTroop({
    id: 'moonblade',
    name: 'Moonblade',
    title: 'Silver Crescent',
    role: 'Warrior',
    rarity: 'uncommon',
    pack: 'magic',
    lore: 'Her sword was forged from a falling star. It still hums when the moon is full.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#2f3f7d', secondary: '#bcc8f2', accent: '#9edcff',
      skin: '#e4c3d0', hair: '#deddf4', metal: '#c6d7ef', head: 'circlet', weapon: 'sword', offhand: 'none',
      cape: true, capeColor: '#1e2b5c', glow: '#8fd4ff',
    },
    stats: { splashRadius: 1.8, splashPct: 0.5, range: 2.15 },
    ability: { type: 'splash', name: 'Moonlit Arc', description: 'Each cut trails starlight, splashing 50% damage.' },
  }),
  makeTroop({
    id: 'frost_acolyte',
    name: 'Frost Acolyte',
    title: "Winter's Hush",
    role: 'Ranged',
    rarity: 'uncommon',
    pack: 'magic',
    lore: 'She speaks softly. The air around her speaks even softer, mostly in frost.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#a8d4ee', secondary: '#3c6f9e', accent: '#e3f7ff',
      skin: '#ead4c9', hair: '#e5f4ff', metal: '#b7d4e8', head: 'hood', weapon: 'ice_staff', offhand: 'none',
      cape: true, capeColor: '#d8efff', glow: '#9fe4ff',
    },
    stats: { splashRadius: 1.4, splashPct: 0.2, slowPct: 0.38, slowDuration: 2.6 },
    ability: { type: 'slow', name: 'Frostbite', description: 'Ice shards slow enemies by 38% for 2.6 seconds.' },
  }),
  makeTroop({
    id: 'runic_golem',
    name: 'Runic Golem',
    title: 'The Standing Stone',
    role: 'Tank',
    rarity: 'rare',
    pack: 'magic',
    lore: 'The runes on its chest were carved by a forgotten king. They still remember their orders.',
    look: {
      archetype: 'golem', build: 'bulky', scale: 1.2, primary: '#6f7783', secondary: '#8e97a3', accent: '#55f0d0',
      skin: '#6f7783', hair: '#000000', metal: '#77808c', head: 'bare', weapon: 'none', offhand: 'none', glow: '#55f0d0',
    },
    stats: { armor: 0.32, splashRadius: 1.9, splashPct: 0.5 },
    ability: { type: 'splash', name: 'Rune Pulse', description: 'Stone fists release a rune pulse for 50% splash damage.' },
  }),
  makeTroop({
    id: 'storm_caller',
    name: 'Storm Caller',
    title: 'Voice of Thunder',
    role: 'Ranged',
    rarity: 'rare',
    pack: 'magic',
    lore: 'He does not pray for good weather. He negotiates.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#3f2a70', secondary: '#1f2347', accent: '#ffdd6e',
      skin: '#d8aa8e', hair: '#2b2145', metal: '#d2b257', head: 'hood', weapon: 'storm_staff', offhand: 'none',
      cape: true, capeColor: '#1d183e', glow: '#ffdc6a',
    },
    stats: { chainCount: 2, chainPct: 0.65 },
    ability: { type: 'chain', name: 'Chain Lightning', description: 'Bolts leap to 2 extra enemies for 65% damage.' },
  }),
  makeTroop({
    id: 'archmage_dawn',
    name: 'Archmage of Dawn',
    title: 'The Morning Star',
    role: 'Ranged',
    rarity: 'legendary',
    pack: 'magic',
    lore: 'He once ended a siege by simply asking the sun to rise a little earlier.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#f4ead0', secondary: '#d59a3a', accent: '#fff3b0',
      skin: '#e8bf98', hair: '#f1e4ce', metal: '#e4b35a', head: 'circlet', weapon: 'orb', offhand: 'none',
      cape: true, capeColor: '#f6e6bd', halo: true, glow: '#ffe28a',
    },
    stats: { splashRadius: 2.6, splashPct: 0.65, range: 9.2, attackSpeed: 0.9 },
    ability: { type: 'splash', name: 'Solar Flare', description: 'Every sun orb detonates for 65% splash damage in a wide ring.' },
  }),

  // ───────────────────────── ELITE PACK ─────────────────────────
  makeTroop({
    id: 'shadow_ranger',
    name: 'Shadow Ranger',
    title: 'Whisper in the Pines',
    role: 'Ranged',
    rarity: 'uncommon',
    pack: 'elite',
    lore: 'You will hear the arrow before you hear her. Usually.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#263238', secondary: '#3d2c3f', accent: '#9f7aea',
      skin: '#cfae95', hair: '#1d1a22', metal: '#6f6a87', head: 'hood', weapon: 'bow', offhand: 'quiver',
      cape: true, capeColor: '#1b222a', glow: '#9f7aea',
    },
    stats: { attackSpeed: 1.65, damage: 0.78, doubleChance: 0.35 },
    ability: { type: 'double', name: 'Twin Shot', description: 'Looses a second arrow instantly 35% of the time.' },
  }),
  makeTroop({
    id: 'paladin',
    name: 'Paladin',
    title: "Dawn's Shield",
    role: 'Warrior',
    rarity: 'rare',
    pack: 'elite',
    lore: 'Her hammer breaks the wicked. Her light mends everyone else.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#e8e1cf', secondary: '#d4a43e', accent: '#ffe58f',
      skin: '#d7aa86', hair: '#e6d7b2', metal: '#d9cfb6', head: 'paladin', weapon: 'hammer', offhand: 'kite_shield',
      cape: true, capeColor: '#efe7d0', halo: true, glow: '#ffe28a',
    },
    stats: { splashRadius: 1.6, splashPct: 0.35, healPct: 0.08, healInterval: 5, healRadius: 4.6 },
    ability: { type: 'heal', name: 'Dawnlight', description: 'Every 5 seconds, restores 8% health to nearby troops and splashes 35% damage.' },
  }),
  makeTroop({
    id: 'royal_guard',
    name: 'Royal Guard',
    title: 'Keeper of the Gate',
    role: 'Tank',
    rarity: 'rare',
    pack: 'elite',
    lore: 'The crown gave him a halberd and a gate. He has outlived three kings and never lost the gate.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#4c3474', secondary: '#d0a04a', accent: '#f1cf7a',
      skin: '#bf8f6c', hair: '#3c2a21', metal: '#c5963e', head: 'knight', weapon: 'halberd', offhand: 'tower_shield',
      cape: true, capeColor: '#2c1d48',
    },
    stats: { armor: 0.35, range: 2.35, splashRadius: 1.6, splashPct: 0.38 },
    ability: { type: 'splash', name: 'Gate Sweep', description: 'Halberd arcs carve nearby enemies for 38% splash damage.' },
  }),
  makeTroop({
    id: 'dragon_knight',
    name: 'Dragon Knight',
    title: 'Wyrmblooded',
    role: 'Heavy',
    rarity: 'rare',
    pack: 'elite',
    lore: 'He drank from the wyrm’s heart and has been warm ever since. The ground beneath him remembers.',
    look: {
      archetype: 'humanoid', build: 'bulky', primary: '#3b2b2e', secondary: '#a63a2c', accent: '#ff9a3d',
      skin: '#b98765', hair: '#1c1514', metal: '#6f6661', head: 'dragon', weapon: 'dragon_sword', offhand: 'none',
      cape: true, capeColor: '#5a1f1c', glow: '#ff7a2d',
    },
    stats: { splashRadius: 2.2, splashPct: 0.55 },
    ability: { type: 'burn', name: 'Wyrmfire', description: 'Dragon-steel cleaves splash 55% damage and set enemies alight.' },
  }),
  makeTroop({
    id: 'colossus',
    name: 'Colossus',
    title: 'The Walking Siege',
    role: 'Heavy',
    rarity: 'legendary',
    pack: 'elite',
    lore: 'When the Colossus takes the field, the battlefield rearranges itself around him.',
    look: {
      archetype: 'golem', build: 'bulky', scale: 1.42, primary: '#5d5a66', secondary: '#8b7b63', accent: '#ffb347',
      skin: '#5d5a66', hair: '#000000', metal: '#8f7d5d', head: 'bare', weapon: 'maul', offhand: 'none', glow: '#ff9d3c',
    },
    stats: { splashRadius: 2.7, splashPct: 0.7, armor: 0.3 },
    ability: { type: 'splash', name: 'Titan Quake', description: 'Hammer blows quake the earth for 70% splash damage in a huge ring.' },
  }),
  makeTroop({
    id: 'valkyrie',
    name: 'Celestial Valkyrie',
    title: 'Sword of the Sky',
    role: 'Ranged',
    rarity: 'legendary',
    pack: 'elite',
    lore: 'She chooses the worthy. Today, she has chosen the people behind these walls.',
    look: {
      archetype: 'humanoid', build: 'slim', scale: 1.06, primary: '#e9edf5', secondary: '#d4a43e', accent: '#fff2bd',
      skin: '#efc8a8', hair: '#f2d48a', metal: '#e9dcc0', head: 'valkyrie', weapon: 'halberd', offhand: 'none',
      wings: true, halo: true, cape: true, capeColor: '#dbe7ff', glow: '#ffe9a8',
    },
    stats: { chainCount: 2, chainPct: 0.64, attackSpeed: 1.08, range: 9.4 },
    ability: { type: 'chain', name: 'Skyfire Chain', description: 'Spears of light leap to 2 extra enemies for 64% damage.' },
  }),

  // ───────────────────────── OATHSWORN (SKILL TREE) ─────────────────────────
  makeTroop({
    id: 'wardancer',
    name: 'Wardancer',
    title: 'The Turning Tide',
    role: 'Ranged',
    rarity: 'rare',
    pack: 'advanced',
    special: true,
    lore: 'Her chakrams return to her hand. Her enemies rarely return to theirs.',
    look: {
      archetype: 'humanoid', build: 'slim', primary: '#2b6a66', secondary: '#d2a74a', accent: '#8ef5e1',
      skin: '#c58f6d', hair: '#1e2628', metal: '#d7b15a', head: 'circlet', weapon: 'chakram', offhand: 'none',
      cape: true, capeColor: '#174b48', glow: '#7ef0da',
    },
    stats: { chainCount: 1, chainPct: 0.5, attackSpeed: 1.28, range: 7.7 },
    ability: { type: 'chain', name: 'Ricochet', description: 'Chakrams bounce to 1 extra enemy for 50% damage.' },
  }),
  makeTroop({
    id: 'spellblade',
    name: 'Spellblade',
    title: 'Edge of the Arcane',
    role: 'Warrior',
    rarity: 'rare',
    pack: 'magic',
    special: true,
    lore: 'The academy taught him nine spells. He found the tenth in a sword fight.',
    look: {
      archetype: 'humanoid', build: 'normal', primary: '#4d2f87', secondary: '#d7b15a', accent: '#b89cff',
      skin: '#e0b391', hair: '#261c3a', metal: '#d4b566', head: 'circlet', weapon: 'sword', offhand: 'none',
      cape: true, capeColor: '#2f1d59', glow: '#b592ff',
    },
    stats: { range: 2.0, splashRadius: 1.9, splashPct: 0.5, slowPct: 0.2, slowDuration: 1.5 },
    ability: { type: 'splash', name: 'Runesplit Arc', description: 'Enchanted cuts splash 50% damage and briefly slow enemies.' },
  }),
  makeTroop({
    id: 'siege_titan',
    name: 'Siege Titan',
    title: 'Mountain Made War',
    role: 'Heavy',
    rarity: 'legendary',
    pack: 'elite',
    special: true,
    lore: 'The Garrison did not build a weapon. It built a mountain, then taught it to march.',
    look: {
      archetype: 'golem', build: 'bulky', scale: 1.55, primary: '#6b6154', secondary: '#4f4a45', accent: '#ffb24d',
      skin: '#6b6154', hair: '#000000', metal: '#8b8172', head: 'bare', weapon: 'maul', offhand: 'none', glow: '#ff9f43',
    },
    stats: { splashRadius: 2.8, splashPct: 0.75, slowPct: 0.25, slowDuration: 2.2, armor: 0.32 },
    ability: { type: 'splash', name: 'Titanfall', description: 'Crushing blows splash 75% damage and slow everything they touch.' },
  }),
];

/**
 * Folium form of a troop: the gilded 4% pull. It keeps the base card's role,
 * ability, and pack, and fights clearly harder.
 */
function makeFoliumVariant(base: TroopDef): TroopDef {
  const round = (n: number) => Math.round(n * 10) / 10;
  const stats: TroopStats = {
    ...base.stats,
    hp: Math.round(base.stats.hp * 1.5),
    damage: round(base.stats.damage * 1.4),
    attackSpeed: round(base.stats.attackSpeed * 1.12),
    moveSpeed: round(base.stats.moveSpeed * 1.05),
    range: round(base.stats.range * 1.06),
    armor: Math.min(0.65, Math.round((base.stats.armor + 0.05) * 100) / 100),
    ...(base.stats.burnDps ? { burnDps: round(base.stats.burnDps * 1.4) } : {}),
  };
  return {
    ...base,
    id: `${base.id}_folium`,
    name: `Folium ${base.name}`,
    rarity: 'folium',
    stats,
    foliumOf: base.id,
    lore: `A gilded echo of ${base.name}, grown brighter from a seed of Folium.`,
    look: {
      ...base.look,
      primary: '#3f2c6e',
      secondary: '#2a1d47',
      accent: '#ffd76a',
      metal: '#c2a558',
      glow: '#ffcf5e',
      ...(base.look.capeColor ? { capeColor: '#3a2560' } : {}),
    },
  };
}

export const FOLIUM_TROOPS: TroopDef[] = TROOPS.map(makeFoliumVariant);
export const FOLIUM_TROOP_BY_BASE: Record<string, TroopDef> = Object.fromEntries(
  FOLIUM_TROOPS.map((t) => [t.foliumOf ?? t.id, t]),
);
/** Every card the collection shows: base troops first, then their Folium forms. */
export const ALL_TROOP_CARDS: TroopDef[] = [...TROOPS, ...FOLIUM_TROOPS];

export const TROOP_BY_ID: Record<string, TroopDef> = Object.fromEntries(ALL_TROOP_CARDS.map((t) => [t.id, t]));

export const BASIC_TROOP_IDS = TROOPS.filter((t) => !t.special).map((t) => t.id);

export function troopUnlocked(def: TroopDef, unlockedTroops: string[]): boolean {
  return !def.special || unlockedTroops.includes(def.id);
}

export function describeTroopStats(stats: TroopStats) {
  return {
    dps: Math.round(stats.damage * stats.attackSpeed * 10) / 10,
  };
}
