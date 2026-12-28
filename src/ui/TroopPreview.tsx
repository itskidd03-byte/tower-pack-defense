import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { RARITY_META, type TroopDef } from '../game/types';
import { animateActor, buildTroopVisual, makeGlowSprite } from '../game/engine/models';
import { Icon, roleIcon } from './Icon';

interface TroopPreviewProps {
  def: TroopDef;
  className?: string;
}

export function TroopPreview({ def, className = '' }: TroopPreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const rarityColor = RARITY_META[def.rarity].color;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = 'troop-preview-canvas';
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0.2, 1.55, 5.2);
    camera.lookAt(0, 1.05, 0);

    scene.add(new THREE.HemisphereLight('#dfeaff', '#40323a', 1.55));
    const key = new THREE.DirectionalLight('#ffe7c2', 2.7);
    key.position.set(3, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(rarityColor, 2.4);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    const glow = makeGlowSprite(rarityColor, 3.4, 0.42);
    glow.position.set(0, 1.25, -1.2);
    scene.add(glow);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.035, 6, 40),
      new THREE.MeshBasicMaterial({ color: rarityColor, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    scene.add(ring);

    const { wrapper, rig } = buildTroopVisual(def);
    scene.add(wrapper);

    const resize = (): void => {
      const r = wrap.getBoundingClientRect();
      const w = Math.max(120, Math.floor(r.width));
      const h = Math.max(120, Math.floor(r.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    let raf = 0;
    let alive = true;
    let last = performance.now();
    const loop = (now: number): void => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      last = now;
      const t = now / 1000;
      wrapper.rotation.y = Math.sin(t * 0.85) * 0.52;
      const cyc = t % 3.4;
      const attack = cyc < 0.85 ? Math.max(0, Math.sin((cyc / 0.85) * Math.PI)) : 0;
      animateActor(rig, { time: t, moving: false, walkPhase: 0, attack, hit: 0 });
      ring.rotation.z = t * 0.6;
      const s = 1 + Math.sin(t * 2.2) * 0.045;
      glow.scale.set(3.4 * s, 3.4 * s, 1);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.remove(wrapper);
      scene.remove(ring);
      scene.remove(glow);
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
      glow.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === wrap) wrap.removeChild(renderer.domElement);
    };
  }, [def, rarityColor]);

  return (
    <div
      ref={wrapRef}
      className={`troop-preview ${className}`}
      style={{ '--rarity': rarityColor } as CSSProperties}
    >
      {failed && (
        <div className="troop-preview-fallback">
          <Icon name={roleIcon(def.role)} size={88} />
          <span>3D preview unavailable</span>
        </div>
      )}
    </div>
  );
}
