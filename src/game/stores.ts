import { create } from 'zustand';
import type {
  MetaState,
  MissionPopup,
  PanelId,
  PrestigeResult,
  RevealState,
  RunHud,
  RunLedger,
  SpawnerHud,
  ToastItem,
  TroopPackType,
} from './types';

export function emptyLedger(): RunLedger {
  return {
    diamonds: 0,
    folium: 0,
    gold: 0,
    packs: 0,
    enemies: 0,
    bosses: 0,
    waves: 0,
    diamondBySource: {},
    foliumBySource: {},
    goldBySource: {},
  };
}

function emptySpawners(): Record<TroopPackType, SpawnerHud> {
  const make = (seconds: number, interval: number, unlocked = false): SpawnerHud => ({
    unlocked,
    seconds,
    interval,
    progress: unlocked ? 0 : 0,
  });
  return {
    basic: make(0, 15, true),
    advanced: make(0, 30, false),
    magic: make(0, 40, false),
    elite: make(0, 50, false),
  };
}

export function initialRunHud(): RunHud {
  return {
    active: false,
    waveLabel: 'Wave I / III',
    waveTime: 0,
    waveDuration: 60,
    intermission: false,
    finalPhase: false,
    bossName: '',
    bossTitle: '',
    bossHp: 0,
    bossMaxHp: 0,
    bossEnraged: false,
    townHp: 0,
    townMaxHp: 0,
    gold: 0,
    goldStartAllowance: 3,
    goldCarried: 0,
    enemyCount: 0,
    armyCount: 0,
    armyCap: 14,
    armyGroups: [],
    maxPacks: 4,
    packCounts: { basic: 0, advanced: 0, magic: 0, elite: 0 },
    totalPacks: 0,
    spawners: emptySpawners(),
    autoOpen: false,
    upgrades: { fortify: 0, drill: 0, rations: 0 },
    deals: [],
    refreshCount: 0,
    ledger: emptyLedger(),
    elapsed: 0,
    summary: null,
    banner: null,
    bossAbilityNotice: '',
  };
}

export const useRunStore = create<RunHud>()(() => initialRunHud());

interface UiStore {
  panel: PanelId | null;
  reveal: RevealState | null;
  toasts: ToastItem[];
  missionPopup: MissionPopup | null;
  prestigeResult: PrestigeResult | null;
  tutorialOpen: boolean;
  setTutorialOpen: (open: boolean) => void;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  openReveal: (reveal: RevealState) => void;
  closeReveal: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: number) => void;
  setMissionPopup: (popup: MissionPopup | null) => void;
  showPrestige: (result: PrestigeResult) => void;
  clearPrestige: () => void;
  resetUi: () => void;
}

let toastId = 1;
const toastTimers = new Map<number, number>();

export const useUiStore = create<UiStore>()((set, get) => ({
  panel: null,
  reveal: null,
  toasts: [],
  missionPopup: null,
  prestigeResult: null,
  tutorialOpen: false,
  setTutorialOpen: (tutorialOpen) => set({ tutorialOpen }),
  openPanel: (panel) => set({ panel }),
  closePanel: () => set({ panel: null }),
  openReveal: (reveal) => set({ reveal }),
  closeReveal: () => set({ reveal: null }),
  pushToast: (toast) => {
    const id = toastId++;
    const item: ToastItem = { ...toast, id };
    set((state) => ({ toasts: [...state.toasts.slice(-3), item] }));
    const timer = window.setTimeout(() => {
      toastTimers.delete(id);
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4600);
    toastTimers.set(id, timer);
  },
  dismissToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer) window.clearTimeout(timer);
    toastTimers.delete(id);
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
  setMissionPopup: (popup) => set({ missionPopup: popup }),
  showPrestige: (result) => set({ prestigeResult: result }),
  clearPrestige: () => set({ prestigeResult: null }),
  resetUi: () => {
    for (const timer of toastTimers.values()) window.clearTimeout(timer);
    toastTimers.clear();
    set({ panel: null, reveal: null, toasts: [], missionPopup: null, prestigeResult: null, tutorialOpen: false });
  },
}));

// The permanent-progress store lives in meta.ts (it owns saving). Re-export it here so UI code has one import for state.
export { useMetaStore } from './meta';

export function pushToast(toast: Omit<ToastItem, 'id'>): void {
  useUiStore.getState().pushToast(toast);
}

export function metaSummaryForDebug(meta: MetaState): string {
  return `${meta.diamonds.toFixed(1)} diamonds, ${meta.folium.toFixed(1)} folium, prestige ${meta.prestige}, nodes ${Object.keys(meta.skillNodes).length}`;
}
