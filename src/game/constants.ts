import {
  BuildTool,
  CityBuilding,
  CityMapData,
  GridTile,
  StreetLamp,
  SurfaceType,
  TileKind,
  TreeProp,
} from './types';

export const SAVE_KEY = 'parking_manager_save_v1';
export const SAVE_VERSION = 1;

export const TILE_SIZE = 68;
export const BASE_COLS = 12;
export const BASE_ROWS = 8;
export const EXPANDED_COLS = 16;
export const EXPANDED_ROWS = 10;

// City geometry — spacious blocks so even expanded 16x10 lot fits cleanly inside (bx=0, by=0)
export const ROAD_WIDTH = 136;
export const V_ROADS = [480, 1800, 3120, 4440];
export const H_ROADS = [480, 1420, 2360, 3300];
export const WORLD_WIDTH = 4920;
export const WORLD_HEIGHT = 3780;

// Visual distance scaling: ~4400px driving route displays as ~2.0 km on GPS
export const WORLD_PX_PER_KM = 2200;

// Parking lot placed cleanly in block (bx=0, by=0): interior [548..1732] x [548..1352]
export const LOT_ORIGIN_X = V_ROADS[0] + ROAD_WIDTH / 2 + 48; // 596
export const LOT_ORIGIN_Y = H_ROADS[0] + ROAD_WIDTH / 2 + 48; // 596

// Police impound sits in the far south-east block (bx=2, by=2) (~2.0 km via streets)
export const IMPOUND_ZONE = {
  x: V_ROADS[2] + ROAD_WIDTH / 2 + 390,
  y: H_ROADS[2] + ROAD_WIDTH / 2 + 90,
  w: 580,
  h: 440,
};

// Fuel & repair workshop located conveniently on the block east of the parking lot (bx=1, by=0)
export const SERVICE_ZONE = {
  x: V_ROADS[1] + ROAD_WIDTH / 2 + 44,
  y: H_ROADS[0] + ROAD_WIDTH / 2 + 44,
  w: 360,
  h: 240,
};

export const TOW_TRUCK_MODELS: Record<
  'standard' | 'flatbed' | 'heavy',
  {
    name: string;
    cost: number;
    speedMult: number;
    armorMult: number;
    damageCut: number;
    bonusBig: number;
    desc: string;
    bodyColor: string;
  }
> = {
  standard: {
    name: 'Holownik miejski',
    cost: 0,
    speedMult: 1.0,
    armorMult: 1.0,
    damageCut: 1.0,
    bonusBig: 0,
    desc: 'Zwinny i oszczędny. Idealny do aut osobowych.',
    bodyColor: '#fbbf24',
  },
  flatbed: {
    name: 'Laweta platformowa',
    cost: 4500,
    speedMult: 1.08,
    armorMult: 0.78,
    damageCut: 0.65,
    bonusBig: 120,
    desc: 'Stabilna platforma. -35% uszkodzeń holowanego auta.',
    bodyColor: '#38bdf8',
  },
  heavy: {
    name: 'Ciężki holownik',
    cost: 8500,
    speedMult: 1.15,
    armorMult: 0.55,
    damageCut: 0.55,
    bonusBig: 280,
    desc: 'Maksymalna wytrzymałość i premia za SUV-y, busy oraz wraki.',
    bodyColor: '#f97316',
  },
};

export const SEASON_INFO: Record<
  'spring' | 'summer' | 'autumn' | 'winter',
  { name: string; badge: string; gripMult: number }
> = {
  spring: { name: 'Wiosna', badge: 'Wiosna', gripMult: 1.0 },
  summer: { name: 'Lato', badge: 'Lato', gripMult: 1.02 },
  autumn: { name: 'Jesień', badge: 'Jesień', gripMult: 0.93 },
  winter: { name: 'Zima', badge: 'Zima', gripMult: 0.8 },
};

export const CITY_EVENT_TEMPLATES = [
  {
    title: 'Mecz na stadionie',
    description: 'Tłum kibiców szuka miejsc — wyższe ceny nie psują oceny!',
    demandMult: 1.9,
    priceTolerance: 8,
    duration: 75,
  },
  {
    title: 'Koncert w centrum',
    description: 'Ogromny ruch wieczorny i większa tolerancja stawek.',
    demandMult: 1.8,
    priceTolerance: 7,
    duration: 70,
  },
  {
    title: 'Targi motoryzacyjne',
    description: 'Więcej aut EV, VIP i SUV — świetny czas na bonusy.',
    demandMult: 1.75,
    priceTolerance: 9,
    duration: 80,
  },
  {
    title: 'Festiwal miejski',
    description: 'Szczytowy napływ kierowców przez cały dzień.',
    demandMult: 1.7,
    priceTolerance: 6,
    duration: 65,
  },
];

