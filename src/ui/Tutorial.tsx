import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { useUiStore } from '../game/stores';
import { Icon } from './Icon';
import './tutorial.css';

const SEEN_KEY = 'tower-pack-defense-tutorial-v1';

interface TutorialStep {
  icon: string;
  color: string;
  title: string;
  body: string;
}

const STEPS: TutorialStep[] = [
  {
    icon: 'castle',
    color: '#e8bf7a',
    title: 'Defend Greyhaven',
    body: 'Hold the town for 60 seconds each wave, then defeat the boss. Clear three waves to wake the graveyard.',
  },
  {
    icon: 'package',
    color: '#f0c75e',
    title: 'Open packs, earn gold',
    body: 'Tavern packs land on the field. Tap a glowing pack to open it. Spend gold in the Market on packs and upgrades.',
  },
  {
    icon: 'mousepointerclick',
    color: '#f08a58',
    title: 'Tap enemies to help',
    body: 'Tap an enemy on the field to damage it. The Commander’s Hand branch in the Oath Tree makes taps stronger, wider, and faster.',
  },
  {
    icon: 'sparkles',
    color: '#c79aff',
    title: 'Grow stronger forever',
    body: 'New enemies give diamonds. Swear oaths in the Skills tree. Prestige in the Graveyard for a stronger next life. Sign in under Settings to sync your save to the cloud.',
  },
];

function hasSeenTutorial(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage can be blocked in private mode. The guide just shows again next visit.
  }
}

export function Tutorial() {
  const [visible, setVisible] = useState(() => !hasSeenTutorial());
  const [step, setStep] = useState(0);

  const setTutorialOpen = useUiStore((s) => s.setTutorialOpen);

  useEffect(() => {
    if (!visible) return;
    setTutorialOpen(true);
    return () => setTutorialOpen(false);
  }, [visible, setTutorialOpen]);

  const close = useCallback(() => {
    markSeen();
    setVisible(false);
    setTutorialOpen(false);
  }, [setTutorialOpen]);

  const next = useCallback(() => {
    setStep((i) => {
      if (i >= STEPS.length - 1) {
        markSeen();
        setVisible(false);
        setTutorialOpen(false);
        return i;
      }
      return i + 1;
    });
  }, [setTutorialOpen]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, close]);

  if (!visible) return null;

  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  const style = { '--tut-color': current.color } as CSSProperties;

  return (
    <div className="tut-overlay" role="dialog" aria-modal="true" aria-label="How to play">
      <div className="tut-card" style={style}>
        <button type="button" className="tut-skip" onClick={close} aria-label="Skip the guide">
          Skip
        </button>

        <div className="tut-head">
          <span className="tut-emblem"><Icon name={current.icon} size={28} /></span>
          <div className="tut-kicker">Field Guide · Step {step + 1} of {STEPS.length}</div>
        </div>

        <h2 className="tut-title">{current.title}</h2>
        <p className="tut-body">{current.body}</p>

        <div className="tut-dots" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.title} className={i === step ? 'on' : ''} />
          ))}
        </div>

        <div className="tut-actions">
          <button type="button" className="btn ghost tut-btn" onClick={close}>
            <Icon name="x" size={15} /> Skip guide
          </button>
          <div className="tut-nav">
            <button
              type="button"
              className="btn ghost tut-btn"
              onClick={() => setStep((i) => Math.max(0, i - 1))}
              disabled={step === 0}
            >
              Back
            </button>
            <button type="button" className="btn gold tut-btn" onClick={next} autoFocus>
              <Icon name={last ? 'check' : 'arrowright'} size={15} />
              {last ? 'Start Defending' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
