import type { CSSProperties } from 'react';
import { PACK_META, type PackType } from '../game/types';
import { Icon } from './Icon';

interface PackArtProps {
  type: PackType;
  width?: number | string;
  iconSize?: number;
  className?: string;
}

export function PackArt({ type, width = 64, iconSize = 26, className = '' }: PackArtProps) {
  const meta = PACK_META[type];
  const style = {
    width: typeof width === 'number' ? `${width}px` : width,
    '--pack-color': meta.color,
    '--pack-glow': meta.glow,
  } as CSSProperties;
  return (
    <span className={`pack-art pack-art-${type} ${className}`} style={style} aria-hidden="true">
      <span className="pack-art-foil" />
      <span className="pack-art-band top" />
      <span className="pack-art-frame">
        <Icon name={meta.icon} size={iconSize} strokeWidth={1.9} />
      </span>
      <span className="pack-art-band bottom" />
    </span>
  );
}