export const BRAND_LINE_COLORS = [
  { name: 'Biały', value: '#e2e8f0' },
  { name: 'Żółty', value: '#facc15' },
  { name: 'Niebieski', value: '#60a5fa' },
  { name: 'Szmaragd', value: '#34d399' },
  { name: 'Pomarańcz', value: '#fb923c' },
];

export const NEON_PRESETS: Record<'amber' | 'sky' | 'rose' | 'emerald' | 'off', { name: string; color: string }> = {
  amber: { name: 'Złoty neon', color: '#f59e0b' },
  sky: { name: 'Błękitny LED', color: '#38bdf8' },
  rose: { name: 'Różowy neon', color: '#f43f5e' },
  emerald: { name: 'Szmaragd LED', color: '#10b981' },
  off: { name: 'Klasyczny (bez neonu)', color: '#94a3b8' },
};

export const LOGO_SYMBOLS = ['P', '★', '◆', '⚡', 'C'];

export interface LevelDef {
  level: number;
  name: string;
  subtitle: string;
  xpRequired: number;
  rewardCash: number;
  unlocks: string[];
}

export const LEVELS: LevelDef[] = [
  {
    level: 1,
    name: 'Plac żwirowy',
    subtitle: 'Startowy kawałek ziemi',
    xpRequired: 0,
    rewardCash: 0,
    unlocks: ['Zwykłe miejsca', 'Drogi wewnętrzne', 'Ręczna budka kasowa'],
  },
  {
    level: 2,
    name: 'Utwardzony parking',
    subtitle: 'Asfalt lub kostka brukowa',
    xpRequired: 350,
    rewardCash: 4500,
    unlocks: ['Asfalt i kostka brukowa', 'Miejsca dla niepełnosprawnych', 'Miejsca dla rodziców z dziećmi'],
  },
  {
    level: 3,
    name: 'Nowoczesny parking',
    subtitle: 'Automatyka i elektromobilność',
    xpRequired: 950,
    rewardCash: 9500,
    unlocks: ['Parkomaty', 'Automatyczne szlabany', 'Ładowarki EV'],
  },
  {
    level: 4,
    name: 'Parking Premium',
    subtitle: 'Pełna infrastruktura miejska',
    xpRequired: 1900,
    rewardCash: 16000,
    unlocks: ['Powiększenie terenu (16×10)', 'Miejsca VIP', 'Zadaszenie / panele solarne', 'Oświetlenie nocne i CCTV', 'Myjnia samochodowa'],
  },
  {
    level: 5,
    name: 'Centrum Mobilności',
    subtitle: 'Prestiżowy obiekt 5-gwiazdkowy',
    xpRequired: 3400,
    rewardCash: 25000,
    unlocks: ['Maksymalny napływ klientów', 'Premia +20% do reputacji'],
  },
];

export const SURFACE_INFO: Record<SurfaceType, { name: string; cost: number; minLevel: number; ratingBonus: number; desc: string }> = {
  dirt: {
    name: 'Ziemia i żwir',
    cost: 0,
    minLevel: 1,
    ratingBonus: 0,
    desc: 'Podstawowa nawierzchnia startowa. Szybciej się brudzi.',
  },
  asphalt: {
    name: 'Asfalt z liniami',
    cost: 3200,
    minLevel: 2,
    ratingBonus: 1.4,
    desc: 'Czysty, wytrzymały asfalt i wyraźne oznakowanie poziome.',
  },
  cobblestone: {
    name: 'Kostka brukowa',
    cost: 5200,
    minLevel: 2,
    ratingBonus: 1.9,
    desc: 'Estetyczna kostka premium podnosząca ocenę i czystość.',
  },
};

export interface BuildToolDef {
  id: BuildTool;
  label: string;
  cost: number;
  minLevel: number;
  category: 'nav' | 'layout' | 'spots' | 'tech' | 'premium';
  tileKind?: TileKind;
  desc: string;
}

