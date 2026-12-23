import { useCallback, useEffect, useRef, useState } from 'react';
import { CityMapModal } from './components/CityMapModal';
import { Hud } from './components/Hud';
import { LandingPage } from './components/LandingPage';
import { PanelId, Panels } from './components/Panels';
import { TitleScreen } from './components/TitleScreen';
import { TutorialOverlay } from './components/TutorialOverlay';
import { sound } from './game/audio';
import { CameraState, createInitialCamera, renderGame, screenToWorld, updateCamera } from './game/renderer';
import { exportSaveToFile, hasSavedGame, loadSavedPayload, parseImportedSave, saveGame } from './game/save';
import {
  InputState,
  addXp,
  applyBuildClick,
  applySavePayload,
  applyWheelClamp,
  buyOrSelectTruck,
  cleanAndRepairAll,
  clearSnowAndLeaves,
  createInitialGameState,
  enterTowMode,
  expandParkingLot,
  issueDirectFine,
  repairTile,
  setSeason,
  showToast,
  spawnWreckEvent,
  stepSimulation,
  triggerCityEvent,
  upgradeSurface,
  worldToTile,
} from './game/simulation';
import {
  AlertItem,
  BrandingConfig,
  BuildTool,
  GameMode,
  GameState,
  PricingConfig,
  RadioStation,
  Season,
  SurfaceType,
  TowTruckModel,
} from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialGameState());
  const cameraRef = useRef<CameraState>(createInitialCamera());
  const inputRef = useRef<InputState>({
    w: false,
    a: false,
    s: false,
    d: false,
    space: false,
    eJustPressed: false,
    hJustPressed: false,
  });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const [, setTick] = useState(0);
  const [activePanel, setActivePanel] = useState<PanelId>('none');
  const [saveExists, setSaveExists] = useState<boolean>(() => hasSavedGame());
  const isTauri =
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
  const [showWebsite, setShowWebsite] = useState<boolean>(() => {
    if (isTauri) return false;
    if (typeof window !== 'undefined' && window.location.hash === '#gra') return false;
    return true;
  });
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<number>(0);

  const TUTORIAL_DONE_KEY = 'parking_manager_tutorial_done';

  const forceUiSync = useCallback(() => setTick((t) => (t + 1) & 0xffff), []);

  // Main requestAnimationFrame loop (paused while landing website preview is active)
  useEffect(() => {
    if (showWebsite) {
      sound.updateEngine(false, 0);
      return;
    }
    let raf = 0;
    let lastTime = performance.now();
    let uiTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const state = stateRef.current;
      stepSimulation(state, dt, inputRef.current);
      inputRef.current.eJustPressed = false;
      inputRef.current.hJustPressed = false;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewW = window.innerWidth;
        const viewH = window.innerHeight;
        if (canvas.width !== Math.round(viewW * dpr) || canvas.height !== Math.round(viewH * dpr)) {
          canvas.width = Math.round(viewW * dpr);
          canvas.height = Math.round(viewH * dpr);
          canvas.style.width = `${viewW}px`;
          canvas.style.height = `${viewH}px`;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          updateCamera(state, cameraRef.current, dt, viewW, viewH, now / 1000);
          renderGame(ctx, state, cameraRef.current, viewW, viewH, now / 1000);
        }
      }

      uiTimer += dt;
      if (uiTimer >= 0.14) {
        uiTimer = 0;
        forceUiSync();
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      sound.updateEngine(false, 0);
    };
  }, [forceUiSync, showWebsite]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showWebsite) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') inputRef.current.w = true;
      if (k === 's' || k === 'arrowdown') inputRef.current.s = true;
      if (k === 'a' || k === 'arrowleft') inputRef.current.a = true;
      if (k === 'd' || k === 'arrowright') inputRef.current.d = true;
      if (e.code === 'Space') {
        inputRef.current.space = true;
        if (stateRef.current.mode === 'TOW') e.preventDefault();
      }
      if (k === 'e' && !e.repeat) inputRef.current.eJustPressed = true;
      if (k === 'h' && !e.repeat) inputRef.current.hJustPressed = true;
      if (k === 'm' && !e.repeat && !showWebsite && stateRef.current.screen === 'PLAYING') {
        stateRef.current.mapOpen = !stateRef.current.mapOpen;
        forceUiSync();
      }
      if (e.key === 'F11') {
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      }
      if (k === 'p' && !e.repeat && stateRef.current.screen === 'PLAYING') {
        stateRef.current.paused = !stateRef.current.paused;
        forceUiSync();
      }
      if (k === 'escape') {
        stateRef.current.mapOpen = false;
        setActivePanel('none');
        forceUiSync();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') inputRef.current.w = false;
      if (k === 's' || k === 'arrowdown') inputRef.current.s = false;
      if (k === 'a' || k === 'arrowleft') inputRef.current.a = false;
      if (k === 'd' || k === 'arrowright') inputRef.current.d = false;
      if (e.code === 'Space') inputRef.current.space = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [forceUiSync, showWebsite]);

  // Canvas pointer interactions (build placement, pan, zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current.screen !== 'PLAYING' || activePanel !== 'none') return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = stateRef.current;
    const world = screenToWorld(e.clientX, e.clientY, cameraRef.current, window.innerWidth, window.innerHeight);
    const tile = worldToTile(world.x, world.y);
    if (tile.x >= 0 && tile.y >= 0 && tile.x < state.gridCols && tile.y < state.gridRows) {
      state.hoverTile = tile;
    } else {
      state.hoverTile = null;
    }

    if (dragRef.current.active && state.mode !== 'TOW') {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      if (e.buttons === 2 || dragRef.current.moved) {
        cameraRef.current.panOffsetX -= dx / cameraRef.current.zoom;
        cameraRef.current.panOffsetY -= dy / cameraRef.current.zoom;
      }
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = stateRef.current;
    const wasClick = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasClick || state.screen !== 'PLAYING' || activePanel !== 'none') return;

    if (state.mode === 'BUILD' || state.mode === 'MANAGE') {
      const world = screenToWorld(e.clientX, e.clientY, cameraRef.current, window.innerWidth, window.innerHeight);
      const tile = worldToTile(world.x, world.y);

      if (state.mode === 'MANAGE') {
        // Click directly on any car to open CarInspector
        const clickedCar = state.cars.find((c) => Math.hypot(c.x - world.x, c.y - world.y) < 34);
        if (clickedCar) {
          state.selectedCarId = clickedCar.id;
          forceUiSync();
          return;
        }
        state.selectedCarId = null;
        if (tile.x >= 0 && tile.y >= 0 && tile.x < state.gridCols && tile.y < state.gridRows) {
          const t = state.grid[tile.y][tile.x];
          if (t.broken) repairTile(state, tile.x, tile.y);
        }
      } else {
        applyBuildClick(state, tile.x, tile.y);
      }
      forceUiSync();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (stateRef.current.mode === 'TOW') return;
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    cameraRef.current.manualZoom = Math.max(0.65, Math.min(1.65, cameraRef.current.manualZoom * factor));
  };

  const handleContinue = () => {
    const saved = loadSavedPayload();
    if (saved) applySavePayload(stateRef.current, saved);
    stateRef.current.screen = 'PLAYING';
    stateRef.current.paused = false;
    setShowWebsite(false);
    forceUiSync();
  };

  const handleNewGame = () => {
    const fresh = createInitialGameState();
    fresh.screen = 'PLAYING';
    stateRef.current = fresh;
    cameraRef.current = createInitialCamera();
    saveGame(fresh);
    setSaveExists(true);
    setActivePanel('none');
    setShowWebsite(false);
    try {
      const done = window.localStorage.getItem(TUTORIAL_DONE_KEY) === '1';
      if (!done) {
        setTutorialStep(0);
        setTutorialOpen(true);
      }
    } catch {
      setTutorialStep(0);
      setTutorialOpen(true);
    }
    forceUiSync();
  };

  const handleImportSave = (text: string) => {
    const parsed = parseImportedSave(text);
    if (!parsed) {
      showToast(stateRef.current, 'Nieprawidłowy plik zapisu (.json).', 'err');
      forceUiSync();
      return;
    }
    applySavePayload(stateRef.current, parsed);
    stateRef.current.screen = 'PLAYING';
    saveGame(stateRef.current);
    setSaveExists(true);
    setActivePanel('none');
    showToast(stateRef.current, 'Wczytano zapis gry.', 'ok');
    forceUiSync();
  };

  const handleSetMode = (mode: GameMode) => {
    stateRef.current.mode = mode;
    if (mode !== 'TOW') {
      cameraRef.current.panOffsetX = 0;
      cameraRef.current.panOffsetY = 0;
      sound.updateEngine(false, 0);
    }
    forceUiSync();
  };

  const handleSetTool = (tool: BuildTool) => {
    stateRef.current.activeTool = tool;
    stateRef.current.movingTile = null;
    forceUiSync();
  };

  const handleOpenPanel = (panel: PanelId) => {
    setActivePanel((cur) => (cur === panel ? 'none' : panel));
  };

  const handleUpdatePricing = (patch: Partial<PricingConfig>) => {
    stateRef.current.pricing = { ...stateRef.current.pricing, ...patch };
    saveGame(stateRef.current);
    forceUiSync();
  };

  const handleUpgradeSurface = (surface: SurfaceType) => {
    upgradeSurface(stateRef.current, surface);
    forceUiSync();
  };

  const handleBuyUpgrade = (key: 'towSpeed' | 'towArmor' | 'guard' | 'autoClean' | 'anpr') => {
    const s = stateRef.current;
    if (key === 'anpr' && !s.upgrades.hasAnpr && s.level >= 3) {
      if (s.money >= 3800) {
        s.money -= 3800;
        s.upgrades.hasAnpr = true;
        addXp(s, 120);
        sound.playLevelUp();
        showToast(s, 'Aktywowano system e-Bilet (rozpoznawanie tablic)!', 'ok');
      } else showToast(s, 'Brak środków (3800 zł).', 'err');
    } else if (key === 'towSpeed' && s.upgrades.towSpeedLevel < 4) {
      const cost = 1800 * s.upgrades.towSpeedLevel;
      if (s.money >= cost) {
        s.money -= cost;
        s.upgrades.towSpeedLevel += 1;
        addXp(s, 75);
        sound.playLevelUp();
        showToast(s, `Silnik holownika: poziom ${s.upgrades.towSpeedLevel}!`, 'ok');
      } else showToast(s, `Brak środków (${cost} zł).`, 'err');
    } else if (key === 'towArmor' && s.upgrades.towArmorLevel < 4) {
      const cost = 1600 * s.upgrades.towArmorLevel;
      if (s.money >= cost) {
        s.money -= cost;
        s.upgrades.towArmorLevel += 1;
        addXp(s, 65);
        sound.playLevelUp();
        showToast(s, `Wzmocnienie holownika: poziom ${s.upgrades.towArmorLevel}!`, 'ok');
      } else showToast(s, `Brak środków (${cost} zł).`, 'err');
    } else if (key === 'guard' && !s.upgrades.hasGuard) {
      if (s.money >= 2400) {
        s.money -= 2400;
        s.upgrades.hasGuard = true;
        addXp(s, 90);
        sound.playLevelUp();
        showToast(s, 'Zatrudniono strażnika parkingu!', 'ok');
      } else showToast(s, 'Brak środków (2400 zł).', 'err');
    } else if (key === 'autoClean' && s.upgrades.autoCleanLevel < 3) {
      const cost = 1400 * (s.upgrades.autoCleanLevel + 1);
      if (s.money >= cost) {
        s.money -= cost;
        s.upgrades.autoCleanLevel += 1;
        addXp(s, 60);
        sound.playLevelUp();
        showToast(s, `Ekipa sprzątająca: poziom ${s.upgrades.autoCleanLevel}!`, 'ok');
      } else showToast(s, `Brak środków (${cost} zł).`, 'err');
    }
    saveGame(s);
    forceUiSync();
  };

  const handleAlertAction = (al: AlertItem) => {
    const s = stateRef.current;
    if (al.actionType === 'repair' && al.tile) {
      repairTile(s, al.tile.x, al.tile.y);
    } else if (al.actionType === 'tow') {
      enterTowMode(s, al.carId);
    }
    forceUiSync();
  };

  const state = stateRef.current;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#141920]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="block w-full h-full cursor-crosshair"
      />

      {showWebsite && <LandingPage />}

      {!showWebsite && state.screen === 'TITLE' && (
        <TitleScreen
          hasSave={saveExists}
          onContinue={handleContinue}
          onNewGame={handleNewGame}
          onImportSave={handleImportSave}
          onOpenWebsite={!isTauri ? () => setShowWebsite(true) : undefined}
        />
      )}

      {state.screen === 'PLAYING' && (
        <>
          <Hud
            state={state}
            stateRef={stateRef}
            activePanel={activePanel}
            onSetMode={handleSetMode}
            onSetTool={handleSetTool}
            onOpenPanel={handleOpenPanel}
            onTogglePause={() => {
              state.paused = !state.paused;
              forceUiSync();
            }}
            onToggleSpeed={() => {
              state.speedMultiplier = state.speedMultiplier === 1 ? 2 : 1;
              forceUiSync();
            }}
            onToggleMute={() => {
              state.muted = !state.muted;
              sound.setMuted(state.muted);
              forceUiSync();
            }}
            onAlertAction={handleAlertAction}
            onDirectFine={(carId) => {
              issueDirectFine(state, carId);
              forceUiSync();
            }}
            onClampCar={(carId) => {
              applyWheelClamp(state, carId);
              forceUiSync();
            }}
            onCloseInspector={() => {
              state.selectedCarId = null;
              forceUiSync();
            }}
            onTowCar={(carId) => {
              enterTowMode(state, carId);
              forceUiSync();
            }}
            onSpawnTestWreck={() => {
              spawnWreckEvent(state);
              forceUiSync();
            }}
            onTriggerCityEvent={() => {
              triggerCityEvent(state);
              forceUiSync();
            }}
            onClearSeasonMess={() => {
              clearSnowAndLeaves(state);
              forceUiSync();
            }}
            onToggleMap={() => {
              state.mapOpen = !state.mapOpen;
              forceUiSync();
            }}
            onCycleRadio={() => {
              const order: RadioStation[] = ['off', 'lofi', 'funk', 'synth'];
              const next = order[(order.indexOf(state.radioStation) + 1) % order.length];
              state.radioStation = next;
              sound.setRadioStation(next);
              forceUiSync();
            }}
            onToggleFullscreen={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen?.().catch(() => {});
              } else {
                document.exitFullscreen?.().catch(() => {});
              }
            }}
            onToggleTutorial={() => {
              setTutorialOpen((open) => {
                if (!open) setTutorialStep(0);
                return !open;
              });
            }}
          />

          {tutorialOpen && (
            <TutorialOverlay
              stepIndex={tutorialStep}
              onChangeStep={setTutorialStep}
              onClose={() => {
                setTutorialOpen(false);
                try {
                  window.localStorage.setItem(TUTORIAL_DONE_KEY, '1');
                } catch {
                  // ignore storage errors
                }
              }}
              onTriggerAction={(mode, panel) => {
                if (mode) handleSetMode(mode);
                if (panel) setActivePanel(panel);
              }}
            />
          )}

          {state.mapOpen && (
            <CityMapModal
              stateRef={stateRef}
              onClose={() => {
                state.mapOpen = false;
                forceUiSync();
              }}
            />
          )}

          <Panels
            panel={activePanel}
            state={state}
            onClose={() => setActivePanel('none')}
            onUpdatePricing={handleUpdatePricing}
            onUpdateBranding={(patch: Partial<BrandingConfig>) => {
              state.branding = { ...state.branding, ...patch };
              saveGame(state);
              forceUiSync();
            }}
            onSetSeason={(s: Season) => {
              setSeason(state, s);
              forceUiSync();
            }}
            onUpgradeSurface={handleUpgradeSurface}
            onExpandLot={() => {
              expandParkingLot(state);
              forceUiSync();
            }}
            onBuyUpgrade={handleBuyUpgrade}
            onSelectTruck={(model: TowTruckModel) => {
              buyOrSelectTruck(state, model);
              forceUiSync();
            }}
            onCleanAndRepair={() => {
              cleanAndRepairAll(state);
              forceUiSync();
            }}
            onToggleMute={() => {
              state.muted = !state.muted;
              sound.setMuted(state.muted);
              forceUiSync();
            }}
            onExportSave={() => exportSaveToFile(state)}
            onImportSave={handleImportSave}
            onResetGame={handleNewGame}
            onCloseDaySummary={() => {
              state.daySummaryOpen = false;
              forceUiSync();
            }}
          />
        </>
      )}
    </div>
  );
}
