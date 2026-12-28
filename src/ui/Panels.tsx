import { useMemo, useState, type CSSProperties } from 'react';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower, troopPackOdds } from '../game/derived';
import {
  ARMY_FULL_DIAMONDS,
  CARD_FOLIUM,
  PACK_DIAMONDS,
  RUN_UPGRADES,
} from '../game/data/shop';
import { ALL_TROOP_CARDS, TROOP_BY_ID } from '../game/data/troops';
import { PACK_META, RARITY_META, type PackType, type Rarity, type TroopPackType } from '../game/types';
import { game } from '../game/engine/instance';
import { PackArt } from './PackArt';
import { Panel } from './Panel';
import { Icon, roleIcon } from './Icon';

const PACK_SHELF: PackType[] = ['basic', 'advanced', 'magic', 'elite', 'relic'];

const LOCK_TEXT: Record<PackType, string> = {
  basic: '',
  advanced: 'Unlock at the Barracks Charter (Vanguard)',
  magic: 'Unlock at the Temple Charter (Arcana)',
  elite: 'Unlock at the Garrison Charter (Crown)',
  relic: 'Prestige once to awaken the Relic Vault',
};

function Stars({ rarity }: { rarity: Rarity }) {
  const rm = RARITY_META[rarity];
  const max = Math.max(4, rm.stars);
  return (
    <span className="stars" style={{ color: rm.color }} aria-label={`${rm.label} rarity`}>
      {'★'.repeat(rm.stars)}
      <span className="stars-off">{'★'.repeat(Math.max(0, max - rm.stars))}</span>
    </span>
  );
}

export function ShopPanel() { return null; }
export function ArmyPanel() { return null; }