export const BUILD_TOOLS: BuildToolDef[] = [
  { id: 'select', label: 'Zaznacz', cost: 0, minLevel: 1, category: 'nav', desc: 'Podgląd pojazdu lub naprawa' },
  { id: 'move', label: 'Przesuń', cost: 0, minLevel: 1, category: 'nav', desc: 'Przenieś miejsce lub obiekt' },
  { id: 'erase', label: 'Usuń', cost: 0, minLevel: 1, category: 'nav', desc: 'Usuń element (zwrot 50%)' },

  { id: 'road', label: 'Droga', cost: 120, minLevel: 1, category: 'layout', tileKind: 'road', desc: 'Droga dojazdowa' },
  { id: 'exit', label: 'Wyjazd', cost: 600, minLevel: 2, category: 'layout', tileKind: 'exit', desc: 'Dodatkowy wyjazd rozładowujący korki' },
  { id: 'bike_rack', label: 'Rowery', cost: 320, minLevel: 1, category: 'layout', tileKind: 'bike_rack', desc: 'Stojaki na rowery i skutery (+dochód i ocena)' },
  { id: 'spot_regular', label: 'Zwykłe', cost: 260, minLevel: 1, category: 'spots', tileKind: 'spot_regular', desc: 'Standardowe miejsce' },
  { id: 'spot_disabled', label: 'Niepełnospr.', cost: 480, minLevel: 2, category: 'spots', tileKind: 'spot_disabled', desc: 'Szersze, bonus reputacji i wysoki mandat' },
  { id: 'spot_family', label: 'Rodzinne', cost: 480, minLevel: 2, category: 'spots', tileKind: 'spot_family', desc: 'Dla rodziców z dziećmi, bonus reputacji' },
  { id: 'parcel_locker', label: 'Paczkomat', cost: 950, minLevel: 2, category: 'tech', tileKind: 'parcel_locker', desc: 'Stały dochód z odbiorów paczek' },
  { id: 'spot_ev', label: 'Ładowarka EV', cost: 1350, minLevel: 3, category: 'spots', tileKind: 'spot_ev', desc: 'Stacja ładowania aut elektrycznych' },
  { id: 'coffee_kiosk', label: 'Kiosk kawa', cost: 1450, minLevel: 3, category: 'tech', tileKind: 'coffee_kiosk', desc: 'Dochód od kierowców i wyższa ocena' },
  { id: 'spot_vip', label: 'VIP', cost: 1900, minLevel: 4, category: 'spots', tileKind: 'spot_vip', desc: 'Strefa premium z wyższą stawką' },

  { id: 'pay_machine', label: 'Parkomat', cost: 1200, minLevel: 3, category: 'tech', tileKind: 'pay_machine', desc: 'Przyspiesza płatności i zmniejsza kolejki' },
  { id: 'barrier', label: 'Szlaban', cost: 1500, minLevel: 3, category: 'tech', tileKind: 'barrier', desc: 'Automatyczny szlaban na drodze wjazd/wyjazd' },
  { id: 'lamp', label: 'Latarnia', cost: 450, minLevel: 4, category: 'premium', tileKind: 'lamp', desc: 'Oświetlenie nocne i bezpieczeństwo' },
  { id: 'cctv', label: 'Monitoring', cost: 780, minLevel: 4, category: 'premium', tileKind: 'cctv', desc: 'Kamera CCTV podnosi bezpieczeństwo' },
  { id: 'solar_canopy', label: 'Solar dach', cost: 950, minLevel: 4, category: 'premium', tileKind: 'solar_canopy', desc: 'Zadaszenie i obniżenie kosztów prądu' },
  { id: 'car_wash', label: 'Myjnia', cost: 3400, minLevel: 4, category: 'premium', tileKind: 'car_wash', desc: 'Automatyczna myjnia generująca przychód' },
];

export const VIOLATION_LABELS: Record<string, string> = {
  overstay: 'Przekroczony czas',
  wrong_disabled: 'Brak karty niepełnospr.',
  wrong_family: 'Brak uprawnień rodzinnych',
  wrong_ev: 'Blokuje ładowarkę EV',
  blocking: 'Blokuje przejazd',
  unpaid_escape: 'Ucieczka bez opłaty',
  wreck: 'Wrak w okolicy',
};

