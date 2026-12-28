import type { CSSProperties, ReactNode } from 'react';
import type { PanelId } from '../game/types';
import { game } from '../game/engine/instance';
import { Icon } from './Icon';

interface PanelProps {
  panel: PanelId;
  title: string;
  kicker?: string;
  icon: string;
  accent?: string;
  className?: string;
  headerExtra?: ReactNode;
  children: ReactNode;
}

export function Panel({ panel, title, kicker, icon, accent = '#e8bf7a', className = '', headerExtra, children }: PanelProps) {
  const style = { '--accent': accent } as CSSProperties;
  return (
    <div
      className="panel-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) game.closePanel();
      }}
    >
      <section
        className={`panel panel-${panel} ${className}`}
        style={style}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="panel-head">
          <div className="panel-title-group">
            <span className="panel-emblem"><Icon name={icon} size={22} /></span>
            <div className="panel-title-text">
              {kicker && <div className="panel-kicker">{kicker}</div>}
              <h2>{title}</h2>
            </div>
          </div>
          <div className="panel-head-right">
            {headerExtra}
            <button type="button" className="icon-btn close-btn" onClick={() => game.closePanel()} aria-label="Close panel">
              <Icon name="x" size={20} />
            </button>
          </div>
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </div>
  );
}
