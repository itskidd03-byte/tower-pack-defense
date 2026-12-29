import { useEffect, useRef, useState } from 'react';
import { game } from './game/engine/instance';
import { useUiStore } from './game/stores';
import { initCloudSave } from './game/cloudSave';
import { BossBar, MissionTracker, TopHud, WaveBanner } from './ui/Hud';
import { BottomDock } from './ui/BottomDock';
import { PanelHost } from './ui/PanelHost';
import { ModalHost, ToastStack } from './ui/Modals';
import { Tutorial } from './ui/Tutorial';
import { Icon } from './ui/Icon';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const [fatal, setFatal] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const markers = markersRef.current;
    if (!canvas || !markers) return;
    try {
      game.mount(canvas, markers, vignetteRef.current);
      (window as unknown as { __tpd?: typeof game; __towerPackGame?: typeof game }).__tpd = game;
      (window as unknown as { __towerPackGame?: typeof game }).__towerPackGame = game;
      void initCloudSave();
    } catch (err) {
      console.error('Failed to start Tower Pack Defense', err);
      setFatal(err instanceof Error ? err.message : String(err));
    }
    return () => {
      game.unmount();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      const ui = useUiStore.getState();
      if (ui.prestigeResult) {
        game.closePrestige();
      } else if (ui.reveal) {
        game.closeReveal();
      } else if (ui.missionPopup) {
        game.dismissMissionPopup();
      } else if (ui.panel) {
        game.closePanel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="game-root">
      <div className="sky-backdrop" aria-hidden="true" />
      <canvas ref={canvasRef} className="game-canvas" aria-label="Battlefield of Greyhaven" />
      <div ref={vignetteRef} className="vignette" aria-hidden="true" />
      <div ref={markersRef} className="pack-markers" />

      <TopHud />
      <BossBar />
      <WaveBanner />
      <MissionTracker />

      <BottomDock />
      <PanelHost />
      <ModalHost />
      <Tutorial />
      <ToastStack />

      {fatal && (
        <div className="fatal-error" role="alert">
          <Icon name="trianglealert" size={28} />
          <h2>The battlefield could not start</h2>
          <p>{fatal}</p>
          <p>Please reload the page. A WebGL-capable browser is required.</p>
        </div>
      )}
    </div>
  );
}
