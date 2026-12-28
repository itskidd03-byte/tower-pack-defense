import type { BonusMap, RelicCategory, RelicDef, Rarity } from '../types';

export const RELIC_CATEGORIES: Record<string, RelicCategory> = {
  warrior: {
    id: 'warrior', label: 'Warrior', icon: 'sword', color: '#e07a5f',
    resonance: { dmgWarrior: 0.15, asAll: 0.04 },
    resonanceText: '+15% Warrior damage, +4% attack speed',
  },
  tank: {
    id: 'tank', label: 'Tank', icon: 'shield', color: '#6c9ee8',
    resonance: { hpTank: 0.2, armorAll: 0.06 },
    resonanceText: '+20% Tank health, +6% troop armor',
  },
  ranged: {
    id: 'ranged', label: 'Ranged', icon: 'target', color: '#57b8f5',
    resonance: { asRanged: 0.15, rangeRanged: 0.06 },
    resonanceText: '+15% Ranged attack speed, +6% Ranged range',
  },
  heavy: {
    id: 'heavy', label: 'Heavy', icon: 'hammer', color: '#f08a58',
    resonance: { dmgHeavy: 0.15, splashBonus: 0.12 },
    resonanceText: '+15% Heavy damage, +12% splash damage',
  },
  pack: {
    id: 'pack', label: 'Pack', icon: 'package', color: '#e7a84b',
    resonance: { spawnAll: 0.12, rarityBonus: 0.05 },
    resonanceText: '+12% pack spawn speed, +5% rarity luck',
  },
  gold: {
    id: 'gold', label: 'Gold', icon: 'coins', color: '#f0c75e',
    resonance: { goldGain: 0.2 },
    resonanceText: '+20% gold earnings',
  },
  survival: {
    id: 'survival', label: 'Survival', icon: 'heartpulse', color: '#6fd3a8',
    resonance: { townHp: 0.15, townRegen: 0.4 },
    resonanceText: '+15% town health, +0.4 town repair per second',
  },
  boss: {
    id: 'boss', label: 'Boss', icon: 'skull', color: '#b56ad9',
    resonance: { bossDmg: 0.2 },
    resonanceText: '+20% damage to bosses',
  },
  damage: {
    id: 'damage', label: 'Damage', icon: 'crosshair', color: '#d95d5d',
    resonance: { dmgAll: 0.1, critChance: 0.05 },
    resonanceText: '+10% all damage, +5% critical chance',
  },
  prestige: {
    id: 'prestige', label: 'Prestige', icon: 'gem', color: '#cf8be8',
    resonance: { diamondGain: 0.1, foliumGain: 0.15 },
    resonanceText: '+10% diamonds, +15% Folium',
  },
};

export const RELIC_CATEGORY_LIST: RelicCategory[] = Object.values(RELIC_CATEGORIES);

export const RELIC_RESONANCE_THRESHOLD = 3;

interface RelicInput {
  id: string;
  name: string;
  rarity: Rarity;
  category: keyof typeof RELIC_CATEGORIES;
  icon: string;
  effects: BonusMap;
  lore: string;
}

function relic(input: RelicInput): RelicDef {
  return { ...input };
}

