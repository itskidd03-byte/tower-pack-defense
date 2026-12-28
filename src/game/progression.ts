import type { BonusMap, MetaState, MissionDef, PlayerPower, SkillNodeDef, TroopPackType } from './types';
import { AUTO_SKILL_NODES, MISSION_SKILL_NODES, SKILL_BRANCH_BY_ID, SKILL_NODE_BY_ID, SKILL_NODES } from './data/skills';
import { missionIsComplete, missionProgress } from './data/missions';

export interface NodeStatus {
  owned: boolean;
  prereqsMet: boolean;
  missingPrereqs: string[];
  prestigeMet: boolean;
  missionDone: boolean;
  isAuto: boolean;
  autoReady: boolean;
  awaitingPrereqs: boolean;
  canBuy: boolean;
  affordable: boolean;
  costDiamonds: number;
  costFolium: number;
  secret: boolean;
}

export function getNodeStatus(node: SkillNodeDef, meta: MetaState, power?: PlayerPower): NodeStatus {
  const owned = Boolean(meta.skillNodes[node.id]);
  const missingPrereqs = node.requires.filter((r) => !meta.skillNodes[r]);
  const prereqsMet = missingPrereqs.length === 0;
  const prestigeMet = !node.requiresPrestige || meta.prestige >= node.requiresPrestige;
  const isAuto = Boolean(node.autoGrant || node.mission);
  const missionDone = !node.mission || missionIsComplete(meta, node.mission);
  const autoReady = !owned && isAuto && prereqsMet && prestigeMet && missionDone;
  const awaitingPrereqs = !owned && isAuto && !autoReady && missionDone && prestigeMet && !prereqsMet;
  const costDiamonds = owned ? 0 : node.costDiamonds;
  const costFolium = owned ? 0 : node.costFolium;
  const affordable = meta.diamonds >= costDiamonds && meta.folium >= costFolium;
  const canBuy = !owned && !isAuto && prereqsMet && prestigeMet && affordable;
  return {
    owned,
    prereqsMet,
    missingPrereqs,
    prestigeMet,
    missionDone,
    isAuto,
    autoReady,
    awaitingPrereqs,
    canBuy,
    affordable,
    costDiamonds,
    costFolium,
    secret: false,
  };
}

/**
 * Mission-gated and prestige-granted nodes unlock themselves as soon as their
 * requirements are met. Returns the new node map and the ids that unlocked.
 */
export function computeAutoUnlocks(meta: MetaState): { nodes: Record<string, true>; unlocked: string[] } {
  const nodes: Record<string, true> = { ...meta.skillNodes };
  const unlocked: string[] = [];
  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard++;
    for (const node of AUTO_SKILL_NODES) {
      if (nodes[node.id]) continue;
      if (node.requiresPrestige && meta.prestige < node.requiresPrestige) continue;
      if (!node.requires.every((r) => nodes[r])) continue;
      if (node.mission && !missionIsComplete(meta, node.mission)) continue;
      if (node.autoGrant || node.mission) {
        nodes[node.id] = true;
        unlocked.push(node.id);
        changed = true;
      }
    }
  }
  return { nodes, unlocked };
}

export interface ActiveMission {
  node: SkillNodeDef;
  mission: MissionDef;
  current: number;
  target: number;
  done: boolean;
  prereqsMet: boolean;
  measurable: boolean;
}

export interface ActiveMissionOptions {
  /** Leave out missions that are finished but blocked by a prerequisite oath. */
  hideBlocked?: boolean;
}

export function getActiveMissions(meta: MetaState, limit = 4, options: ActiveMissionOptions = {}): ActiveMission[] {
  const out: ActiveMission[] = [];
  for (const node of MISSION_SKILL_NODES) {
    if (!node.mission || meta.skillNodes[node.id]) continue;
    const prog = missionProgress(meta, node.mission);
    if (!prog) continue;
    const prereqsMet = node.requires.every((r) => meta.skillNodes[r]);
    if (options.hideBlocked && prog.done && !prereqsMet) continue;
    out.push({
      node,
      mission: prog.def,
      current: prog.current,
      target: prog.target,
      done: prog.done,
      prereqsMet,
      measurable: !prog.done && prereqsMet,
    });
  }
  // In-progress missions first, then closest to done. Finished missions that
  // wait on a prerequisite oath come last.
  out.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.prereqsMet !== b.prereqsMet) return a.prereqsMet ? -1 : 1;
    return b.current / b.target - a.current / a.target;
  });
  return out.slice(0, limit);
}

export function totalMissionProgress(meta: MetaState): { done: number; total: number } {
  let done = 0;
  for (const node of MISSION_SKILL_NODES) {
    if (meta.skillNodes[node.id]) done++;
  }
  return { done, total: MISSION_SKILL_NODES.length };
}

export function nodeBranchName(node: SkillNodeDef): string {
  return SKILL_BRANCH_BY_ID[node.branch]?.name ?? node.branch;
}

export function nodeBranchColor(node: SkillNodeDef): string {
  return SKILL_BRANCH_BY_ID[node.branch]?.color ?? '#e6b566';
}

export interface PrestigeRewardPreview {
  folium: number;
  diamonds: number;
  nextPrestige: number;
  relicPacksUnlocked: boolean;
  nextDiamondMult: number;
  nextFoliumMult: number;
  nextEnemyHpMult: number;
}

export function prestigeRewardPreview(meta: MetaState, power: PlayerPower): PrestigeRewardPreview {
  const p = meta.prestige;
  const b = power.bonuses;
  const baseFolium = 3 + Math.floor(p * 0.75);
  const baseDiamonds = 12 + 6 * p;
  const folium = Math.max(1, Math.round(baseFolium * (1 + b.prestigeRewardGain) * (1 + b.foliumGain + b.prestigeFoliumGain * p)));
  const diamonds = Math.max(1, Math.round(baseDiamonds * (1 + b.prestigeRewardGain) * (1 + b.diamondGain + b.prestigeDiamondGain * p) * (1 + 0.2 * p)));
  const np = p + 1;
  return {
    folium,
    diamonds,
    nextPrestige: np,
    relicPacksUnlocked: np >= 1,
    nextDiamondMult: (1 + b.diamondGain + b.prestigeDiamondGain * np) * (1 + 0.2 * np),
    nextFoliumMult: (1 + b.foliumGain + b.prestigeFoliumGain * np) * (1 + 0.15 * np),
    nextEnemyHpMult: 1 + 0.4 * np,
  };
}

export function effectLines(effects: BonusMap): { key: string; value: number }[] {
  return Object.entries(effects)
    .filter(([, v]) => typeof v === 'number' && v !== 0)
    .map(([key, value]) => ({ key, value: value as number }));
}

export const ALL_SKILL_NODE_IDS = SKILL_NODES.map((n) => n.id);
export const ALL_AUTO_NODE_IDS = AUTO_SKILL_NODES.map((n) => n.id);
export const SKILL_NODE_LOOKUP = SKILL_NODE_BY_ID;
export const PACK_UNLOCK_LABEL: Record<TroopPackType, string> = {
  basic: 'Basic Pack',
  advanced: 'Advanced Pack',
  magic: 'Magic Pack',
  elite: 'Elite Pack',
};
