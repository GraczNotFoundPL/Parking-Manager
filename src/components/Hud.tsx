import {
  AlertTriangle,
  BarChart3,
  Coins,
  FastForward,
  Hammer,
  HelpCircle,
  Map,
  Maximize2,
  Pause,
  Play,
  Radio,
  Palette,
  Settings,
  TrendingUp,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { BUILD_TOOLS, LEVELS, SEASON_INFO, TOW_TRUCK_MODELS, formatClock, formatMoney } from '../game/constants';
import { countSpots } from '../game/simulation';
import { AlertItem, BuildTool, GameMode, GameState, RadioStation } from '../game/types';
import { CarInspector } from './CarInspector';
import { Minimap } from './Minimap';
import { PanelId } from './Panels';

const RADIO_LABELS: Record<RadioStation, string> = {
  off: 'Off',
  lofi: 'Lo-Fi',
  funk: 'Funk',
  synth: 'Synth',
};

interface HudProps {
  state: GameState;
  stateRef: React.MutableRefObject<GameState>;
  activePanel: PanelId;
  onSetMode: (mode: GameMode) => void;
  onSetTool: (tool: BuildTool) => void;
  onOpenPanel: (panel: PanelId) => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onAlertAction: (alert: AlertItem) => void;
  onDirectFine: (carId: string) => void;
  onClampCar: (carId: string) => void;
  onCloseInspector: () => void;
  onTowCar: (carId: string) => void;
  onSpawnTestWreck: () => void;
  onTriggerCityEvent: () => void;
  onClearSeasonMess: () => void;
  onToggleMap: () => void;
  onCycleRadio: () => void;
  onToggleFullscreen: () => void;
  onToggleTutorial: () => void;
}

export function Hud({
  state,
  stateRef,
  activePanel,
  onSetMode,
  onSetTool,
  onOpenPanel,
  onTogglePause,
  onToggleSpeed,
  onToggleMute,
  onAlertAction,
  onDirectFine,
  onClampCar,
  onCloseInspector,
  onTowCar,
  onSpawnTestWreck,
  onTriggerCityEvent,
  onClearSeasonMess,
  onToggleMap,
  onCycleRadio,
  onToggleFullscreen,
  onToggleTutorial,
}: HudProps) {
  const inspectedCar = state.selectedCarId ? state.cars.find((c) => c.id === state.selectedCarId) ?? null : null;
  const spots = countSpots(state);
  const occupied = state.cars.filter((c) => c.state === 'parked').length;
  const nextLevel = LEVELS.find((l) => l.level === state.level + 1);
  const curLevelDef = LEVELS.find((l) => l.level === state.level) ?? LEVELS[0];
  const xpPct = nextLevel
    ? Math.min(100, Math.round(((state.xp - curLevelDef.xpRequired) / (nextLevel.xpRequired - curLevelDef.xpRequired)) * 100))
    : 100;

  const attachedCar = state.towTruck.attachedCarId
    ? state.cars.find((c) => c.id === state.towTruck.attachedCarId)
    : null;
  const speedKmh = Math.round(Math.abs(state.towTruck.speed) * 0.24);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top slim HUD bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-4 px-4 py-2.5 bg-[#0e131b]/92 border-b border-white/10 backdrop-blur-sm">
        {/* Left: Brand & core metrics */}
        <div className="flex items-center gap-5 min-w-0">
          <div className="font-display font-extrabold text-xl tracking-tight text-white whitespace-nowrap shrink-0">
            Parking Manager
          </div>

          <div className="h-5 w-px bg-white/12 hidden sm:block" />

          <div className="flex items-center gap-4 text-xs whitespace-nowrap">
            <div>
              <span className="text-slate-400 mr-1.5">Kasa</span>
              <span className="font-mono-num font-bold text-emerald-400 text-sm">{formatMoney(state.money)}</span>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <span className="text-slate-300 font-medium">Poz. {state.level}</span>
              <div className="w-20 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="hidden lg:block text-slate-300">
              <span className="font-mono-num text-white font-semibold">
                {occupied}/{spots.total}
              </span>
              <span className="text-slate-400 ml-1">miejsc</span>
            </div>

            <div className="hidden lg:block text-slate-300">
              <span className="text-slate-400 mr-1">Ocena</span>
              <span className="font-mono-num font-semibold text-amber-400">{state.ratings.overall.toFixed(1)}</span>
            </div>

            <div className="text-slate-300">
              <span className="text-slate-400 mr-1">Dzień {state.day}</span>
              <span className="text-slate-500 mr-1">·</span>
              <span className="font-mono-num font-semibold text-white">{formatClock(state.timeOfDay)}</span>
            </div>
          </div>
        </div>

        {/* Center: Mode switcher */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900/90 border border-white/10 shrink-0">
          <ModeBtn active={state.mode === 'MANAGE'} onClick={() => onSetMode('MANAGE')} label="Plac" icon={<Coins className="w-3.5 h-3.5" />} />
          <ModeBtn active={state.mode === 'BUILD'} onClick={() => onSetMode('BUILD')} label="Buduj" icon={<Hammer className="w-3.5 h-3.5" />} />
          <ModeBtn
            active={state.mode === 'TOW'}
            onClick={() => onSetMode('TOW')}
            label="Holownik"
            icon={<Truck className="w-3.5 h-3.5" />}
            highlight={state.alerts.some((a) => a.actionType === 'tow')}
          />
        </div>

        {/* Right: Utility panels & playback */}
        <div className="flex items-center gap-1 shrink-0">
          <PanelBtn active={activePanel === 'pricing'} onClick={() => onOpenPanel('pricing')} label="Cennik" />
          <PanelBtn active={activePanel === 'upgrades'} onClick={() => onOpenPanel('upgrades')} label="Rozwój" icon={<TrendingUp className="w-3.5 h-3.5" />} />
          <PanelBtn active={activePanel === 'finance'} onClick={() => onOpenPanel('finance')} label="Finanse" icon={<BarChart3 className="w-3.5 h-3.5" />} />
          <PanelBtn active={activePanel === 'branding'} onClick={() => onOpenPanel('branding')} label="Szyld" icon={<Palette className="w-3.5 h-3.5" />} />
          <button
            onClick={onToggleMap}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title="Mapa miasta (M)"
          >
            <Map className="w-4 h-4 text-sky-400" />
          </button>
          <button
            onClick={onCycleRadio}
            className="px-2 py-1.5 rounded-md text-[11px] font-medium text-slate-200 hover:bg-white/10 cursor-pointer flex items-center gap-1 whitespace-nowrap"
            title="Radio miejskie"
          >
            <Radio className={`w-3.5 h-3.5 ${state.radioStation !== 'off' ? 'text-amber-400' : 'text-slate-400'}`} />
            {RADIO_LABELS[state.radioStation]}
          </button>
          <button
            onClick={onToggleSpeed}
            className="px-2 py-1.5 rounded-md text-xs font-mono-num font-semibold text-slate-200 hover:bg-white/10 cursor-pointer flex items-center gap-1 whitespace-nowrap"
            title="Prędkość symulacji"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-400" />
            {state.speedMultiplier}x
          </button>
          <button
            onClick={onTogglePause}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title={state.paused ? 'Wznów' : 'Pauza'}
          >
            {state.paused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleMute}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title={state.muted ? 'Włącz dźwięk' : 'Wycisz'}
          >
            {state.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleFullscreen}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title="Pełny ekran (F11)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleTutorial}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title="Samouczek"
          >
            <HelpCircle className="w-4 h-4 text-amber-400" />
          </button>
          <button
            onClick={() => onOpenPanel('settings')}
            className="p-1.5 rounded-md text-slate-200 hover:bg-white/10 cursor-pointer"
            title="Ustawienia"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle area: Toast + Right alerts rail */}
      <div className="flex-1 relative">
        {state.cityEvent && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#161224]/94 border border-amber-400/50 shadow-xl text-xs text-white flex items-center gap-3 whitespace-nowrap">
            <span className="font-semibold text-amber-400">{state.cityEvent.title}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-200">+{state.cityEvent.priceTolerance} zł tolerancji ceny</span>
            <span className="text-slate-400">·</span>
            <span className="font-mono-num text-amber-300">{Math.ceil(state.cityEvent.timeLeft)} s</span>
          </div>
        )}

        {state.toastMessage && (
          <div className={`pointer-events-none absolute ${state.cityEvent ? 'top-14' : 'top-4'} left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#0f141d]/95 border border-white/15 shadow-xl text-xs font-medium text-white whitespace-nowrap`}>
            <span
              className={
                state.toastMessage.tone === 'err'
                  ? 'text-red-400 mr-2'
                  : state.toastMessage.tone === 'warn'
                    ? 'text-amber-400 mr-2'
                    : 'text-emerald-400 mr-2'
              }
            >
              ●
            </span>
            {state.toastMessage.text}
          </div>
        )}

        {/* Car inspector floating card (top-left) */}
        {inspectedCar && state.mode !== 'TOW' && (
          <div className="absolute top-4 left-4">
            <CarInspector
              car={inspectedCar}
              onClose={onCloseInspector}
              onTow={onTowCar}
              onClamp={onClampCar}
              onFine={onDirectFine}
            />
          </div>
        )}

        {/* Active violation / breakdown alerts */}
        {state.alerts.length > 0 && state.mode !== 'TOW' && (
          <div className="pointer-events-auto absolute top-4 right-4 w-72 space-y-2 max-h-[60vh] overflow-y-auto">
            {state.alerts.slice(0, 4).map((al) => {
              const car = al.carId ? state.cars.find((c) => c.id === al.carId) : undefined;
              return (
                <div
                  key={al.id}
                  className="p-3 rounded-lg bg-[#101620]/94 border border-white/12 shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      {al.actionType === 'repair' ? (
                        <Wrench className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span className="truncate">{al.title}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-amber-400 shrink-0">
                      {Math.max(0, Math.ceil(al.timeLeft))} s
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mb-2">{al.detail}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onAlertAction(al)}
                      className="flex-1 py-1.5 px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-[11px] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {al.actionLabel ?? 'Reaguj'}
                    </button>
                    {car && car.state !== 'wreck_street' && !car.clamped && (
                      <button
                        onClick={() => onClampCar(car.id)}
                        className="py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-amber-300 font-medium text-[11px] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Blokada
                      </button>
                    )}
                    {car && car.state !== 'wreck_street' && (
                      <button
                        onClick={() => onDirectFine(car.id)}
                        className="py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-medium text-[11px] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Mandat
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom contextual dock */}
      <div className="px-4 pb-3 flex items-end justify-between gap-4">
        {state.mode === 'BUILD' && (
          <div className="pointer-events-auto w-full max-w-5xl mx-auto bg-[#0e131b]/94 border border-white/12 rounded-xl p-2.5 shadow-2xl">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {BUILD_TOOLS.map((tool) => {
                const locked = state.level < tool.minLevel;
                const active = state.activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => onSetTool(tool.id)}
                    title={`${tool.desc}${locked ? ` (od poz. ${tool.minLevel})` : ''}`}
                    className={`px-3 py-2 rounded-lg text-left shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : locked
                          ? 'bg-slate-900/50 text-slate-500 border-white/5'
                          : 'bg-slate-900/80 text-slate-200 border-white/10 hover:border-amber-400/50'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap leading-tight">{tool.label}</div>
                    <div className={`font-mono-num text-[10px] mt-0.5 ${active ? 'text-slate-900' : locked ? 'text-slate-500' : 'text-amber-400'}`}>
                      {locked ? `Poz. ${tool.minLevel}` : tool.cost > 0 ? `${tool.cost} zł` : 'Narzędzie'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {state.mode === 'MANAGE' && (
          <div className="pointer-events-auto w-full flex flex-wrap items-center justify-between gap-3">
            <div className="px-3.5 py-2 rounded-lg bg-[#0e131b]/88 border border-white/10 text-xs text-slate-300 flex items-center gap-3">
              <span>{SEASON_INFO[state.season].name}</span>
              <span className="text-slate-600">·</span>
              <span>Nawierzchnia: <strong className="text-white">{state.surface === 'dirt' ? 'Żwir' : state.surface === 'asphalt' ? 'Asfalt' : 'Kostka'}</strong></span>
              <span className="text-slate-600">·</span>
              <span>Czystość: <strong className="font-mono-num text-white">{Math.round(state.cleanliness)}%</strong></span>
              <span className="text-slate-600">·</span>
              <span>
                {state.isRaining
                  ? state.season === 'winter'
                    ? 'Śnieżyca'
                    : 'Ulewa'
                  : 'Pogoda dobra'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(state.snowLevel > 0.15 || state.leafLevel > 0.15) && (
                <button
                  onClick={onClearSeasonMess}
                  className="px-3 py-2 rounded-lg bg-sky-600/85 hover:bg-sky-500 border border-sky-300/40 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                >
                  {state.season === 'winter' ? 'Odśnież plac (280 zł)' : 'Zmieć liście (180 zł)'}
                </button>
              )}
              {!state.cityEvent && (
                <button
                  onClick={onTriggerCityEvent}
                  className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-200 cursor-pointer whitespace-nowrap"
                >
                  Event miejski
                </button>
              )}
              <button
                onClick={onSpawnTestWreck}
                className="px-3 py-2 rounded-lg bg-[#0e131b]/88 hover:bg-slate-800 border border-white/10 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
              >
                Zlecenie wraku
              </button>
            </div>
          </div>
        )}

        {state.mode === 'TOW' && (
          <>
            <div className="pointer-events-auto bg-[#0e131b]/92 border border-white/15 rounded-lg p-3 shadow-xl min-w-[276px]">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <div>
                  <span className="font-mono-num text-2xl font-bold text-white">{speedKmh}</span>
                  <span className="text-xs text-slate-400 ml-1">km/h</span>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400">{TOW_TRUCK_MODELS[state.towTruck.model].name}</div>
                  <div className="text-xs text-amber-400 font-semibold">
                    {attachedCar ? `Holujesz: ${attachedCar.plate}` : 'Jedź do naruszenia / wraku'}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 mb-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Paliwo (serwis przy stacji)</span>
                  <span className={`font-mono-num ${state.towTruck.fuel < 25 ? 'text-red-400 font-semibold' : 'text-emerald-400'}`}>
                    {Math.round(state.towTruck.fuel)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${state.towTruck.fuel < 25 ? 'bg-red-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, state.towTruck.fuel)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] pt-0.5">
                  <span className="text-slate-400">Uszkodzenia {attachedCar ? 'ładunku' : 'holownika'}</span>
                  <span className="font-mono-num text-slate-200">
                    {Math.round(attachedCar ? attachedCar.damage : state.towTruck.damage)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      (attachedCar ? attachedCar.damage : state.towTruck.damage) > 50 ? 'bg-red-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, attachedCar ? attachedCar.damage : state.towTruck.damage)}%` }}
                  />
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                <span>W/A/S/D · Spacja · E: hak</span>
                <span>M: mapa · H: klakson</span>
              </div>
            </div>

            <div className="pointer-events-auto">
              <Minimap stateRef={stateRef} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ModeBtn({
  active,
  onClick,
  label,
  icon,
  highlight,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
        active
          ? 'bg-amber-500 text-slate-950'
          : highlight
            ? 'text-amber-300 bg-amber-500/15 hover:bg-amber-500/25'
            : 'text-slate-300 hover:text-white hover:bg-white/5'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function PanelBtn({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
        active ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