export const RELICS: RelicDef[] = [
  // Warrior
  relic({ id: 'wardens_edge', name: "Warden's Edge", rarity: 'common', category: 'warrior', icon: 'sword', effects: { dmgWarrior: 0.1 }, lore: 'A dull blade still remembers the hand that sharpened it.' }),
  relic({ id: 'oathkeepers_spurs', name: "Oathkeeper's Spurs", rarity: 'common', category: 'warrior', icon: 'footprints', effects: { moveSpeed: 0.08, dmgWarrior: 0.05 }, lore: 'Worn by a messenger who never arrived late to a battle.' }),
  relic({ id: 'banner_of_the_vanguard', name: 'Banner of the Vanguard', rarity: 'rare', category: 'warrior', icon: 'flag', effects: { dmgWarrior: 0.18, dmgAll: 0.06 }, lore: 'Tattered, but never dropped. The vanguard fights harder while it flies.' }),
  relic({ id: 'duelists_hourglass', name: "Duelist's Hourglass", rarity: 'rare', category: 'warrior', icon: 'hourglass', effects: { asAll: 0.06, dmgWarrior: 0.1 }, lore: 'The sand inside falls a little slower when someone is watching.' }),
  relic({ id: 'sword_saints_medal', name: "Sword-Saint's Medal", rarity: 'legendary', category: 'warrior', icon: 'medal', effects: { dmgWarrior: 0.25, critChance: 0.05 }, lore: 'Awarded only once. The sword-saint then retired, because there was nothing left to prove.' }),

  // Tank
  relic({ id: 'bulwark_sigil', name: 'Bulwark Sigil', rarity: 'common', category: 'tank', icon: 'shield', effects: { hpTank: 0.12 }, lore: 'A simple iron sigil. Heavy things tend to be simple.' }),
  relic({ id: 'thorned_aegis', name: 'Thorned Aegis', rarity: 'common', category: 'tank', icon: 'shieldcheck', effects: { armorAll: 0.06, townHp: 0.06 }, lore: 'The thorns are mostly ceremonial. Mostly.' }),
  relic({ id: 'unbroken_oath', name: 'Unbroken Oath', rarity: 'uncommon', category: 'tank', icon: 'lock', effects: { hpTank: 0.15, townDR: 0.04 }, lore: 'A promise carved into a shield rim. It has held for a hundred years.' }),
  relic({ id: 'bastion_heart', name: 'Bastion Heart', rarity: 'rare', category: 'tank', icon: 'heart', effects: { hpAll: 0.1, townHp: 0.12 }, lore: 'Still warm. The walls around it straighten a little.' }),
  relic({ id: 'golem_core', name: 'Golem Core', rarity: 'legendary', category: 'tank', icon: 'hexagon', effects: { hpTank: 0.25, townHp: 0.1, armorAll: 0.08 }, lore: 'The heart of a mountain guardian. It beats once every century.' }),

  // Ranged
  relic({ id: 'fletchers_loop', name: "Fletcher's Loop", rarity: 'common', category: 'ranged', icon: 'feather', effects: { asRanged: 0.1 }, lore: 'A leather thumb ring. Small, ordinary, and worth its weight in won battles.' }),
  relic({ id: 'hunters_eye', name: "Hunter's Eye", rarity: 'uncommon', category: 'ranged', icon: 'eye', effects: { critChance: 0.06, asRanged: 0.05 }, lore: 'A glass bead that shows where the arrow will land before it is loosed.' }),
  relic({ id: 'longbow_string', name: 'Longbow String', rarity: 'uncommon', category: 'ranged', icon: 'wind', effects: { rangeRanged: 0.12 }, lore: 'Braided from storm-fiber. It hums when the wind turns.' }),
  relic({ id: 'moonlit_arrow', name: 'Moonlit Arrow', rarity: 'rare', category: 'ranged', icon: 'moon', effects: { critChance: 0.05, asRanged: 0.1, dmgRanged: 0.08 }, lore: 'It always returns to the quiver by morning. It never returns alone.' }),
  relic({ id: 'stormfeather', name: 'Stormfeather', rarity: 'legendary', category: 'ranged', icon: 'zap', effects: { asRanged: 0.2, critChance: 0.1, dmgRanged: 0.12 }, lore: 'A single feather from a bird that flies above the thunder.' }),

  // Heavy
  relic({ id: 'quarrymans_belt', name: "Quarryman's Belt", rarity: 'common', category: 'heavy', icon: 'hammer', effects: { dmgHeavy: 0.12 }, lore: 'The buckle is a broken chain link. The belt has never broken.' }),
  relic({ id: 'siege_bell', name: 'Siege Bell', rarity: 'uncommon', category: 'heavy', icon: 'bell', effects: { splashBonus: 0.15 }, lore: 'Rung before every siege. The echo seems to linger inside heavy weapons.' }),
  relic({ id: 'titans_knuckle', name: "Titan's Knuckle", rarity: 'rare', category: 'heavy', icon: 'cuboid', effects: { dmgHeavy: 0.18 }, lore: 'The smallest bone of a creature the size of a hill.' }),
  relic({ id: 'anvil_of_the_deep', name: 'Anvil of the Deep', rarity: 'rare', category: 'heavy', icon: 'anvil', effects: { dmgHeavy: 0.12, splashBonus: 0.1 }, lore: 'A shard of the forge where the first war-hammers were made.' }),
  relic({ id: 'colossus_plate', name: 'Colossus Plate', rarity: 'legendary', category: 'heavy', icon: 'shield', effects: { dmgHeavy: 0.2, splashBonus: 0.2, hpAll: 0.08 }, lore: 'A single plate from armor built for something taller than the town gate.' }),

  // Pack
  relic({ id: 'lucky_die', name: 'Lucky Die', rarity: 'common', category: 'pack', icon: 'dices', effects: { rarityBonus: 0.06 }, lore: 'It has six sides and, somehow, seven good outcomes.' }),
  relic({ id: 'packmules_collar', name: "Packmule's Collar", rarity: 'uncommon', category: 'pack', icon: 'package', effects: { maxPacks: 2 }, lore: 'The mare that wore it could carry twice her weight without complaint.' }),
  relic({ id: 'stewards_key', name: "Steward's Key", rarity: 'rare', category: 'pack', icon: 'key', effects: { spawnAll: 0.15 }, lore: 'Opens the storerooms faster than the stewards can lock them.' }),
  relic({ id: 'astral_lens', name: 'Astral Lens', rarity: 'rare', category: 'pack', icon: 'orbit', effects: { rarityBonus: 0.1 }, lore: 'Look through it and the dullest card seems to shine a little brighter.' }),
  relic({ id: 'everfull_satchel', name: 'Everfull Satchel', rarity: 'legendary', category: 'pack', icon: 'archive', effects: { packDiamondBonus: 2, spawnAll: 0.12 }, lore: 'There is always one more pack inside. Nobody has found the bottom.' }),

  // Gold
  relic({ id: 'merchants_mark', name: "Merchant's Mark", rarity: 'common', category: 'gold', icon: 'coins', effects: { goldGain: 0.1 }, lore: 'A copper stamp that makes every coin feel slightly more welcome.' }),
  relic({ id: 'haggle_charm', name: 'Haggle Charm', rarity: 'common', category: 'gold', icon: 'scale', effects: { shopDiscount: 0.05, packDiscount: 0.03 }, lore: 'Merchants dislike looking at it. They cannot say exactly why.' }),
  relic({ id: 'gilded_chalice', name: 'Gilded Chalice', rarity: 'rare', category: 'gold', icon: 'trophy', effects: { goldGain: 0.25 }, lore: 'Drink from it and the next bargain always tips your way.' }),
  relic({ id: 'merchant_guild_seal', name: 'Merchant Guild Seal', rarity: 'rare', category: 'gold', icon: 'badgecheck', effects: { shopDiscount: 0.08, goldGain: 0.1 }, lore: 'The guild denies everything. The discount is very real.' }),
  relic({ id: 'merchant_princes_ring', name: "Merchant Prince's Ring", rarity: 'legendary', category: 'gold', icon: 'gem', effects: { goldGain: 0.3, goldStart: 2 }, lore: 'He bought the ring from himself for a fortune, then raised its value.' }),

  // Survival
  relic({ id: 'travelers_flask', name: "Traveler's Flask", rarity: 'common', category: 'survival', icon: 'flask', effects: { townHp: 0.08 }, lore: 'The water tastes of home. Defenders stand a little straighter after a sip.' }),
  relic({ id: 'bloodstone', name: 'Bloodstone', rarity: 'uncommon', category: 'survival', icon: 'heartpulse', effects: { troopRegen: 0.005 }, lore: 'A red stone that beats in time with the army’s marching.' }),
  relic({ id: 'stoneheart_idol', name: 'Stoneheart Idol', rarity: 'rare', category: 'survival', icon: 'landmark', effects: { townHp: 0.2 }, lore: 'Greyhaven was built around this idol. Or perhaps it was built around the town.' }),
  relic({ id: 'banner_of_dawn', name: 'Banner of Dawn', rarity: 'rare', category: 'survival', icon: 'flag', effects: { startGuards: 2 }, lore: 'Two volunteers always appear beneath it at first light.' }),
  relic({ id: 'gravetenders_lantern', name: "Gravetender's Lantern", rarity: 'legendary', category: 'survival', icon: 'flame', effects: { townHp: 0.2, relicPower: 0.15, townRegen: 0.5 }, lore: 'Its pale flame honors the fallen and strengthens every oath they left behind.' }),

  // Boss
  relic({ id: 'giants_tooth', name: "Giant's Tooth", rarity: 'common', category: 'boss', icon: 'skull', effects: { bossDmg: 0.12 }, lore: 'Strung on a leather cord. It still looks slightly surprised.' }),
  relic({ id: 'warlords_skull', name: "Warlord's Skull", rarity: 'uncommon', category: 'boss', icon: 'skull', effects: { bossRewardBonus: 0.15 }, lore: 'The jaw is missing. It was traded for something more valuable.' }),
  relic({ id: 'slayers_oath', name: "Slayer's Oath", rarity: 'rare', category: 'boss', icon: 'sword', effects: { bossDmg: 0.18 }, lore: 'A vow written on the inside of a shield. Only the bearer reads it.' }),
  relic({ id: 'trophy_of_the_nine', name: 'Trophy of the Nine', rarity: 'rare', category: 'boss', icon: 'trophy', effects: { bossRewardBonus: 0.2, goldGain: 0.1 }, lore: 'Nine tokens from nine great beasts. Collectors pay well for the story.' }),
  relic({ id: 'hollow_crown', name: 'Hollow Crown', rarity: 'legendary', category: 'boss', icon: 'crown', effects: { bossDmg: 0.3, bossRewardBonus: 0.3 }, lore: 'Worn by a king who lost his kingdom, and by every champion who took it back.' }),

  // Damage
  relic({ id: 'sharpening_stone', name: 'Sharpening Stone', rarity: 'common', category: 'damage', icon: 'triangle', effects: { critChance: 0.03 }, lore: 'A whetstone worn smooth by generations of careful hands.' }),
  relic({ id: 'haste_rune', name: 'Haste Rune', rarity: 'uncommon', category: 'damage', icon: 'zap', effects: { asAll: 0.05 }, lore: 'The rune is always slightly ahead of where you last saw it.' }),
  relic({ id: 'nightglass_dagger', name: 'Nightglass Dagger', rarity: 'uncommon', category: 'damage', icon: 'sword', effects: { critDamage: 0.12 }, lore: 'Forged from volcanic glass that cooled under a new moon.' }),
  relic({ id: 'executioners_edge', name: "Executioner's Edge", rarity: 'rare', category: 'damage', icon: 'axe', effects: { critDamage: 0.25 }, lore: 'It has ended more arguments than any royal decree.' }),
  relic({ id: 'crown_of_the_fallen_king', name: 'Crown of the Fallen King', rarity: 'legendary', category: 'damage', icon: 'crown', effects: { dmgAll: 0.12, bossDmg: 0.15 }, lore: 'He fell defending the last gate. His crown still remembers how to fight.' }),

  // Prestige
  relic({ id: 'ashen_coin', name: 'Ashen Coin', rarity: 'common', category: 'prestige', icon: 'coins', effects: { foliumGain: 0.05 }, lore: 'The graveyard accepts it as payment. Nobody knows who it pays.' }),
  relic({ id: 'gravebloom', name: 'Gravebloom', rarity: 'uncommon', category: 'prestige', icon: 'flower2', effects: { foliumGain: 0.08, diamondGain: 0.05 }, lore: 'A pale flower that opens only on nights when the grave is remembered.' }),
  relic({ id: 'diamond_octahedron', name: 'Diamond Octahedron', rarity: 'rare', category: 'prestige', icon: 'gem', effects: { diamondGain: 0.15 }, lore: 'A perfect crystal. It splits light, and sometimes profits, into more of itself.' }),
  relic({ id: 'ember_of_the_first_oath', name: 'Ember of the First Oath', rarity: 'legendary', category: 'prestige', icon: 'flame', effects: { foliumGain: 0.15, prestigeRewardGain: 0.1 }, lore: 'The first oath ever sworn over the graveyard still burns here.' }),
  relic({ id: 'soulbinding_pact', name: 'Soulbinding Pact', rarity: 'legendary', category: 'prestige', icon: 'scrolltext', effects: { diamondGain: 0.25, foliumGain: 0.2 }, lore: 'Signed in ash, sealed in diamond. Every new life pays its debt with interest.' }),
];

export const RELIC_BY_ID: Record<string, RelicDef> = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const RELIC_RARITY_WEIGHT_INDEX: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  legendary: 3,
  folium: 4,
};
