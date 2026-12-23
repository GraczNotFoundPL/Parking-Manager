import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Moon,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BRAND_LINE_COLORS,
  CAR_COLORS,
  LEVELS,
  LOGO_SYMBOLS,
  NEON_PRESETS,
  POLISH_PLATES,
  SEASON_INFO,
} from '../game/constants';
import { createInitialCamera, renderGame, updateCamera } from '../game/renderer';
import { createInitialGameState, stepSimulation } from '../game/simulation';
import { GameState, NeonStyle, Season } from '../game/types';

const PREVIEW_IDLE_INPUT = {
  w: false,
  a: false,
  s: false,
  d: false,
  space: false,
  eJustPressed: false,
  hJustPressed: false,
};

function createShowcaseState(): GameState {
  const s = createInitialGameState();
  s.screen = 'TITLE';
  s.muted = true;
  s.level = 3;
  s.surface = 'asphalt';
  s.timeOfDay = 840; // 14:00 clear daylight
  s.season = 'spring';
  s.snowLevel = 0;
  s.leafLevel = 0;
  s.branding = {
    lotName: 'Parking Centrum',
    logoSymbol: 'P',
    lineColor: '#e2e8f0',
    neonStyle: 'amber',
  };

  // Upgrade the showcase lot tiles so visitors see the real 2.5D engine richness
  const g = s.grid;
  if (g[0]?.[9]) g[0][9].kind = 'pay_machine';
  if (g[0]?.[8]) g[0][8].kind = 'barrier';
  if (g[2]?.[2]) g[2][2].kind = 'spot_disabled';
  if (g[2]?.[3]) g[2][3].kind = 'spot_disabled';
  if (g[2]?.[4]) g[2][4].kind = 'spot_family';
  if (g[2]?.[5]) g[2][5].kind = 'spot_family';
  if (g[2]?.[8]) {
    g[2][8].kind = 'spot_ev';
    g[2][8].hasCanopy = true;
  }
  if (g[2]?.[9]) {
    g[2][9].kind = 'spot_ev';
    g[2][9].hasCanopy = true;
  }
  if (g[5]?.[2]) g[5][2].kind = 'spot_vip';
  if (g[5]?.[3]) g[5][3].kind = 'spot_vip';
  if (g[5]?.[9]) g[5][9].kind = 'parcel_locker';
  if (g[5]?.[10]) g[5][10].kind = 'coffee_kiosk';
  if (g[3]?.[1]) g[3][1].hasLamp = true;
  if (g[3]?.[10]) g[3][10].hasLamp = true;
  if (g[6]?.[1]) g[6][1].hasLamp = true;
  if (g[6]?.[10]) g[6][10].hasLamp = true;
  if (g[0]?.[2]) g[0][2].hasCctv = true;

  // Populate parked cars cleanly inside the bays
  const spots: Array<{ x: number; y: number; body: 'sedan' | 'suv' | 'ev' | 'hatchback' | 'vip'; colorIdx: number }> = [
    { x: 2, y: 2, body: 'suv', colorIdx: 1 },
    { x: 4, y: 2, body: 'hatchback', colorIdx: 0 },
    { x: 6, y: 2, body: 'sedan', colorIdx: 2 },
    { x: 8, y: 2, body: 'ev', colorIdx: 5 },
    { x: 9, y: 2, body: 'ev', colorIdx: 8 },
    { x: 2, y: 5, body: 'vip', colorIdx: 3 },
    { x: 5, y: 5, body: 'sedan', colorIdx: 4 },
    { x: 7, y: 5, body: 'suv', colorIdx: 6 },
  ];

  s.cars = spots.map((sp, i) => {
    const col = CAR_COLORS[sp.colorIdx % CAR_COLORS.length];
    return {
      id: `demo_${i}`,
      body: sp.body,
      color: col.body,
      accentColor: col.accent,
      x: 596 + sp.x * 68 + 34,
      y: 596 + sp.y * 68 + 34,
      angle: sp.y === 2 ? Math.PI / 2 : -Math.PI / 2,
      speed: 0,
      width: sp.body === 'suv' ? 28 : 26,
      length: sp.body === 'suv' ? 50 : sp.body === 'vip' ? 52 : 46,
      state: 'parked',
      targetSpot: { x: sp.x, y: sp.y },
      path: [],
      isEv: sp.body === 'ev',
      isDisabledPermitted: sp.x <= 3 && sp.y === 2,
      isFamilyPermitted: sp.x >= 4 && sp.x <= 5 && sp.y === 2,
      isVip: sp.body === 'vip',
      isSubscriber: i % 3 === 0,
      parkedTime: 25 + i * 9,
      paidTime: 220,
      evChargeKwh: sp.body === 'ev' ? 14 : 0,
      washed: true,
      violation: null,
      violationTimer: 0,
      violationMaxTime: 60,
      fineAmount: 0,
      entryFeePaid: 16,
      plate: POLISH_PLATES[i % POLISH_PLATES.length],
      waitTimer: 0,
      damage: 0,
      headlightsOn: false,
      braking: false,
      blinkTimer: 0,
      towReward: 420,
      turnSignal: 'none',
      clamped: false,
      clampTimer: 0,
      noDamageBonus: 0,
    };
  });

  return s;
}