export const CAR_COLORS = [
  { body: '#d94848', accent: '#992222' },
  { body: '#2f6db5', accent: '#1e4678' },
  { body: '#e5e7eb', accent: '#9ca3af' },
  { body: '#272c35', accent: '#111419' },
  { body: '#d99026', accent: '#965f12' },
  { body: '#2e8f6e', accent: '#1a5a44' },
  { body: '#6c7a89', accent: '#424c56' },
  { body: '#8b4d7c', accent: '#5a2f50' },
  { body: '#3e8e9e', accent: '#255863' },
  { body: '#c9c2ae', accent: '#8e8775' },
];

export const POLISH_PLATES = [
  'WA 4821K', 'KR 7742G', 'PO 1903M', 'GD 6124T', 'WR 3389P',
  'LU 5047S', 'SC 8291A', 'BI 2410N', 'DW 9513E', 'WZ 6674R',
  'EL 1185F', 'ZS 4702C', 'NO 7329B', 'SK 3846J', 'WI 8052L',
];

export function createInitialGrid(cols: number, rows: number): GridTile[][] {
  const grid: GridTile[][] = [];
  for (let y = 0; y < rows; y++) {
    const row: GridTile[] = [];
    for (let x = 0; x < cols; x++) {
      row.push({
        x,
        y,
        kind: 'empty',
        hasCanopy: false,
        hasLamp: false,
        hasCctv: false,
        broken: false,
        repairTimer: 0,
        dirt: 0.25,
      });
    }
    grid.push(row);
  }

  // Entry & Exit along the top row connecting to H_ROADS[0]
  grid[0][2].kind = 'entry';
  grid[0][8].kind = 'exit';
  grid[0][9].kind = 'booth'; // Manual cashier booth on Level 1!

  // Internal dirt access road loop
  for (let x = 1; x <= 10; x++) {
    grid[2][x].kind = 'road';
    grid[5][x].kind = 'road';
  }
  for (let y = 1; y <= 5; y++) {
    grid[y][2].kind = 'road';
    grid[y][8].kind = 'road';
  }
  grid[3][1].kind = 'road';
  grid[4][1].kind = 'road';
  grid[3][10].kind = 'road';
  grid[4][10].kind = 'road';

  // Starter regular spots
  const starterSpots = [
    [3, 1], [4, 1], [5, 1], [6, 1],
    [3, 3], [4, 3], [5, 3], [6, 3], [7, 3],
    [3, 4], [4, 4], [5, 4], [6, 4], [7, 4],
    [3, 6], [4, 6], [5, 6], [6, 6], [7, 6],
  ];
  for (const [sx, sy] of starterSpots) {
    if (grid[sy]?.[sx]) {
      grid[sy][sx].kind = 'spot_regular';
    }
  }

  return grid;
}

