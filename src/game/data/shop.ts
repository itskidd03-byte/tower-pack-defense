export interface RunUpgradeDef {
  id: 'fortify' | 'drill' | 'rations';
  name: string;
  icon: string;
  description: string;
  costs: number[];
}

export const RUN_UPGRADES: RunUpgradeDef[] = [
  {
    id: 'fortify',
    name: 'Fortify Walls',
    icon: 'castle',
    description: 'Repairs 60 town health and adds 60 maximum town health. Resets after the run.',
    costs: [3, 5, 8, 11, 15, 20],
  },
  {
    id: 'drill',
    name: 'Drill Formation',
    icon: 'swords',
    description: '+8% damage for every current and future troop this run.',
    costs: [4, 6, 9, 13, 18, 24, 31],
  },
  {
    id: 'rations',
    name: 'Hearty Rations',
    icon: 'heartpulse',
    description: '+7% troop health and heals all troops for 15% this run.',
    costs: [3, 5, 8, 11, 15, 20],
  },
];

export const RUN_UPGRADE_BY_ID: Record<string, RunUpgradeDef> = Object.fromEntries(RUN_UPGRADES.map((u) => [u.id, u]));
export const RUN_UPGRADE_REFRESH_COST = 1;

export const DUPLICATE_FOLIUM: Record<string, number> = {
  common: 3,
  uncommon: 6,
  rare: 12,
  legendary: 25,
};

export const ARMY_FULL_DIAMONDS: Record<string, number> = {
  common: 2,
  uncommon: 4,
  rare: 8,
  legendary: 15,
  folium: 25,
};

export const PACK_DIAMONDS: Record<'basic' | 'advanced' | 'magic' | 'elite', number> = {
  basic: 1,
  advanced: 2,
  magic: 3,
  elite: 4,
};

export const CARD_FOLIUM: Record<string, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  legendary: 4,
  folium: 6,
};