const SEASON_DETAILS: Array<{
  id: Season;
  name: string;
  grip: string;
  effect: string;
}> = [
  {
    id: 'spring',
    name: 'Wiosna',
    grip: '100% przyczepności',
    effect: 'Zrównoważony ruch, świeża zieleń wokół placu i umiarkowane opady deszczu.',
  },
  {
    id: 'summer',
    name: 'Lato',
    grip: '102% przyczepności',
    effect: 'Suchy asfalt, długie dni, większy ruch wieczorny i najwyższy komfort jazdy holownikiem.',
  },
  {
    id: 'autumn',
    name: 'Jesień',
    grip: '93% przyczepności',
    effect: 'Opadające i zalegające liście obniżające czystość placu. Dostępne szybkie zmiatanie liści.',
  },
  {
    id: 'winter',
    name: 'Zima',
    grip: '80% przyczepności',
    effect: 'Śnieżyce, biały puch na drogach i bardziej śliskie zakręty podczas holowania. Wymagane odśnieżanie.',
  },
];

function LevelBlueprintSvg({ level }: { level: number }) {
  const isDirt = level === 1;
  const isCobble = level >= 4;
  const surfaceFill = isDirt ? '#4a3d2f' : isCobble ? '#2b323d' : '#1e2631';
  const lineColor = level >= 4 ? '#f59e0b' : level >= 2 ? '#e2e8f0' : '#94a3b8';

  return (
    <svg
      viewBox="0 0 420 220"
      className="w-full h-full rounded-lg border border-white/10 bg-[#0d131b]"
      role="img"
      aria-label={`Schemat parkingu dla poziomu ${level}`}
    >
      {/* Subtle blueprint grid */}
      <defs>
        <pattern id={`grid-${level}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="420" height="220" fill={`url(#grid-${level})`} />

      {/* Outer city road */}
      <rect x="0" y="0" width="420" height="28" fill="#1b222c" />
      <line x1="0" y1="14" x2="420" y2="14" stroke="rgba(248,250,252,0.22)" strokeDasharray="10 10" strokeWidth="1.5" />

      {/* Parking lot slab */}
      <rect x="28" y="42" width="364" height="156" rx="4" fill={surfaceFill} stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />

      {/* Entry & Exit ramps */}
      <rect x="86" y="28" width="34" height="18" fill={surfaceFill} />
      <rect x="294" y="28" width="34" height="18" fill={surfaceFill} />
      <path d="M103 18 L103 42 M97 36 L103 42 L109 36" fill="none" stroke="#34d399" strokeWidth="2" />
      <path d="M311 42 L311 18 M305 24 L311 18 L317 24" fill="none" stroke="#f59e0b" strokeWidth="2" />

      {/* Internal driveway */}
      <rect x="46" y="96" width="328" height="36" fill={isDirt ? '#5c4b39' : '#252f3d'} />

      {/* Booth / Pay machine / Barrier */}
      {level <= 2 ? (
        <rect x="336" y="48" width="28" height="22" rx="2" fill="#475569" stroke="#e2e8f0" strokeWidth="1" />
      ) : (
        <>
          <rect x="290" y="46" width="42" height="5" rx="1" fill="#ef4444" />
          <rect x="338" y="46" width="20" height="26" rx="2" fill="#0284c7" stroke="#bae6fd" strokeWidth="1" />
        </>
      )}

      {/* Top row bays */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const bx = 56 + idx * 46;
        const isDisabled = level >= 2 && idx === 0;
        const isFamily = level >= 2 && idx === 1;
        const isEv = level >= 3 && idx >= 3;
        const stroke = isDisabled ? '#3b82f6' : isFamily ? '#ec4899' : isEv ? '#10b981' : lineColor;
        return (
          <g key={`t-${idx}`}>
            <rect
              x={bx}
              y={52}
              width="38"
              height="38"
              fill={isEv ? 'rgba(16,185,129,0.14)' : isDisabled ? 'rgba(59,130,246,0.14)' : isFamily ? 'rgba(236,72,153,0.14)' : 'transparent'}
              stroke={stroke}
              strokeWidth="1.5"
              strokeDasharray={isDirt ? '4 3' : undefined}
            />
            {isDisabled && <text x={bx + 19} y={76} textAnchor="middle" fill="#93c5fd" fontSize="11" fontWeight="700">♿</text>}
            {isFamily && <text x={bx + 19} y={75} textAnchor="middle" fill="#f9a8d4" fontSize="10" fontWeight="700">ROD</text>}
            {isEv && <text x={bx + 19} y={75} textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">EV</text>}
          </g>
        );
      })}

      {/* Bottom row bays */}
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const bx = 56 + idx * 50;
        const isVip = level >= 4 && idx < 2;
        const isWash = level >= 4 && idx === 5;
        return (
          <g key={`b-${idx}`}>
            <rect
              x={bx}
              y={140}
              width="42"
              height="44"
              fill={isWash ? 'rgba(56,189,248,0.18)' : isVip ? 'rgba(245,158,11,0.18)' : 'transparent'}
              stroke={isWash ? '#38bdf8' : isVip ? '#f59e0b' : lineColor}
              strokeWidth="1.5"
              strokeDasharray={isDirt ? '4 3' : undefined}
            />
            {isVip && <text x={bx + 21} y={166} textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="700">VIP</text>}
            {isWash && <text x={bx + 21} y={166} textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">MYJ</text>}
          </g>
        );
      })}

      {/* Solar canopy & lamps for Level 4+ */}
      {level >= 4 && (
        <>
          <rect x="190" y="48" width="94" height="44" rx="2" fill="rgba(14,165,233,0.18)" stroke="#38bdf8" strokeWidth="1.2" />
          <line x1="221" y1="48" x2="221" y2="92" stroke="rgba(56,189,248,0.35)" />
          <line x1="252" y1="48" x2="252" y2="92" stroke="rgba(56,189,248,0.35)" />
          <circle cx="42" cy="48" r="4" fill="#fde68a" />
          <circle cx="378" cy="48" r="4" fill="#fde68a" />
          <circle cx="42" cy="188" r="4" fill="#fde68a" />
          <circle cx="378" cy="188" r="4" fill="#fde68a" />
        </>
      )}

      {/* Legend footer */}
      <text x="28" y="213" fill="rgba(226,232,240,0.6)" fontSize="10" fontFamily="JetBrains Mono, monospace">
        {level === 1 && 'NAWIERZCHNIA: ZIEMIA I ŻWIR · RĘCZNA KASA'}
        {level === 2 && 'NAWIERZCHNIA: ASFALT · MIEJSCA SPECJALNE'}
        {level === 3 && 'AUTOMATYKA: PARKOMAT + SZLABAN + ŁADOWARKI EV'}
        {level >= 4 && 'PREMIUM: 16×10 · VIP · SOLAR · CCTV · MYJNIA'}
      </text>
    </svg>
  );
}

