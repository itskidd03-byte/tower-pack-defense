import {
  useCallback, useEffect, useMemo, useRef, useState,
  type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactElement,
} from 'react';
import { useMetaStore } from '../game/stores';
import { computePower } from '../game/derived';
import {
  getActiveMissions, getNodeStatus, totalMissionProgress, type ActiveMission, type NodeStatus,
} from '../game/progression';
import {
  SKILL_BRANCHES, SKILL_BRANCH_BY_ID, SKILL_EDGES, SKILL_NODE_BY_ID, SKILL_NODES, SKILL_TOTAL,
  branchAnchor, branchClusterCenter,
} from '../game/data/skills';
import { MISSION_BY_ID, missionProgress } from '../game/data/missions';
import { TROOP_BY_ID } from '../game/data/troops';
import {
  BONUS_INFO, PACK_META, formatBonusLine,
  type BonusKey, type SkillBranchDef, type SkillNodeDef,
} from '../game/types';
import { game } from '../game/engine/instance';
import { Panel } from './Panel';
import { Icon } from './Icon';

interface View {
  x: number;
  y: number;
  z: number;
}

const MIN_Z = 0.17;
const MAX_Z = 1.65;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function statusLabel(node: SkillNodeDef, st: NodeStatus): string {
  if (st.owned) return 'Oath sworn';
  if (st.autoReady) return 'Requirements met — claim this oath';
  if (st.isAuto) {
    if (!st.prestigeMet) return `Requires Prestige ${node.requiresPrestige}`;
    if (!st.missionDone) return 'Mission in progress';
    return 'Awaiting prerequisite oath';
  }
  if (!st.prereqsMet) return 'Prerequisite missing';
  if (!st.prestigeMet) return `Requires Prestige ${node.requiresPrestige}`;
  if (!st.affordable) return 'Not enough currency';
  return 'Ready to swear';
}