export function buildCityMap(): CityMapData {
  const buildings: CityBuilding[] = [];
  const lamps: StreetLamp[] = [];
  const trees: TreeProp[] = [];

  // Deterministic pseudo-random helper so city looks hand-crafted every run
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const palettes: Record<CityBuilding['style'], { roof: string; wall: string; accent: string }[]> = {
    residential: [
      { roof: '#7c5c50', wall: '#5e453b', accent: '#a87d6d' },
      { roof: '#8c6e59', wall: '#634d3e', accent: '#b79780' },
      { roof: '#697278', wall: '#4a5258', accent: '#94a0a8' },
    ],
    office: [
      { roof: '#4e5d6c', wall: '#323f4d', accent: '#7c9cb8' },
      { roof: '#5a6875', wall: '#3c4854', accent: '#9eb4c7' },
    ],
    commercial: [
      { roof: '#6f655c', wall: '#4d453d', accent: '#f59e0b' },
      { roof: '#5b5663', wall: '#3d3945', accent: '#38bdf8' },
      { roof: '#52635d', wall: '#36443f', accent: '#34d399' },
    ],
    industrial: [
      { roof: '#5d6266', wall: '#40454a', accent: '#d97706' },
      { roof: '#6b6760', wall: '#4a4742', accent: '#9ca3af' },
    ],
    police: [
      { roof: '#2d3f59', wall: '#1f2d42', accent: '#3b82f6' },
    ],
  };

  const neonColors = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981'];
  const shopLabels = ['SKLEP', 'KAFE', 'BISTRO', 'SERWIS', 'HOTEL', 'BANK', 'GALERIA', 'BIURA', 'APTEKA', 'KINO'];

  // Fill every block formed by V_ROADS x H_ROADS (except parking lot block & police impound block)
  for (let bx = 0; bx < V_ROADS.length - 1; bx++) {
    for (let by = 0; by < H_ROADS.length - 1; by++) {
      const left = V_ROADS[bx] + ROAD_WIDTH / 2 + 34;
      const right = V_ROADS[bx + 1] - ROAD_WIDTH / 2 - 34;
      const top = H_ROADS[by] + ROAD_WIDTH / 2 + 34;
      const bottom = H_ROADS[by + 1] - ROAD_WIDTH / 2 - 34;
      const bw = right - left;
      const bh = bottom - top;

      // Parking lot block (bx = 0, by = 0) — keep completely open for 12x8 and expanded 16x10 lot
      if (bx === 0 && by === 0) {
        continue;
      }

      // Gas station & repair workshop block (bx = 1, by = 0) — leave north-west open for SERVICE_ZONE
      if (bx === 1 && by === 0) {
        buildings.push({
          x: left + 430,
          y: top + 16,
          w: bw - 446,
          h: 220,
          height: 36,
          roofColor: '#4b5563',
          wallColor: '#374151',
          accentColor: '#10b981',
          style: 'industrial',
          label: 'SERWIS',
          hasNeon: true,
          neonColor: '#10b981',
          windowsRows: 2,
          windowsCols: 4,
          acUnits: [{ rx: 40, ry: 30, rw: 28, rh: 18 }],
        });
        buildings.push({
          x: left + 16,
          y: top + 340,
          w: bw * 0.45,
          h: bh - 360,
          height: 48,
          roofColor: '#6f655c',
          wallColor: '#4d453d',
          accentColor: '#f59e0b',
          style: 'commercial',
          label: 'MARKET',
          hasNeon: true,
          neonColor: '#f59e0b',
          windowsRows: 2,
          windowsCols: 4,
          acUnits: [{ rx: 32, ry: 28, rw: 26, rh: 18 }],
        });
        for (let i = 0; i < 4; i++) {
          trees.push({ x: right - 260 + i * 64, y: bottom - 70, r: 22, shade: i % 2 === 0 ? '#356644' : '#3d744d' });
        }
        continue;
      }

      // Police impound block (bx = 2, by = 2) — place Police HQ next to the fenced impound zone
      if (bx === 2 && by === 2) {
        buildings.push({
          x: left + 16,
          y: top + 16,
          w: 280,
          h: 220,
          height: 58,
          roofColor: palettes.police[0].roof,
          wallColor: palettes.police[0].wall,
          accentColor: '#3b82f6',
          style: 'police',
          label: 'POLICJA',
          hasNeon: true,
          neonColor: '#3b82f6',
          windowsRows: 3,
          windowsCols: 5,
          acUnits: [{ rx: 36, ry: 32, rw: 34, rh: 22 }, { rx: 190, ry: 40, rw: 36, rh: 24 }],
        });
        buildings.push({
          x: left + 16,
          y: top + 276,
          w: 280,
          h: 200,
          height: 40,
          roofColor: '#3b4a5e',
          wallColor: '#253140',
          accentColor: '#60a5fa',
          style: 'office',
          label: 'DYŻURKA',
          windowsRows: 2,
          windowsCols: 4,
          acUnits: [{ rx: 40, ry: 30, rw: 26, rh: 18 }],
        });
        for (let i = 0; i < 4; i++) {
          trees.push({ x: left + 40 + i * 74, y: bottom - 55, r: 24, shade: i % 2 === 0 ? '#336141' : '#3a704a' });
        }
        continue;
      }

      // Split block into 2x2 or 1x2 extruded buildings
      const splitX = rand() > 0.35;
      const splitY = rand() > 0.35;
      const gap = 28;
      const cells: { x: number; y: number; w: number; h: number }[] = [];

      if (splitX && splitY) {
        const hw = (bw - gap) / 2;
        const hh = (bh - gap) / 2;
        cells.push(
          { x: left, y: top, w: hw, h: hh },
          { x: left + hw + gap, y: top, w: hw, h: hh },
          { x: left, y: top + hh + gap, w: hw, h: hh },
          { x: left + hw + gap, y: top + hh + gap, w: hw, h: hh }
        );
      } else if (splitX) {
        const hw = (bw - gap) / 2;
        cells.push({ x: left, y: top, w: hw, h: bh }, { x: left + hw + gap, y: top, w: hw, h: bh });
      } else {
        const hh = (bh - gap) / 2;
        cells.push({ x: left, y: top, w: bw, h: hh }, { x: left, y: top + hh + gap, w: bw, h: hh });
      }

      for (const c of cells) {
        // Leave occasional mini-park plaza with trees
        if (rand() < 0.14) {
          for (let t = 0; t < 4; t++) {
            trees.push({
              x: c.x + 36 + rand() * (c.w - 72),
              y: c.y + 36 + rand() * (c.h - 72),
              r: 20 + rand() * 11,
              shade: rand() > 0.5 ? '#356644' : '#407850',
            });
          }
          continue;
        }
        const styles: CityBuilding['style'][] = ['residential', 'office', 'commercial', 'industrial'];
        const style = styles[Math.floor(rand() * styles.length)];
        const pal = palettes[style][Math.floor(rand() * palettes[style].length)];
        const hasNeon = style === 'commercial' && rand() > 0.35;
        const acCount = 1 + Math.floor(rand() * 3);
        const acUnits = [];
        for (let a = 0; a < acCount; a++) {
          acUnits.push({
            rx: 20 + rand() * Math.max(20, c.w - 64),
            ry: 20 + rand() * Math.max(20, c.h - 60),
            rw: 20 + rand() * 20,
            rh: 16 + rand() * 14,
          });
        }
        buildings.push({
          x: c.x,
          y: c.y,
          w: c.w,
          h: c.h,
          height: 36 + rand() * 58,
          roofColor: pal.roof,
          wallColor: pal.wall,
          accentColor: pal.accent,
          style,
          label: style === 'commercial' ? shopLabels[Math.floor(rand() * shopLabels.length)] : undefined,
          hasNeon,
          neonColor: neonColors[Math.floor(rand() * neonColors.length)],
          windowsRows: 2 + Math.floor(rand() * 3),
          windowsCols: 3 + Math.floor(rand() * 3),
          acUnits,
        });
      }
    }
  }

  // Outer perimeter city blocks
  for (let i = 0; i < V_ROADS.length; i++) {
    const x = V_ROADS[i];
    buildings.push({
      x: x - 180,
      y: 120,
      w: 360,
      h: 280,
      height: 55 + (i % 3) * 18,
      roofColor: i % 2 === 0 ? '#55606b' : '#6e5c53',
      wallColor: i % 2 === 0 ? '#3a434c' : '#4f413a',
      accentColor: '#94a3b8',
      style: 'residential',
      windowsRows: 3,
      windowsCols: 5,
      acUnits: [{ rx: 40, ry: 30, rw: 34, rh: 24 }],
    });
  }

  // Street lamps along intersections and sidewalks
  for (const hy of H_ROADS) {
    for (const vx of V_ROADS) {
      lamps.push({ x: vx - ROAD_WIDTH / 2 - 14, y: hy - ROAD_WIDTH / 2 - 14 });
      lamps.push({ x: vx + ROAD_WIDTH / 2 + 14, y: hy + ROAD_WIDTH / 2 + 14 });
    }
  }

  // Sidewalk trees around the parking lot
  for (let i = 0; i < 6; i++) {
    trees.push({ x: LOT_ORIGIN_X - 24, y: LOT_ORIGIN_Y + 60 + i * 95, r: 16, shade: '#3c704c' });
  }

  return {
    worldWidth: WORLD_WIDTH,
    worldHeight: WORLD_HEIGHT,
    roadWidth: ROAD_WIDTH,
    hRoads: H_ROADS,
    vRoads: V_ROADS,
    buildings,
    lamps,
    trees,
    impoundZone: IMPOUND_ZONE,
    serviceZone: SERVICE_ZONE,
    lotOrigin: { x: LOT_ORIGIN_X, y: LOT_ORIGIN_Y },
    lotEntryWorld: {
      x: LOT_ORIGIN_X + 2.5 * TILE_SIZE,
      y: H_ROADS[0] + ROAD_WIDTH / 2 + 16,
    },
    lotExitWorld: {
      x: LOT_ORIGIN_X + 8.5 * TILE_SIZE,
      y: H_ROADS[0] + ROAD_WIDTH / 2 + 16,
    },
  };
}

export const CITY_MAP = buildCityMap();

export function formatMoney(val: number): string {
  return `${Math.round(val).toLocaleString('pl-PL')} zł`;
}

export function formatClock(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}