export function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const demoStateRef = useRef<GameState>(createShowcaseState());
  const demoCamRef = useRef(createInitialCamera());

  const [previewSeason, setPreviewSeason] = useState<Season>('spring');
  const [previewNight, setPreviewNight] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(3);

  const [signName, setSignName] = useState('Parking Centrum');
  const [signSymbol, setSignSymbol] = useState('P');
  const [signNeon, setSignNeon] = useState<NeonStyle>('amber');
  const [signLineColor, setSignLineColor] = useState('#e2e8f0');

  const [copiedCmd, setCopiedCmd] = useState(false);

  // Sync interactive preview controls directly into the live 2.5D simulation
  useEffect(() => {
    const s = demoStateRef.current;
    s.season = previewSeason;
    s.snowLevel = previewSeason === 'winter' ? 0.65 : 0;
    s.leafLevel = previewSeason === 'autumn' ? 0.65 : 0;
    s.timeOfDay = previewNight ? 1320 : 840;
    for (const c of s.cars) c.headlightsOn = previewNight;
  }, [previewSeason, previewNight]);

  // Keep live canvas branding synced with the interactive sign customizer
  useEffect(() => {
    const s = demoStateRef.current;
    s.branding = {
      lotName: signName.trim() || 'Parking Centrum',
      logoSymbol: signSymbol,
      neonStyle: signNeon,
      lineColor: signLineColor,
    };
  }, [signName, signSymbol, signNeon, signLineColor]);

  // Live procedural 2.5D canvas loop (zero AI images — real game renderer!)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const s = demoStateRef.current;
      s.muted = true;
      const savedTime = s.timeOfDay;
      stepSimulation(s, dt, PREVIEW_IDLE_INPUT);
      s.timeOfDay = savedTime; // hold chosen Day/Night lighting cleanly in preview

      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(320, Math.round(rect.width));
        const h = Math.max(220, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          updateCamera(s, demoCamRef.current, dt, w, h, now / 1000);
          renderGame(ctx, s, demoCamRef.current, w, h, now / 1000);
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const activeLevelDef = LEVELS.find((l) => l.level === selectedLevel) ?? LEVELS[0];
  const neonColor = NEON_PRESETS[signNeon].color;

  const handleCopyBuildCmd = async () => {
    const cmd = 'npm install --legacy-peer-deps && npm run tauri:build';
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden bg-[#0c1117] text-slate-100 select-text">
      {/* Top Bar Contract: 3 zones, gap-8, single-line */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0c1117]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="#start"
            className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Parking Manager
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#funkcje" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Funkcje
            </a>
            <a href="#poziomy" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Poziomy
            </a>
            <a href="#pory" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pory roku
            </a>
            <a href="#pobierz" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pobierz
            </a>
          </nav>

          <a
            href="#pobierz"
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Pobierz (.exe)
          </a>
        </div>
      </header>

      <main id="start" className="mx-auto max-w-6xl px-6">
        {/* Hero Split */}
        <section className="py-12 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-8 lg:col-span-5">
              <div>
                <p className="mb-3 text-xs font-medium text-amber-400">
                  Symulator 2.5D · Windows (.exe) · Grafika proceduralna
                </p>
                <h1
                  className="font-display text-white font-extrabold leading-[1.02] tracking-tight"
                  style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
                >
                  Zbuduj miejski parking. Holuj tych, którzy łamią zasady.
                </h1>
                <p className="mt-5 text-[15px] leading-relaxed text-slate-300 max-w-[46ch]">
                  Projektujesz plac na siatce od żwiru po centrum EV z myjnią i panelami solarnymi.
                  Gdy kierowca przekroczy czas lub zajmie miejsce specjalne, wsiadasz do holownika
                  i wieziesz auto 2 km przez miasto na parking policyjny.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#pobierz"
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" />
                  Pobierz na Windows (.exe)
                </a>
                <a
                  href="#funkcje"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
                >
                  Zobacz funkcje
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Live Interactive 2.5D Game Canvas — NO AI IMAGES */}
            <div className="flex flex-col lg:col-span-7">
              <div className="relative flex-1 overflow-hidden rounded-xl border border-white/12 bg-[#111822] min-h-[300px] lg:min-h-[380px]">
                <canvas
                  ref={canvasRef}
                  className="block h-full w-full"
                  aria-label="Podgląd na żywo silnika 2.5D gry Parking Manager"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0c1117]/85 via-[#0c1117]/35 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-[#0c1117]/85 p-1 border border-white/10 backdrop-blur-sm">
                    {(['spring', 'summer', 'autumn', 'winter'] as Season[]).map((se) => (
                      <button
                        key={se}
                        onClick={() => setPreviewSeason(se)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          previewSeason === se
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {SEASON_INFO[se].name}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setPreviewNight((n) => !n)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0c1117]/85 px-3 py-1.5 text-xs font-medium text-slate-200 border border-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {previewNight ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-sky-300" />}
                    {previewNight ? 'Dzień' : 'Noc'}
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-400">
                Podgląd z silnika 2.5D aplikacji desktopowej — bez renderów i grafik AI. Gra instalowana lokalnie na Windowsie.
              </p>
            </div>
          </div>

          {/* 4-column unboxed spec strip below hero split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-7 md:grid-cols-4">
            <div>
              <div className="font-mono-num text-2xl font-bold text-white">2.5D</div>
              <div className="mt-1 text-xs text-slate-400">Kamera z góry z głębią budynków i cieniami</div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-bold text-white">5 poziomów</div>
              <div className="mt-1 text-xs text-slate-400">Od placu żwirowego po Centrum Mobilności</div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-bold text-white">2,0 km</div>
              <div className="mt-1 text-xs text-slate-400">Ręczna trasa holowania przez miasto z GPS</div>
            </div>
            <div>
              <div className="font-mono-num text-2xl font-bold text-white">Windows .exe</div>
              <div className="mt-1 text-xs text-slate-400">Paczka Tauri v2 (NSIS oraz MSI)</div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Asymmetric Bento Grid */}
        <section id="funkcje" className="border-t border-white/10 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-4xl font-bold tracking-tight text-white">
              Co znajdziesz w środku
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Pełna pętla zarządzania placem połączona ze zręcznościową jazdą holownikiem po ulicach miasta.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* 01 wide card */}
            <article className="lg:col-span-2 rounded-xl border border-white/10 bg-[#131a24] p-7">
              <h3 className="text-lg font-semibold text-white">
                01. Projektowanie placu na siatce
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 max-w-[60ch]">
                Każde pole możesz przesuwać, usuwać i rozbudowywać. Wyznaczasz drogi dojazdowe,
                dodatkowe wyjazdy na godziny szczytu, miejsca dla osób z niepełnosprawnościami,
                rodzinne, VIP, ładowarki EV, stojaki rowerowe, paczkomat, kiosk kawowy oraz myjnię.
              </p>

              {/* Inline SVG road & bay schematic */}
              <div className="mt-6">
                <svg
                  viewBox="0 0 600 132"
                  className="w-full h-auto rounded-lg border border-white/10 bg-[#0d131b]"
                  aria-label="Schemat siatki parkingu"
                >
                  <rect x="18" y="18" width="564" height="96" rx="4" fill="#1b232f" />
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                    const x = 32 + i * 78;
                    const colors = ['#e2e8f0', '#3b82f6', '#ec4899', '#10b981', '#10b981', '#f59e0b', '#38bdf8'];
                    const labels = ['ZWYKŁE', 'NIEPEŁN.', 'RODZINNE', 'EV', 'EV', 'VIP', 'MYJNIA'];
                    return (
                      <g key={i}>
                        <rect
                          x={x}
                          y={30}
                          width="66"
                          height="56"
                          fill="rgba(255,255,255,0.03)"
                          stroke={colors[i]}
                          strokeWidth="1.5"
                        />
                        <text x={x + 33} y={62} textAnchor="middle" fill={colors[i]} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          {labels[i]}
                        </text>
                      </g>
                    );
                  })}
                  <line x1="32" y1="98" x2="568" y2="98" stroke="rgba(248,250,252,0.28)" strokeDasharray="12 10" strokeWidth="1.5" />
                </svg>
              </div>
            </article>

            {/* 02 narrow card */}
            <article className="rounded-xl border border-white/10 bg-[#131a24] p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  02. Ręczne holowanie
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Fizyka z bezwładnością przyczepionego pojazdu, sygnalizacja świetlna,
                  ruch uliczny, piesi i pasek uszkodzeń wpływający na wypłatę.
                </p>
              </div>

              <div className="mt-6">
                <svg viewBox="0 0 260 92" className="w-full h-auto rounded-lg border border-white/10 bg-[#0d131b]" aria-label="Schemat holownika i przyczepionego auta">
                  <line x1="0" y1="46" x2="260" y2="46" stroke="rgba(255,255,255,0.12)" strokeDasharray="8 8" strokeWidth="1.5" />
                  {/* Towed car */}
                  <rect x="28" y="28" width="66" height="36" rx="5" fill="#d94848" stroke="#fca5a5" strokeWidth="1.2" />
                  <rect x="44" y="33" width="32" height="26" rx="2" fill="#1e293b" />
                  {/* Tow cable */}
                  <line x1="94" y1="46" x2="128" y2="46" stroke="#fbbf24" strokeWidth="2.5" />
                  {/* Tow truck */}
                  <rect x="128" y="26" width="84" height="40" rx="5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.2" />
                  <rect x="180" y="31" width="24" height="30" rx="2" fill="#0f172a" />
                  {/* GPS arrow */}
                  <path d="M222 46 L244 46 M236 38 L244 46 L236 54" fill="none" stroke="#34d399" strokeWidth="2.5" />
                </svg>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num text-slate-300">
                  <span>W/A/S/D Jazda</span>
                  <span>Spacja Ręczny</span>
                  <span>E Podepnij</span>
                  <span>H Klakson</span>
                </div>
              </div>
            </article>

            {/* 03 narrow card */}
            <article className="rounded-xl border border-white/10 bg-[#131a24] p-7">
              <h3 className="text-lg font-semibold text-white">
                03. Cennik i eventy miejskie
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Ustawiasz stawki godzinowe, cenę ładowania EV, mandaty i abonamenty.
                Podczas meczu, koncertu lub targów rośnie tolerancja wyższych cen.
              </p>
              <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Stawka godzinowa</span>
                  <span className="font-mono-num text-white">8,00 zł/h</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Ładowanie EV</span>
                  <span className="font-mono-num text-white">2,80 zł/kWh</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Mandat za miejsce specjalne</span>
                  <span className="font-mono-num text-amber-400">350 zł</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Bonus podczas meczu</span>
                  <span className="font-mono-num text-emerald-400">+90% ruchu</span>
                </div>
              </div>
            </article>

            {/* 04 wide card */}
            <article className="lg:col-span-2 rounded-xl border border-white/10 bg-[#131a24] p-7">
              <h3 className="text-lg font-semibold text-white">
                04. Flota holowników, paliwo, blokady kół i radio
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 max-w-[62ch]">
                Przechodzisz od lekkiego holownika miejskiego przez lawetę platformową po ciężki holownik
                z premią za SUV-y i wraki. Po drodze tankujesz i naprawiasz pojazd w warsztacie, zakładasz
                blokady na koła, podglądasz bilety kierowców oraz przełączasz wbudowane radio miejskie
                generowane przez Web Audio (Lo-Fi, Funk, Synth).
              </p>
              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3 text-xs">
                <div>
                  <div className="font-semibold text-white">Holownik miejski</div>
                  <div className="mt-1 text-slate-400">Zwinny model startowy do zwykłych aut</div>
                </div>
                <div>
                  <div className="font-semibold text-sky-300">Laweta platformowa</div>
                  <div className="mt-1 text-slate-400">-35% uszkodzeń holowanego pojazdu</div>
                </div>
                <div>
                  <div className="font-semibold text-amber-400">Ciężki holownik</div>
                  <div className="mt-1 text-slate-400">Premia za SUV-y, busy i wraki w okolicy</div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Levels progression selector */}
        <section id="poziomy" className="border-t border-white/10 py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-display text-4xl font-bold tracking-tight text-white">
                Rozwój parkingu
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Wybierz etap, aby zobaczyć układ placu i odblokowywaną infrastrukturę.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#131a24] p-1 self-start">
              {[1, 2, 3, 4].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedLevel(lvl)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Poziom {lvl === 4 ? '4+' : lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-white/10 bg-[#131a24] p-7 lg:col-span-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-amber-400">
                  Poziom {activeLevelDef.level === 4 ? '4+' : activeLevelDef.level} · {activeLevelDef.subtitle}
                </p>
                <h3 className="mt-2 font-display text-3xl font-bold text-white">
                  {activeLevelDef.name}
                </h3>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                  {activeLevelDef.unlocks.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between text-xs text-slate-400">
                <span>Wymagane doświadczenie</span>
                <span className="font-mono-num text-white">{activeLevelDef.xpRequired} XP</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <LevelBlueprintSvg level={selectedLevel} />
            </div>
          </div>
        </section>

        {/* Seasons & Interactive Sign Customizer */}
        <section id="pory" className="border-t border-white/10 py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="font-display text-4xl font-bold tracking-tight text-white">
                Pory roku i pogoda
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Co dwa dni gry zmienia się pora roku, wpływając na wygląd miasta, czystość i przyczepność.
              </p>

              <div className="mt-7 divide-y divide-white/10 border-y border-white/10">
                {SEASON_DETAILS.map((row) => (
                  <button
                    key={row.id}
                    onClick={() => setPreviewSeason(row.id)}
                    className="w-full py-4 text-left transition-colors hover:bg-white/[0.03] px-2 -mx-2 rounded-md cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-sm font-semibold text-white">{row.name}</span>
                      <span className="font-mono-num text-xs text-amber-400">{row.grip}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{row.effect}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Sign / Branding Preview */}
            <div className="rounded-xl border border-white/10 bg-[#131a24] p-7 lg:col-span-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                  Własny szyld parkingu
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Sprawdź, jak Twoja nazwa i neony będą wyglądać nad wjazdem (widoczne także w podglądzie na górze).
                </p>

                {/* Neon Marquee Preview */}
                <div
                  className="mt-6 flex items-center justify-center gap-3 rounded-lg border px-5 py-6 bg-[#0b1016]"
                  style={{
                    borderColor: signNeon === 'off' ? 'rgba(148,163,184,0.35)' : `${neonColor}aa`,
                    boxShadow: signNeon === 'off' ? 'none' : `0 0 28px ${neonColor}2b, inset 0 0 22px ${neonColor}14`,
                  }}
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-md border font-display text-2xl font-extrabold"
                    style={{
                      color: signNeon === 'off' ? '#e2e8f0' : neonColor,
                      borderColor: signNeon === 'off' ? 'rgba(148,163,184,0.4)' : `${neonColor}88`,
                    }}
                  >
                    {signSymbol}
                  </span>
                  <span
                    className="font-display text-3xl font-extrabold tracking-wide truncate"
                    style={{
                      color: signNeon === 'off' ? '#e2e8f0' : neonColor,
                      textShadow: signNeon === 'off' ? 'none' : `0 0 14px ${neonColor}66`,
                    }}
                  >
                    {signName.trim() || 'Parking Centrum'}
                  </span>
                </div>

                {/* Controls */}
                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="sign-name-input" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nazwa parkingu
                    </label>
                    <input
                      id="sign-name-input"
                      type="text"
                      maxLength={22}
                      value={signName}
                      onChange={(e) => setSignName(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0c1117] px-3.5 py-2 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="block text-xs font-medium text-slate-300 mb-1.5">Symbol</span>
                      <div className="flex items-center gap-1.5">
                        {LOGO_SYMBOLS.map((sym) => (
                          <button
                            key={sym}
                            onClick={() => setSignSymbol(sym)}
                            className={`h-9 w-9 rounded-md border text-sm font-bold transition-colors cursor-pointer ${
                              signSymbol === sym
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                                : 'border-white/12 bg-[#0c1117] text-slate-300 hover:text-white'
                            }`}
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-slate-300 mb-1.5">Linie miejsc</span>
                      <div className="flex items-center gap-2">
                        {BRAND_LINE_COLORS.map((c) => (
                          <button
                            key={c.value}
                            onClick={() => setSignLineColor(c.value)}
                            aria-label={`Kolor linii: ${c.name}`}
                            className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                              signLineColor === c.value ? 'border-white scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-300 mb-1.5">Styl neonu</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(NEON_PRESETS) as NeonStyle[]).map((styleKey) => (
                        <button
                          key={styleKey}
                          onClick={() => setSignNeon(styleKey)}
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            signNeon === styleKey
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-white/10 bg-[#0c1117] text-slate-400 hover:text-white'
                          }`}
                        >
                          {NEON_PRESETS[styleKey].name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Download & Desktop Installation Section */}
        <section id="pobierz" className="border-t border-white/10 py-16">
          <div className="rounded-xl border border-white/12 bg-[#131a24] p-8 md:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <h2 className="font-display text-4xl font-bold tracking-tight text-white">
                  Pobierz aplikację na Windows (.exe)
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 max-w-[60ch]">
                  Parking Manager to samodzielna gra desktopowa na komputer (nie jest grą przeglądarkową),
                  działająca w pełni offline z automatycznym zapisem i eksportem do pliku <code className="font-mono-num text-white">.json</code>.
                  Paczki budowane są automatycznie przez <strong>Tauri v2</strong> w GitHub Actions
                  (<code className="font-mono-num text-amber-300">.github/workflows/build-windows.yml</code>).
                </p>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0b1016] px-4 py-3">
                  <code className="font-mono-num text-xs text-slate-200 truncate">
                    npm install --legacy-peer-deps &amp;&amp; npm run tauri:build
                  </code>
                  <button
                    onClick={handleCopyBuildCmd}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCmd ? 'Skopiowano' : 'Kopiuj'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-lg border border-white/10 bg-[#0b1016] p-5">
                <h3 className="text-sm font-semibold text-white">Jak zainstalować na komputerze</h3>
                <ol className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-slate-300">
                  <li>
                    <span className="font-mono-num text-amber-400 mr-2">01.</span>
                    Pobierz artefakt <span className="font-mono-num text-white">Parking-Manager-Windows-x64</span> z zakładki Actions lub Releases na GitHubie.
                  </li>
                  <li>
                    <span className="font-mono-num text-amber-400 mr-2">02.</span>
                    Uruchom plik <span className="font-mono-num text-white">parking-manager.exe</span> albo instalator <strong>NSIS</strong> (<span className="font-mono-num">.exe</span>) lub <strong>MSI</strong>.
                  </li>
                  <li>
                    <span className="font-mono-num text-amber-400 mr-2">03.</span>
                    Graj bez połączenia z internetem na Windows 10/11 (64-bit).
                  </li>
                </ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href="https://github.com/GraczNotFoundPL/Parking-Manager/actions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Pobierz z Actions
                  </a>
                  <a
                    href="https://github.com/GraczNotFoundPL/Parking-Manager/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/5 whitespace-nowrap"
                  >
                    Releases
                  </a>
                </div>
                <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
                  Okno 1440×900 (min. 1024×680) · WebView2 Runtime · Tauri v2
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <span className="font-display text-lg font-bold text-white">Parking Manager</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Aplikacja desktopowa Windows (Tauri v2)</span>
            <span aria-hidden="true">·</span>
            <span>Grafika proceduralna 2.5D bez grafik AI</span>
            <span aria-hidden="true">·</span>
            <span>2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