export function SkillTreePanel() {
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const ownedCount = Object.keys(meta.skillNodes).length;
  const missionStats = useMemo(() => totalMissionProgress(meta), [meta]);
  const activeMissions = useMemo(() => getActiveMissions(meta, 5), [meta]);

  const statuses = useMemo(() => {
    const map: Record<string, NodeStatus> = {};
    for (const n of SKILL_NODES) map[n.id] = getNodeStatus(n, meta, power);
    return map;
  }, [meta, power]);

  const branchStats = useMemo(() => {
    const stats: Record<string, { owned: number; total: number; ready: number }> = {};
    for (const b of SKILL_BRANCHES) stats[b.id] = { owned: 0, total: 0, ready: 0 };
    for (const n of SKILL_NODES) {
      const s = stats[n.branch];
      const st = statuses[n.id];
      if (!s || !st) continue;
      s.total += 1;
      if (st.owned) s.owned += 1;
      else if (st.canBuy || st.autoReady) s.ready += 1;
    }
    return stats;
  }, [statuses]);

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (meta.skillNodes['basic:1:1']) return null;
    if (SKILL_NODE_BY_ID['basic:1:1']) return 'basic:1:1';
    return null;
  });

  const selectedNode = selectedId ? SKILL_NODE_BY_ID[selectedId] ?? null : null;
  const selectedStatus = selectedId ? statuses[selectedId] ?? null : null;
  const activeBranchId = selectedNode?.branch ?? null;

  // ── Pan / zoom state ──────────────────────────────────────────────────────
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, z: 0.4 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const readyFitRef = useRef(false);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  const pinch = useRef<{ dist: number; view: View; wx: number; wy: number; left: number; top: number } | null>(null);
  const suppressClick = useRef(false);

  const beginPinch = (): void => {
    const pts = [...pointers.current.values()];
    const vp = viewportRef.current;
    if (pts.length < 2 || !vp) return;
    const rect = vp.getBoundingClientRect();
    const a = pts[0];
    const b = pts[1];
    const midX = (a.x + b.x) / 2 - rect.left;
    const midY = (a.y + b.y) / 2 - rect.top;
    const v = viewRef.current;
    pinch.current = {
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      view: { ...v },
      wx: (midX - v.x) / v.z,
      wy: (midY - v.y) / v.z,
      left: rect.left,
      top: rect.top,
    };
  };

  const fitView = useCallback((): void => {
    const vp = viewportRef.current;
    if (!vp) return;
    const w = vp.clientWidth;
    const h = vp.clientHeight;
    if (w < 20 || h < 20) return;
    const z = clamp(Math.min(w / 1840, h / 1840), MIN_Z, 0.95);
    setView({ x: w / 2, y: h / 2, z });
  }, []);

  const zoomBy = useCallback((factor: number): void => {
    const vp = viewportRef.current;
    if (!vp) return;
    const w = vp.clientWidth;
    const h = vp.clientHeight;
    setView((v) => {
      const nz = clamp(v.z * factor, MIN_Z, MAX_Z);
      const k = nz / v.z;
      return { x: w / 2 - (w / 2 - v.x) * k, y: h / 2 - (h / 2 - v.y) * k, z: nz };
    });
  }, []);

  const focusBranch = useCallback((branch: SkillBranchDef): void => {
    const vp = viewportRef.current;
    if (!vp) return;
    const w = vp.clientWidth;
    const h = vp.clientHeight;
    if (w < 20 || h < 20) return;
    const c = branchClusterCenter(branch.index);
    const z = clamp(w / 780, 0.48, 0.72);
    setView({ x: w / 2 - c.x * z, y: h / 2 - c.y * z, z });
  }, []);

  const selectNode = useCallback((id: string): void => {
    if (suppressClick.current) return;
    setSelectedId(id);
  }, []);

  // First layout: fit the whole tree into the viewport.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const apply = (w: number, h: number): void => {
      if (w < 20 || h < 20) return;
      setSize({ w, h });
      if (!readyFitRef.current) {
        readyFitRef.current = true;
        const z = clamp(Math.min(w / 1840, h / 1840), MIN_Z, 0.95);
        setView({ x: w / 2, y: h / 2, z });
      }
    };
    const ro = new ResizeObserver(() => apply(vp.clientWidth, vp.clientHeight));
    ro.observe(vp);
    const rect = vp.getBoundingClientRect();
    apply(rect.width, rect.height);
    return () => ro.disconnect();
  }, []);

  // Wheel zoom around the cursor. Native listener so preventDefault works.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const v = viewRef.current;
      const factor = Math.exp(-e.deltaY * 0.0013);
      const nz = clamp(v.z * factor, MIN_Z, MAX_Z);
      const wx = (cx - v.x) / v.z;
      const wy = (cy - v.y) / v.z;
      setView({ x: cx - wx * nz, y: cy - wy * nz, z: nz });
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  // Global pointer tracking so drags and pinches keep working outside the viewport.
  useEffect(() => {
    const onMove = (e: PointerEvent): void => {
      if (!pointers.current.has(e.pointerId)) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size >= 2) {
        if (!pinch.current) beginPinch();
        const p = pinch.current;
        if (!p) return;
        const pts = [...pointers.current.values()].slice(0, 2);
        const distNow = Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        const midX = (pts[0].x + pts[1].x) / 2 - p.left;
        const midY = (pts[0].y + pts[1].y) / 2 - p.top;
        const nz = clamp(p.view.z * (distNow / p.dist), MIN_Z, MAX_Z);
        setView({ x: midX - p.wx * nz, y: midY - p.wy * nz, z: nz });
        if (drag.current) drag.current.moved = true;
        suppressClick.current = true;
        return;
      }
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && dx * dx + dy * dy > 25) {
        d.moved = true;
        suppressClick.current = true;
      }
      if (d.moved) setView({ x: d.view.x + dx, y: d.view.y + dy, z: d.view.z });
    };
    const onUp = (e: PointerEvent): void => {
      if (!pointers.current.has(e.pointerId)) return;
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) pinch.current = null;
      if (pointers.current.size === 1) {
        const rest = [...pointers.current.values()][0];
        drag.current = { x: rest.x, y: rest.y, view: { ...viewRef.current }, moved: true };
        suppressClick.current = true;
      }
      if (pointers.current.size === 0) {
        drag.current = null;
        window.setTimeout(() => { suppressClick.current = false; }, 70);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // beginPinch only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    suppressClick.current = false;
    if (pointers.current.size === 1) {
      drag.current = { x: e.clientX, y: e.clientY, view: { ...viewRef.current }, moved: false };
      pinch.current = null;
    } else {
      beginPinch();
      if (drag.current) drag.current.moved = true;
    }
  };

  const onBackgroundClick = (): void => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setSelectedId(null);
  };

  // ── Memoised map content ──────────────────────────────────────────────────
  const nodeElements = useMemo(() => {
    return SKILL_NODES.map((node) => {
      const st = statuses[node.id];
      const branch = SKILL_BRANCH_BY_ID[node.branch];
      if (!st || !branch) return null;
      let stateClass = 'locked';
      if (st.owned) stateClass = 'owned';
      else if (st.canBuy) stateClass = 'canbuy';
      else if (st.autoReady) stateClass = 'autoready';
      else if (st.isAuto) stateClass = st.prestigeMet ? 'mission' : 'locked';
      else if (st.prereqsMet && st.prestigeMet) stateClass = 'short';
      const selected = node.id === selectedId;
      const label = `${node.name} — ${statusLabel(node, st)}`;
      return (
        <button
          key={node.id}
          type="button"
          className={`skill-node ${stateClass} ${selected ? 'selected' : ''} ${st.isAuto ? 'auto' : ''}`}
          style={{ left: node.x, top: node.y, '--bc': branch.color } as CSSProperties}
          aria-label={label}
          title={label}
          onClick={(e) => {
            e.stopPropagation();
            selectNode(node.id);
          }}
        >
          <Icon name={node.icon} size={20} strokeWidth={1.9} />
          {node.mission && <i className="node-mark" />}
          {node.autoGrant && !st.owned && <i className="node-mark prestige" />}
        </button>
      );
    });
  }, [statuses, selectedId, selectNode]);

  const edgeElements = useMemo(() => {
    return SKILL_EDGES.map((e, i) => {
      const from = SKILL_NODE_BY_ID[e.from];
      const to = SKILL_NODE_BY_ID[e.to];
      if (!from || !to) return null;
      const fromOwned = Boolean(meta.skillNodes[e.from]);
      const toOwned = Boolean(meta.skillNodes[e.to]);
      const branch = SKILL_BRANCH_BY_ID[to.branch];
      const cls = toOwned ? 'on' : fromOwned ? 'open' : 'dim';
      return (
        <line
          key={`${e.from}-${e.to}-${i}`}
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          className={`tree-edge ${cls} ${e.cross ? 'cross' : ''}`}
          stroke={branch?.color ?? '#e6b566'}
        />
      );
    });
    // statuses changes whenever skillNodes changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statuses, meta.skillNodes]);

  const labels = useMemo(() => {
    if (size.w < 20 || size.h < 20) return null;
    if (size.w < 640 && view.z < 0.34) return null;
    return SKILL_BRANCHES.map((b) => {
      const anchor = branchAnchor(b.index);
      const sx = view.x + anchor.x * view.z;
      const sy = view.y + anchor.y * view.z;
      if (sx < -80 || sx > size.w + 80 || sy < -26 || sy > size.h + 26) return null;
      const s = branchStats[b.id];
      const active = activeBranchId === b.id;
      return (
        <button
          key={b.id}
          type="button"
          className={`branch-label ${active ? 'active' : ''}`}
          style={{ left: sx, top: sy, '--bc': b.color } as CSSProperties}
          onClick={(e) => {
            e.stopPropagation();
            focusBranch(b);
          }}
          title={`${b.name}: ${b.description} (${s?.owned ?? 0}/${s?.total ?? 0} sworn)`}
        >
          <Icon name={b.icon} size={11} />
          <span>{b.short}</span>
          <em>{s?.owned ?? 0}/{s?.total ?? 0}</em>
          {(s?.ready ?? 0) > 0 && <i className="bl-dot" />}
        </button>
      );
    });
  }, [view, size, branchStats, activeBranchId, focusBranch]);

  // ── Inspector pieces ──────────────────────────────────────────────────────
  const renderMissionBlock = (node: SkillNodeDef): ReactElement | null => {
    if (!node.mission) return null;
    const mission = MISSION_BY_ID[node.mission];
    const prog = missionProgress(meta, node.mission);
    if (!mission || !prog) return null;
    const pct = Math.max(0, Math.min(100, (prog.current / prog.target) * 100));
    return (
      <div className={`insp-mission ${prog.done ? 'done' : ''}`}>
        <div className="insp-mission-head">
          <span><Icon name={prog.done ? 'check' : 'scrolltext'} size={13} /> Mission oath</span>
          <em>{prog.current}/{prog.target}</em>
        </div>
        <b>{mission.name}</b>
        <p>{mission.description}</p>
        <div className="bar insp-bar"><span style={{ width: `${pct}%` }} /></div>
        <div className="insp-mission-reward">
          <Icon name="trophy" size={12} /> Permanent reward: <b>{mission.rewardText}</b>
        </div>
        {!prog.done && <div className="insp-mission-note">This oath swears itself the moment the mission is complete.</div>}
      </div>
    );
  };

  const renderInspector = (): ReactElement => {
    if (!selectedNode || !selectedStatus) {
      return (
        <>
          <div className="insp-head">
            <span className="insp-icon neutral"><Icon name="bookopen" size={22} /></span>
            <div className="insp-title">
              <div className="insp-branch">How the tree works</div>
              <h3>Choose an oath</h3>
            </div>
          </div>
          <p className="insp-desc">
            Drag to pan. Scroll or pinch to zoom. Tap any node to inspect it. Oaths bought with Folium, mission oaths, and
            Prestige oaths stay with you. Oaths bought with diamonds reset when you Prestige, and so do your diamonds.
          </p>
          <div className="insp-overview">
            <span><em>Oaths sworn</em><b>{ownedCount}/{SKILL_TOTAL}</b></span>
            <span><em>Missions</em><b>{missionStats.done}/{missionStats.total}</b></span>
            <span><em>Starting gold</em><b>{power.startGoldAllowance}</b></span>
            <span><em>Army cap</em><b>{power.armyCap}</b></span>
            <span><em>Town health</em><b>{power.townMaxHp}</b></span>
            <span><em>Relic slots</em><b>{power.relicSlots}</b></span>
          </div>
          <div className="insp-section-title"><Icon name="scrolltext" size={13} /> Active mission oaths</div>
          {activeMissions.length === 0 ? (
            <div className="empty-note small">All mission oaths are sworn. Continue down the branches.</div>
          ) : (
            <div className="insp-mission-list">
              {activeMissions.map((m: ActiveMission) => {
                const pct = Math.max(0, Math.min(100, (m.current / m.target) * 100));
                return (
                  <button
                    key={m.node.id}
                    type="button"
                    className={`insp-mission-item ${m.done ? 'done' : ''}`}
                    onClick={() => setSelectedId(m.node.id)}
                  >
                    <div className="imi-top">
                      <b>{m.mission.name}</b>
                      <em>{m.current}/{m.target}</em>
                    </div>
                    <div className="imi-desc">{m.mission.description}</div>
                    <div className="bar"><span style={{ width: `${pct}%` }} /></div>
                    <div className="imi-reward">{m.done ? (m.prereqsMet ? 'Ready — tap to claim' : 'Awaiting prerequisite oath') : m.mission.rewardText}</div>
                  </button>
                );
              })}
            </div>
          )}
          <div className="insp-tip"><Icon name="info" size={13} /> New branches open as you swear deeper oaths. Mission and Prestige oaths unlock by themselves.</div>
        </>
      );
    }

    const node = selectedNode;
    const st = selectedStatus;
    const branch = SKILL_BRANCH_BY_ID[node.branch];
    const effectKeys = Object.keys(node.effects) as BonusKey[];
    const troopDef = node.unlockTroop ? TROOP_BY_ID[node.unlockTroop] : null;
    let actionLabel: string;
    let actionDisabled = false;
    let claimMode = false;
    if (st.owned) {
      actionLabel = 'Oath sworn';
      actionDisabled = true;
    } else if (st.isAuto) {
      claimMode = true;
      if (st.autoReady) actionLabel = 'Claim Oath';
      else {
        actionDisabled = true;
        actionLabel = !st.prestigeMet
          ? `Requires Prestige ${node.requiresPrestige}`
          : !st.missionDone
            ? 'Complete the mission to unlock'
            : 'Awaiting prerequisite oath';
      }
    } else if (!st.prereqsMet) {
      actionDisabled = true;
      actionLabel = 'Prerequisites missing';
    } else if (!st.prestigeMet) {
      actionDisabled = true;
      actionLabel = `Requires Prestige ${node.requiresPrestige}`;
    } else if (!st.affordable) {
      actionDisabled = true;
      actionLabel = 'Not enough currency';
    } else {
      actionLabel = `Swear Oath${node.costFolium > 0 ? '' : ` · ${node.costDiamonds} ◆`}`;
    }

    return (
      <>
        <div className="insp-head">
          <span className="insp-icon" style={{ '--bc': branch?.color ?? '#e6b566' } as CSSProperties}>
            <Icon name={node.icon} size={22} />
          </span>
          <div className="insp-title">
            <div className="insp-branch" style={{ color: branch?.color }}>{branch?.name} · Tier {node.tier + 1}</div>
            <h3>{node.name}</h3>
          </div>
          <button type="button" className="insp-close" onClick={() => setSelectedId(null)} aria-label="Close oath details">
            <Icon name="x" size={16} />
          </button>
        </div>
        <span className={`insp-state ${st.owned ? 'owned' : st.canBuy || st.autoReady ? 'ready' : 'locked'}`}>
          {st.owned ? <Icon name="check" size={12} /> : st.canBuy || st.autoReady ? <Icon name="sparkles" size={12} /> : <Icon name="lock" size={12} />}
          {statusLabel(node, st)}
        </span>
        <p className="insp-desc">{node.description}</p>

        {effectKeys.length > 0 && (
          <div className="insp-effects">
            {effectKeys.map((key) => {
              const info = BONUS_INFO[key];
              return (
                <div key={key} className="insp-effect">
                  <Icon name="sparkles" size={12} />
                  <span>{formatBonusLine(key, node.effects[key] ?? 0)}</span>
                  {info && <em>{info.label}</em>}
                </div>
              );
            })}
          </div>
        )}

        {(node.unlockPack || node.unlockStructure || troopDef) && (
          <div className="insp-unlocks">
            {node.unlockPack && (
              <div className="unlock-line">
                <Icon name="landmark" size={15} />
                <span>Builds the <b>{PACK_META[node.unlockPack].spawner}</b> and unlocks <b>{PACK_META[node.unlockPack].label}s</b> in the Guild Market. It tosses one every {PACK_META[node.unlockPack].baseInterval}s (before speed upgrades).</span>
              </div>
            )}
            {troopDef && (
              <div className="unlock-line">
                <Icon name="swords" size={15} />
                <span>Adds <b>{troopDef.name}</b> ({troopDef.rarity}, {troopDef.role}) to the {PACK_META[troopDef.pack].label} pool.</span>
              </div>
            )}
            {node.unlockStructure && !node.unlockPack && (
              <div className="unlock-line"><Icon name="castle" size={15} /><span>Unlocks structure: <b>{node.unlockStructure}</b>.</span></div>
            )}
          </div>
        )}

        {renderMissionBlock(node)}

        {(node.requiresPrestige ?? 0) > 0 && (
          <div className={`insp-req-line ${st.prestigeMet ? 'ok' : 'missing'}`}>
            <Icon name={st.prestigeMet ? 'check' : 'lock'} size={13} />
            Prestige {node.requiresPrestige} {st.prestigeMet ? 'reached' : 'required'} <em>(you are Prestige {meta.prestige})</em>
          </div>
        )}

        <div className="insp-section-title"><Icon name="link" size={13} /> Prerequisites</div>
        {node.requires.length === 0 ? (
          <div className="insp-prereq-none">Root oath — no prerequisite.</div>
        ) : (
          <div className="insp-prereqs">
            {node.requires.map((reqId) => {
              const req = SKILL_NODE_BY_ID[reqId];
              if (!req) return null;
              const reqOwned = Boolean(meta.skillNodes[reqId]);
              return (
                <button
                  key={reqId}
                  type="button"
                  className={`insp-prereq ${reqOwned ? 'ok' : 'missing'}`}
                  onClick={() => setSelectedId(reqId)}
                  title="Click to inspect this prerequisite"
                >
                  <Icon name={reqOwned ? 'check' : 'lock'} size={12} />
                  <span>{req.name}</span>
                  <em>{SKILL_BRANCH_BY_ID[req.branch]?.short}</em>
                </button>
              );
            })}
          </div>
        )}

        {!st.owned && (
          <div className="insp-cost">
            <div className="insp-cost-row">
              <span className="cost-line diamond"><Icon name="gem" size={14} /> {Math.ceil(node.costDiamonds)} diamonds</span>
              {node.costFolium > 0 && <span className="cost-line folium"><Icon name="sparkles" size={14} /> {Math.ceil(node.costFolium)} Folium</span>}
            </div>
            <div className="insp-wallet">You hold {Math.floor(meta.diamonds)} diamonds{node.costFolium > 0 ? ` and ${Math.floor(meta.folium)} Folium` : ''}</div>
          </div>
        )}

        <button
          type="button"
          className={`btn insp-action ${st.owned ? 'owned' : claimMode ? 'violet' : 'gold'}`}
          disabled={actionDisabled}
          onClick={() => game.purchaseSkill(node.id)}
        >
          {st.owned ? <Icon name="check" size={15} /> : claimMode && st.autoReady ? <Icon name="sparkles" size={15} /> : <Icon name="sword" size={15} />}
          {actionLabel}
        </button>
        {claimMode && !st.owned && !st.autoReady && node.mission && (
          <div className="insp-claim-note"><Icon name="info" size={12} /> This oath unlocks itself automatically. No currency is needed.</div>
        )}
      </>
    );
  };

  return (
    <Panel
      panel="skills"
      title="Oath Tree"
      kicker={`${ownedCount} of ${SKILL_TOTAL} oaths sworn · ${missionStats.done}/${missionStats.total} mission oaths`}
      icon="sparkles"
      accent="#b58cff"
      className="skills-panel"
      headerExtra={
        <div className="tree-purses">
          <span className="tree-purse diamond" title="Diamonds"><Icon name="gem" size={14} /> <b>{Math.floor(meta.diamonds)}</b></span>
          <span className="tree-purse folium" title="Folium Diamonds"><Icon name="sparkles" size={14} /> <b>{Math.floor(meta.folium)}</b></span>
        </div>
      }
    >
      <div className="branch-strip" role="group" aria-label="Jump to a branch">
        <button
          type="button"
          className={`branch-chip ${activeBranchId === null ? 'active' : ''}`}
          onClick={() => fitView()}
          title="Fit the whole tree"
        >
          <Icon name="maximize" size={13} /> Whole tree
        </button>
        {SKILL_BRANCHES.map((b) => {
          const s = branchStats[b.id];
          const ready = (s?.ready ?? 0) > 0;
          return (
            <button
              key={b.id}
              type="button"
              className={`branch-chip ${activeBranchId === b.id ? 'active' : ''}`}
              style={{ '--bc': b.color } as CSSProperties}
              onClick={() => focusBranch(b)}
              title={`${b.name}: ${b.description} (${s?.owned ?? 0}/${s?.total ?? 0} sworn)`}
            >
              <span className="bc-dot" />
              <Icon name={b.icon} size={13} />
              <span>{b.short}</span>
              <em>{s?.owned ?? 0}/18</em>
              {ready && <i className="bc-ready" />}
            </button>
          );
        })}
      </div>

      <div className="tree-layout">
        <div
          ref={viewportRef}
          className="tree-viewport"
          onPointerDown={onPointerDown}
          onClick={onBackgroundClick}
          aria-label="Interactive Oath Tree map. Drag to pan, scroll or pinch to zoom, tap a node to inspect it."
        >
          <div className="tree-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
            <svg className="tree-edges" width={2200} height={2200} viewBox="-1100 -1100 2200 2200" aria-hidden="true">
              {edgeElements}
            </svg>
            {nodeElements}
          </div>
          <div className="tree-labels" aria-hidden="false">{labels}</div>

          <div
            className="tree-controls"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoom in" title="Zoom in"><Icon name="plus" size={16} /></button>
            <button type="button" onClick={() => zoomBy(0.8)} aria-label="Zoom out" title="Zoom out"><Icon name="minus" size={16} /></button>
            <button type="button" onClick={() => fitView()} aria-label="Fit whole tree" title="Fit whole tree"><Icon name="maximize" size={15} /></button>
          </div>
          <div className="tree-hint">
            <Icon name="move" size={12} /> Drag to pan · scroll or pinch to zoom · tap a node
          </div>
        </div>

        <aside className={`tree-inspector ${selectedNode ? 'open' : ''}`} aria-label="Oath details">
          {renderInspector()}
        </aside>
      </div>
    </Panel>
  );
}
