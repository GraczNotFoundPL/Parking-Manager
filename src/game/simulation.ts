import { sound } from './audio';
import {
  BASE_COLS,
  BASE_ROWS,
  BUILD_TOOLS,
  CAR_COLORS,
  CITY_EVENT_TEMPLATES,
  CITY_MAP,
  EXPANDED_COLS,
  EXPANDED_ROWS,
  H_ROADS,
  IMPOUND_ZONE,
  LEVELS,
  LOT_ORIGIN_X,
  LOT_ORIGIN_Y,
  POLISH_PLATES,
  ROAD_WIDTH,
  SEASON_INFO,
  SERVICE_ZONE,
  SURFACE_INFO,
  TILE_SIZE,
  TOW_TRUCK_MODELS,
  V_ROADS,
  VIOLATION_LABELS,
  WORLD_HEIGHT,
  WORLD_PX_PER_KM,
  WORLD_WIDTH,
  createInitialGrid,
} from './constants';
import { saveGame } from './save';
import {
  ActiveEvent,
  AlertItem,
  BuildTool,
  Car,
  CarBodyType,
  DailyLedger,
  GameState,
  GridTile,
  Pedestrian,
  Point,
  SavePayload,
  Season,
  SurfaceType,
  TileKind,
  TowTruckModel,
  TrafficCar,
  TrafficLight,
  ViolationType,
} from './types';

let uidCounter = 1;
const nextId = (prefix: string) => `${prefix}_${uidCounter++}`;

export function isSpotKind(kind: TileKind): boolean {
  return (
    kind === 'spot_regular' ||
    kind === 'spot_disabled' ||
    kind === 'spot_family' ||
    kind === 'spot_ev' ||
    kind === 'spot_vip'
  );
}

export function isDriveableKind(kind: TileKind): boolean {
  return kind === 'road' || kind === 'entry' || kind === 'exit' || kind === 'barrier' || kind === 'car_wash';
}

export function tileToWorldCenter(tx: number, ty: number): Point {
  return {
    x: LOT_ORIGIN_X + (tx + 0.5) * TILE_SIZE,
    y: LOT_ORIGIN_Y + (ty + 0.5) * TILE_SIZE,
  };
}

export function worldToTile(wx: number, wy: number): { x: number; y: number } {
  return {
    x: Math.floor((wx - LOT_ORIGIN_X) / TILE_SIZE),
    y: Math.floor((wy - LOT_ORIGIN_Y) / TILE_SIZE),
  };
}

export function createEmptyLedger(day: number): DailyLedger {
  return {
    day,
    parkingRevenue: 0,
    evRevenue: 0,
    washRevenue: 0,
    addonsRevenue: 0,
    subscriptionRevenue: 0,
    fineRevenue: 0,
    towRevenue: 0,
    maintenanceCost: 0,
    electricityCost: 0,
    repairCost: 0,
    fuelCost: 0,
    guardCost: 0,
    carsServed: 0,
    violationsHandled: 0,
  };
}

function createInitialPedestrians(): Pedestrian[] {
  const peds: Pedestrian[] = [];
  const coats = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#e2e8f0', '#a855f7', '#ec4899', '#64748b'];
  const hairs = ['#27272a', '#78350f', '#d97706', '#52525b', '#451a03'];
  let idx = 0;

  // Along horizontal sidewalks
  for (const hy of H_ROADS) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const minX = 160 + k * 1050;
        const maxX = Math.min(WORLD_WIDTH - 160, minX + 780);
        const dir: 1 | -1 = (k + idx) % 2 === 0 ? 1 : -1;
        peds.push({
          id: nextId('ped'),
          x: minX + Math.random() * (maxX - minX),
          y: hy + side * (ROAD_WIDTH / 2 + 18),
          vx: 0,
          vy: 0,
          angle: dir === 1 ? 0 : Math.PI,
          color: coats[idx % coats.length],
          hairColor: hairs[idx % hairs.length],
          walkPhase: Math.random() * Math.PI * 2,
          axis: 'h',
          dir,
          minCoord: minX,
          maxCoord: maxX,
          scaredTimer: 0,
        });
        idx++;
      }
    }
  }
  return peds;
}

function createTrafficLights(): TrafficLight[] {
  const lights: TrafficLight[] = [];
  for (let ix = 0; ix < V_ROADS.length; ix++) {
    for (let iy = 0; iy < H_ROADS.length; iy++) {
      const alt = (ix + iy) % 2 === 0;
      lights.push({
        ix,
        iy,
        phase: alt ? 'ns_green' : 'ew_green',
        timer: 4 + ((ix * 3 + iy * 5) % 6),
      });
    }
  }
  return lights;
}

function createInitialTraffic(): TrafficCar[] {
  const cars: TrafficCar[] = [];
  const bodies: CarBodyType[] = ['sedan', 'suv', 'hatchback', 'ev', 'van'];
  let idx = 0;

  // Horizontal traffic
  for (let r = 0; r < H_ROADS.length; r++) {
    for (let k = 0; k < 4; k++) {
      const dir: 1 | -1 = k % 2 === 0 ? 1 : -1;
      const laneOffset = dir === 1 ? 30 : -30;
      const col = CAR_COLORS[(idx * 3) % CAR_COLORS.length];
      cars.push({
        id: nextId('traf'),
        body: bodies[idx % bodies.length],
        color: col.body,
        x: 350 + ((k * 1080 + r * 390) % (WORLD_WIDTH - 700)),
        y: H_ROADS[r] + laneOffset,
        angle: dir === 1 ? 0 : Math.PI,
        speed: 140,
        maxSpeed: 135 + (idx % 4) * 18,
        roadAxis: 'h',
        roadIndex: r,
        dir,
        laneOffset,
        braking: false,
      });
      idx++;
    }
  }

  // Vertical traffic
  for (let c = 0; c < V_ROADS.length; c++) {
    for (let k = 0; k < 3; k++) {
      const dir: 1 | -1 = k % 2 === 0 ? 1 : -1;
      const laneOffset = dir === 1 ? -30 : 30;
      const col = CAR_COLORS[(idx * 5) % CAR_COLORS.length];
      cars.push({
        id: nextId('traf'),
        body: bodies[(idx + 2) % bodies.length],
        color: col.body,
        x: V_ROADS[c] + laneOffset,
        y: 350 + ((k * 980 + c * 410) % (WORLD_HEIGHT - 700)),
        angle: dir === 1 ? Math.PI / 2 : -Math.PI / 2,
        speed: 140,
        maxSpeed: 130 + (idx % 4) * 18,
        roadAxis: 'v',
        roadIndex: c,
        dir,
        laneOffset,
        braking: false,
      });
      idx++;
    }
  }
  return cars;
}

export function createInitialGameState(): GameState {
  const grid = createInitialGrid(BASE_COLS, BASE_ROWS);
  const state: GameState = {
    version: 1,
    screen: 'TITLE',
    mode: 'MANAGE',
    paused: false,
    speedMultiplier: 1,
    muted: false,

    money: 6500,
    totalEarned: 0,
    xp: 0,
    level: 1,
    reputation: 68,
    cleanliness: 82,

    day: 1,
    timeOfDay: 510, // 08:30
    season: 'spring',
    snowLevel: 0,
    leafLevel: 0,
    isRaining: false,
    rainIntensity: 0,
    cityEvent: null,
    branding: {
      lotName: 'Parking Centrum',
      logoSymbol: 'P',
      lineColor: '#e2e8f0',
      neonStyle: 'amber',
    },

    surface: 'dirt',
    gridCols: BASE_COLS,
    gridRows: BASE_ROWS,
    grid,

    cars: [],
    traffic: createInitialTraffic(),
    pedestrians: createInitialPedestrians(),
    towTruck: {
      x: LOT_ORIGIN_X + 1.2 * TILE_SIZE,
      y: LOT_ORIGIN_Y + 0.5 * TILE_SIZE,
      vx: 0,
      vy: 0,
      angle: 0,
      speed: 0,
      steerAngle: 0,
      attachedCarId: null,
      damage: 0,
      fuel: 100,
      model: 'standard',
      beaconPhase: 0,
      handbraking: false,
      hornTimer: 0,
      wheelsSkid: [],
      turnSignal: 'none',
    },
    pricing: {
      hourlyRate: 8,
      minFee: 6,
      evRatePerKwh: 2.8,
      fineOverstay: 120,
      fineSpecialSpot: 350,
      fineEvNoCharge: 220,
      promoDiscountPct: 0,
      subscriptionActive: false,
      subscriptionPrice: 32,
      carWashPrice: 28,
    },
    upgrades: {
      towSpeedLevel: 1,
      towArmorLevel: 1,
      hasGuard: false,
      lotExpanded: false,
      autoCleanLevel: 0,
      hasAnpr: false,
      ownedTrucks: ['standard'],
    },
    ratings: {
      overall: 3.4,
      price: 3.8,
      surface: 2.4,
      safety: 3.1,
      cleanliness: 3.9,
      specialSpots: 2.5,
    },
    ledger: createEmptyLedger(1),
    ledgerHistory: [],

    events: [],
    alerts: [],
    floatingTexts: [],
    particles: [],
    dirtTracks: [],
    trafficLights: createTrafficLights(),
    radioStation: 'off',
    rushHourBypassOpen: false,
    cashierWaveTimer: 0,
    policeSirenTimer: 0,
    mapOpen: false,

    activeTool: 'select',
    movingTile: null,
    hoverTile: null,
    selectedCarId: null,

    spawnTimer: 1.5,
    eventTimer: 45,
    autosaveTimer: 15,
    stats: {
      totalCarsServed: 0,
      totalTowed: 0,
      totalFines: 0,
      perfectTows: 0,
    },
    toastMessage: null,
    gpsPath: [],
    gpsDistanceKm: 0,
    daySummaryOpen: false,
    lastDaySummary: null,
  };

  // Seed 4 parked cars on the starter lot so the scene is lively immediately!
  seedInitialParkedCars(state, 4);
  recomputeRatings(state);
  return state;
}

export function applySavePayload(state: GameState, save: SavePayload) {
  state.money = save.money;
  state.totalEarned = save.totalEarned;
  state.xp = save.xp;
  state.level = save.level;
  state.reputation = save.reputation;
  state.cleanliness = save.cleanliness;
  state.day = save.day;
  state.timeOfDay = save.timeOfDay;
  state.surface = save.surface;
  state.gridCols = save.gridCols;
  state.gridRows = save.gridRows;
  state.grid = save.grid;
  state.pricing = { ...state.pricing, ...save.pricing };
  state.upgrades = {
    ...state.upgrades,
    ...save.upgrades,
    ownedTrucks: save.upgrades?.ownedTrucks ?? ['standard'],
    hasAnpr: save.upgrades?.hasAnpr ?? false,
  };
  state.ledger = { ...createEmptyLedger(save.day), ...save.ledger };
  state.ledgerHistory = save.ledgerHistory ?? [];
  state.stats = save.stats ?? state.stats;
  state.cars = [];
  state.alerts = [];
  state.events = [];
  state.towTruck.attachedCarId = null;
  state.towTruck.fuel = save.fuel ?? 100;
  state.towTruck.model = save.towModel ?? 'standard';
  state.radioStation = save.radioStation ?? 'off';
  state.season = save.season ?? 'spring';
  if (save.branding) state.branding = { ...state.branding, ...save.branding };
  state.towTruck.x = LOT_ORIGIN_X + 1.2 * TILE_SIZE;
  state.towTruck.y = LOT_ORIGIN_Y + 0.5 * TILE_SIZE;
  state.towTruck.angle = 0;
  seedInitialParkedCars(state, Math.min(6, Math.max(3, countSpots(state).total >> 2)));
  recomputeRatings(state);
}

function seedInitialParkedCars(state: GameState, count: number) {
  const spots: GridTile[] = [];
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      if (state.grid[y][x].kind === 'spot_regular') spots.push(state.grid[y][x]);
    }
  }
  for (let i = 0; i < Math.min(count, spots.length); i++) {
    const sp = spots[(i * 3) % spots.length];
    if (state.cars.some((c) => c.targetSpot?.x === sp.x && c.targetSpot?.y === sp.y)) continue;
    const pos = tileToWorldCenter(sp.x, sp.y);
    const col = CAR_COLORS[(i * 2) % CAR_COLORS.length];
    const body: CarBodyType = (['sedan', 'hatchback', 'suv', 'sedan'] as CarBodyType[])[i % 4];
    state.cars.push({
      id: nextId('car'),
      body,
      color: col.body,
      accentColor: col.accent,
      x: pos.x,
      y: pos.y,
      angle: getParkingAngleForSpot(state, sp),
      speed: 0,
      width: body === 'suv' ? 30 : 27,
      length: body === 'suv' ? 54 : 48,
      state: 'parked',
      targetSpot: { x: sp.x, y: sp.y },
      path: [],
      isEv: false,
      isDisabledPermitted: false,
      isFamilyPermitted: false,
      isVip: false,
      isSubscriber: false,
      parkedTime: 8 + i * 7,
      paidTime: 48 + i * 16,
      evChargeKwh: 0,
      washed: false,
      violation: null,
      violationTimer: 0,
      violationMaxTime: 0,
      fineAmount: 0,
      entryFeePaid: state.pricing.minFee + state.pricing.hourlyRate,
      plate: POLISH_PLATES[i % POLISH_PLATES.length],
      waitTimer: 0,
      damage: 0,
      headlightsOn: false,
      braking: false,
      blinkTimer: 0,
      towReward: 0,
      turnSignal: 'none',
      clamped: false,
      clampTimer: 0,
      noDamageBonus: 0,
    });
  }
}

export function showToast(state: GameState, text: string, tone: 'ok' | 'warn' | 'err' = 'ok') {
  state.toastMessage = { text, tone, timer: 3.4 };
}

export function addFloatingText(state: GameState, x: number, y: number, text: string, color: string) {
  state.floatingTexts.push({
    id: nextId('ft'),
    x,
    y,
    vy: -36,
    text,
    color,
    life: 1.5,
    maxLife: 1.5,
  });
}

export function addParticles(
  state: GameState,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 65,
  size = 3
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.4 + Math.random() * 0.35,
      maxLife: 0.75,
      size: size * (0.7 + Math.random() * 0.8),
      color,
    });
  }
}

export function countSpots(state: GameState) {
  let regular = 0;
  let disabled = 0;
  let family = 0;
  let ev = 0;
  let vip = 0;
  let payMachines = 0;
  let barriers = 0;
  let lamps = 0;
  let cctv = 0;
  let canopies = 0;
  let washes = 0;
  let booths = 0;
  let bikeRacks = 0;
  let parcelLockers = 0;
  let coffeeKiosks = 0;
  let exits = 0;

  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      const t = state.grid[y][x];
      if (t.kind === 'spot_regular') regular++;
      else if (t.kind === 'spot_disabled') disabled++;
      else if (t.kind === 'spot_family') family++;
      else if (t.kind === 'spot_ev') ev++;
      else if (t.kind === 'spot_vip') vip++;
      else if (t.kind === 'pay_machine') payMachines++;
      else if (t.kind === 'barrier') barriers++;
      else if (t.kind === 'lamp') lamps++;
      else if (t.kind === 'cctv') cctv++;
      else if (t.kind === 'solar_canopy') canopies++;
      else if (t.kind === 'car_wash') washes++;
      else if (t.kind === 'booth') booths++;
      else if (t.kind === 'bike_rack') bikeRacks++;
      else if (t.kind === 'parcel_locker') parcelLockers++;
      else if (t.kind === 'coffee_kiosk') coffeeKiosks++;
      else if (t.kind === 'exit') exits++;

      if (t.hasLamp) lamps++;
      if (t.hasCctv) cctv++;
      if (t.hasCanopy) canopies++;
    }
  }
  return {
    regular,
    disabled,
    family,
    ev,
    vip,
    total: regular + disabled + family + ev + vip,
    payMachines,
    barriers,
    lamps,
    cctv,
    canopies,
    washes,
    booths,
    bikeRacks,
    parcelLockers,
    coffeeKiosks,
    exits,
  };
}

export function addXp(state: GameState, amount: number) {
  state.xp += amount;
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (state.xp >= LEVELS[i].xpRequired && state.level < LEVELS[i].level) {
      state.level = LEVELS[i].level;
      const bonus = LEVELS[i].rewardCash;
      state.money += bonus;
      state.totalEarned += bonus;
      sound.playLevelUp();
      showToast(state, `Poziom ${state.level}: ${LEVELS[i].name}! Premia +${bonus} zł`, 'ok');
      addFloatingText(
        state,
        LOT_ORIGIN_X + (state.gridCols * TILE_SIZE) / 2,
        LOT_ORIGIN_Y + (state.gridRows * TILE_SIZE) / 2,
        `POZIOM ${state.level}! +${bonus} zł`,
        '#fbbf24'
      );
      break;
    }
  }
}

export function recomputeRatings(state: GameState) {
  const c = countSpots(state);
  const effectiveHourly = state.pricing.hourlyRate * (1 - state.pricing.promoDiscountPct / 100);
  const eventTol = state.cityEvent ? state.cityEvent.priceTolerance : 0;
  const idealPrice = 7 + state.level * 2.5 + eventTol;
  const priceScore = clamp(4.6 - (effectiveHourly - idealPrice) * 0.24, 1.0, 5.0);

  const surfaceBonus = SURFACE_INFO[state.surface].ratingBonus;
  const surfaceScore = clamp(
    2.4 +
      surfaceBonus +
      (c.canopies > 0 ? 0.5 : 0) +
      (c.vip > 0 ? 0.3 : 0) +
      (c.coffeeKiosks > 0 ? 0.35 : 0) +
      (c.bikeRacks > 0 ? 0.2 : 0),
    1.0,
    5.0
  );

  const safetyScore = clamp(
    2.6 +
      c.lamps * 0.28 +
      c.cctv * 0.42 +
      (state.upgrades.hasGuard ? 0.85 : 0) +
      (state.upgrades.hasAnpr ? 0.55 : 0) +
      c.barriers * 0.25 -
      state.alerts.filter((a) => a.severity === 'critical').length * 0.4,
    1.0,
    5.0
  );

  const cleanScore = clamp(1.0 + (state.cleanliness / 100) * 4.0, 1.0, 5.0);

  const specialScore = clamp(
    2.1 +
      (c.disabled > 0 ? 1.1 : 0) +
      (c.family > 0 ? 0.9 : 0) +
      (c.ev > 0 ? 0.7 : 0) +
      (c.vip > 0 ? 0.4 : 0),
    1.0,
    5.0
  );

  const overall = clamp(
    priceScore * 0.26 + surfaceScore * 0.2 + safetyScore * 0.18 + cleanScore * 0.18 + specialScore * 0.18,
    1.0,
    5.0
  );

  state.ratings = {
    overall: Number(overall.toFixed(1)),
    price: Number(priceScore.toFixed(1)),
    surface: Number(surfaceScore.toFixed(1)),
    safety: Number(safetyScore.toFixed(1)),
    cleanliness: Number(cleanScore.toFixed(1)),
    specialSpots: Number(specialScore.toFixed(1)),
  };

  // Gently pull reputation toward ratings overall
  const targetRep = overall * 20;
  state.reputation = clamp(state.reputation + (targetRep - state.reputation) * 0.02, 5, 100);
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function findLotPath(
  state: GameState,
  start: { x: number; y: number },
  goal: { x: number; y: number }
): Point[] {
  const cols = state.gridCols;
  const rows = state.gridRows;
  const visited = new Uint8Array(cols * rows);
  const parent = new Int32Array(cols * rows).fill(-1);
  const queue: number[] = [];

  const sIdx = start.y * cols + start.x;
  const gIdx = goal.y * cols + goal.x;
  if (start.x < 0 || start.y < 0 || start.x >= cols || start.y >= rows) return [tileToWorldCenter(goal.x, goal.y)];
  if (goal.x < 0 || goal.y < 0 || goal.x >= cols || goal.y >= rows) return [];

  queue.push(sIdx);
  visited[sIdx] = 1;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === gIdx) {
      found = true;
      break;
    }
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (visited[nIdx]) continue;
      const tile = state.grid[ny][nx];
      if (nIdx === gIdx || isDriveableKind(tile.kind)) {
        visited[nIdx] = 1;
        parent[nIdx] = cur;
        queue.push(nIdx);
      }
    }
  }

  if (!found) {
    return [tileToWorldCenter(goal.x, goal.y)];
  }

  const pts: Point[] = [];
  let cur = gIdx;
  while (cur !== -1) {
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    pts.push(tileToWorldCenter(cx, cy));
    cur = parent[cur];
  }
  pts.reverse();
  return pts;
}

function getParkingAngleForSpot(state: GameState, spot: { x: number; y: number }): number {
  const isRoad = (x: number, y: number) => {
    const t = state.grid[y]?.[x];
    return !!t && isDriveableKind(t.kind);
  };
  // Align perpendicular to the adjacent access road so the car faces straight into the stall
  if (isRoad(spot.x, spot.y - 1)) return Math.PI / 2; // entered from road above -> facing down
  if (isRoad(spot.x, spot.y + 1)) return -Math.PI / 2; // entered from road below -> facing up
  if (isRoad(spot.x - 1, spot.y)) return 0; // entered from left -> facing right
  if (isRoad(spot.x + 1, spot.y)) return Math.PI; // entered from right -> facing left
  return Math.PI / 2;
}

function findEntryTile(state: GameState): { x: number; y: number } {
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      if (state.grid[y][x].kind === 'entry') return { x, y };
    }
  }
  return { x: 2, y: 0 };
}

function findExitTile(state: GameState, from?: { x: number; y: number }): { x: number; y: number } {
  const exits: { x: number; y: number }[] = [];
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      if (state.grid[y][x].kind === 'exit') exits.push({ x, y });
    }
  }
  if (exits.length === 0) return { x: 8, y: 0 };
  if (!from || exits.length === 1) return exits[0];
  let best = exits[0];
  let bestDist = Infinity;
  for (const ex of exits) {
    const d = Math.hypot(ex.x - from.x, ex.y - from.y);
    if (d < bestDist) {
      bestDist = d;
      best = ex;
    }
  }
  return best;
}

export function getTrafficLightForIntersection(state: GameState, ix: number, iy: number): TrafficLight | undefined {
  return state.trafficLights.find((l) => l.ix === ix && l.iy === iy);
}

// Compute city road BFS route from start world pos to goal world pos
export function computeCityGpsPath(start: Point, goal: Point): { path: Point[]; distanceKm: number } {
  const nearestRoadNode = (p: Point): { ix: number; iy: number } => {
    let bestIx = 0;
    let bestIy = 0;
    let bestD = Infinity;
    for (let ix = 0; ix < V_ROADS.length; ix++) {
      for (let iy = 0; iy < H_ROADS.length; iy++) {
        const d = Math.hypot(V_ROADS[ix] - p.x, H_ROADS[iy] - p.y);
        if (d < bestD) {
          bestD = d;
          bestIx = ix;
          bestIy = iy;
        }
      }
    }
    return { ix: bestIx, iy: bestIy };
  };

  const sNode = nearestRoadNode(start);
  const gNode = nearestRoadNode(goal);

  const cols = V_ROADS.length;
  const rows = H_ROADS.length;
  const sIdx = sNode.iy * cols + sNode.ix;
  const gIdx = gNode.iy * cols + gNode.ix;
  const visited = new Uint8Array(cols * rows);
  const parent = new Int32Array(cols * rows).fill(-1);
  const queue = [sIdx];
  visited[sIdx] = 1;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === gIdx) break;
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (!visited[nIdx]) {
        visited[nIdx] = 1;
        parent[nIdx] = cur;
        queue.push(nIdx);
      }
    }
  }

  const nodes: Point[] = [];
  let cur = gIdx;
  while (cur !== -1) {
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    nodes.push({ x: V_ROADS[cx], y: H_ROADS[cy] });
    cur = parent[cur];
  }
  nodes.reverse();

  const path: Point[] = [start, ...nodes, goal];
  let distPx = 0;
  for (let i = 1; i < path.length; i++) {
    distPx += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  return {
    path,
    distanceKm: Number((distPx / WORLD_PX_PER_KM).toFixed(2)),
  };
}

export function spawnWreckEvent(state: GameState) {
  // Spawn on a city street corner far enough from the parking lot
  const spots = [
    { x: V_ROADS[1] + 22, y: H_ROADS[1] + 260 },
    { x: V_ROADS[1] + 420, y: H_ROADS[2] - 24 },
    { x: V_ROADS[2] - 24, y: H_ROADS[1] + 340 },
    { x: V_ROADS[2] + 380, y: H_ROADS[1] + 24 },
    { x: V_ROADS[0] + 24, y: H_ROADS[2] + 180 },
  ];
  const pick = spots[Math.floor(Math.random() * spots.length)];
  const car: Car = {
    id: nextId('wreck'),
    body: 'wreck',
    color: '#6b4c3b',
    accentColor: '#3f2e24',
    x: pick.x,
    y: pick.y,
    angle: Math.random() * Math.PI,
    speed: 0,
    width: 28,
    length: 50,
    state: 'wreck_street',
    targetSpot: null,
    path: [],
    isEv: false,
    isDisabledPermitted: false,
    isFamilyPermitted: false,
    isVip: false,
    isSubscriber: false,
    parkedTime: 0,
    paidTime: 0,
    evChargeKwh: 0,
    washed: false,
    violation: 'wreck',
    violationTimer: 120,
    violationMaxTime: 120,
    fineAmount: 0,
    entryFeePaid: 0,
    plate: 'WRAK',
    waitTimer: 0,
    damage: 35,
    headlightsOn: false,
    braking: false,
    blinkTimer: 0,
    towReward: 950 + state.level * 180,
    turnSignal: 'hazard',
    clamped: false,
    clampTimer: 0,
    noDamageBonus: 250 + state.level * 60,
  };
  state.cars.push(car);
  state.events.push({
    id: nextId('ev'),
    kind: 'wreck',
    title: 'Pilne zlecenie: wrak',
    description: `Wypłata ${car.towReward} zł + bonus ${car.noDamageBonus} zł bez kolizji`,
    timeLeft: 120,
    targetCarId: car.id,
  });
  pushAlert(state, {
    carId: car.id,
    severity: 'warning',
    title: 'Zlecenie: wrak na mieście',
    detail: `Bonus +${car.noDamageBonus} zł za brak uszkodzeń`,
    timeLeft: 120,
    maxTime: 120,
    actionLabel: 'Jedź holownikiem',
    actionType: 'tow',
  });
  sound.playAlert();
}

function getMaxTowAlerts(state: GameState): number {
  return state.level <= 1 ? 1 : 2;
}

function countActiveTowAlerts(state: GameState): number {
  return state.alerts.filter((a) => a.actionType === 'tow').length;
}

function pushAlert(state: GameState, alert: Omit<AlertItem, 'id'>) {
  if (alert.carId && state.alerts.some((a) => a.carId === alert.carId)) return;
  if (alert.tile && state.alerts.some((a) => a.tile && a.tile.x === alert.tile!.x && a.tile.y === alert.tile!.y)) {
    return;
  }
  state.alerts.unshift({ ...alert, id: nextId('al') });
  if (state.alerts.length > 6) state.alerts.pop();
}

function trySpawnIncomingCar(state: GameState) {
  const occupiedSpots = new Set<string>();
  for (const c of state.cars) {
    if (c.targetSpot && c.state !== 'leaving_city' && c.state !== 'exiting' && c.state !== 'towed') {
      occupiedSpots.add(`${c.targetSpot.x},${c.targetSpot.y}`);
    }
  }

  const freeSpots: GridTile[] = [];
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      const t = state.grid[y][x];
      if (isSpotKind(t.kind) && !occupiedSpots.has(`${x},${y}`)) {
        freeSpots.push(t);
      }
    }
  }
  if (freeSpots.length === 0) return;

  const entryTile = findEntryTile(state);
  // Limit queue size at entry
  const waitingEntry = state.cars.filter((c) => c.state === 'waiting_entry' || c.state === 'approaching').length;
  if (waitingEntry >= 3) return;

  // Pick car type
  const roll = Math.random();
  let body: CarBodyType = 'sedan';
  let isEv = false;
  let isVip = false;
  let isDisabled = false;
  let isFamily = false;

  const hasEvSpots = freeSpots.some((s) => s.kind === 'spot_ev');
  const hasVipSpots = freeSpots.some((s) => s.kind === 'spot_vip');
  const hasDisabledSpots = freeSpots.some((s) => s.kind === 'spot_disabled');
  const hasFamilySpots = freeSpots.some((s) => s.kind === 'spot_family');

  if (hasEvSpots && roll < 0.22) {
    body = 'ev';
    isEv = true;
  } else if (hasVipSpots && roll < 0.34) {
    body = 'vip';
    isVip = true;
  } else if (roll < 0.56) {
    body = 'suv';
  } else if (roll < 0.78) {
    body = 'hatchback';
  } else if (roll < 0.9) {
    body = 'van';
  }

  if (hasDisabledSpots && Math.random() < 0.14) isDisabled = true;
  if (hasFamilySpots && !isDisabled && Math.random() < 0.16) isFamily = true;

  // Lower illegal-park rate and respect active tow alert cap so tows stay manageable
  const canAddViolation = countActiveTowAlerts(state) < getMaxTowAlerts(state);
  const wantsIllegal = canAddViolation && Math.random() < 0.06;
  let targetSpot: GridTile | null = null;

  if (!wantsIllegal) {
    const matching = freeSpots.filter((s) => {
      if (isEv && s.kind === 'spot_ev') return true;
      if (isVip && s.kind === 'spot_vip') return true;
      if (isDisabled && s.kind === 'spot_disabled') return true;
      if (isFamily && s.kind === 'spot_family') return true;
      return s.kind === 'spot_regular';
    });
    if (matching.length > 0) {
      targetSpot = matching[Math.floor(Math.random() * matching.length)];
    } else {
      const reg = freeSpots.filter((s) => s.kind === 'spot_regular');
      if (reg.length > 0) targetSpot = reg[Math.floor(Math.random() * reg.length)];
    }
    // Skip spawning instead of accidentally forcing a law-abiding driver onto a special bay
    if (!targetSpot) return;
  } else {
    const special = freeSpots.filter(
      (s) => s.kind === 'spot_disabled' || s.kind === 'spot_family' || s.kind === 'spot_ev'
    );
    targetSpot =
      special.length > 0
        ? special[Math.floor(Math.random() * special.length)]
        : freeSpots[Math.floor(Math.random() * freeSpots.length)];
  }

  const col = isVip
    ? { body: '#1f2937', accent: '#d97706' }
    : isEv
      ? { body: '#e2e8f0', accent: '#10b981' }
      : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];

  const isSubscriber = state.pricing.subscriptionActive && Math.random() < 0.2;
  const entryCenter = tileToWorldCenter(entryTile.x, entryTile.y);
  // Skip spawning if the chosen spot is disconnected from the entry road
  const testPath = findLotPath(state, entryTile, { x: targetSpot.x, y: targetSpot.y });
  if (testPath.length < 2) return;

  const startX = entryCenter.x - 180;
  const startY = H_ROADS[0] + 30;

  const car: Car = {
    id: nextId('car'),
    body,
    color: col.body,
    accentColor: col.accent,
    x: startX,
    y: startY,
    angle: 0,
    speed: 95,
    width: body === 'suv' || body === 'van' ? 30 : 27,
    length: body === 'van' ? 58 : body === 'suv' ? 54 : 48,
    state: 'approaching',
    targetSpot: { x: targetSpot.x, y: targetSpot.y },
    // Approach strictly stops outside the entry gate; lot path runs ONCE after waiting_entry
    path: [
      { x: entryCenter.x, y: H_ROADS[0] + 30 },
      { x: entryCenter.x, y: entryCenter.y - 44 },
    ],
    isEv,
    isDisabledPermitted: isDisabled,
    isFamilyPermitted: isFamily,
    isVip,
    isSubscriber,
    parkedTime: 0,
    paidTime: 26 + Math.random() * 48,
    evChargeKwh: isEv ? 8 + Math.random() * 24 : 0,
    washed: false,
    violation: null,
    violationTimer: 0,
    violationMaxTime: 0,
    fineAmount: 0,
    entryFeePaid: 0,
    plate: POLISH_PLATES[Math.floor(Math.random() * POLISH_PLATES.length)],
    waitTimer: 0,
    damage: 0,
    headlightsOn: isNightTime(state.timeOfDay),
    braking: false,
    blinkTimer: 0,
    towReward: 620 + state.level * 120,
    turnSignal: 'right',
    clamped: false,
    clampTimer: 0,
    noDamageBonus: 0,
  };

  state.cars.push(car);
}

export function isNightTime(timeOfDay: number): boolean {
  return timeOfDay >= 1200 || timeOfDay < 360;
}

export function getDaylightFactor(timeOfDay: number): number {
  // 0 = full night, 1 = bright midday
  if (timeOfDay >= 450 && timeOfDay <= 1080) return 1;
  if (timeOfDay > 1080 && timeOfDay < 1260) return 1 - (timeOfDay - 1080) / 180;
  if (timeOfDay >= 300 && timeOfDay < 450) return (timeOfDay - 300) / 150;
  return 0.14;
}

export interface InputState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  space: boolean;
  eJustPressed: boolean;
  hJustPressed: boolean;
}

export function stepSimulation(state: GameState, rawDt: number, input: InputState) {
  if (state.paused && state.screen === 'PLAYING') {
    sound.updateEngine(false, 0);
    return;
  }

  const dt = Math.min(rawDt, 0.05) * (state.screen === 'TITLE' ? 1 : state.speedMultiplier);

  if (state.toastMessage) {
    state.toastMessage.timer -= rawDt;
    if (state.toastMessage.timer <= 0) state.toastMessage = null;
  }

  // Advance day clock (~1 game hour per 20 real seconds at 1x)
  if (state.screen === 'PLAYING' && !state.daySummaryOpen) {
    state.timeOfDay += dt * 3.0;
    if (state.timeOfDay >= 1440) {
      state.timeOfDay -= 1440;
      handleEndOfDay(state);
    }
  }

  // Smooth rain transitions
  const targetRain = state.isRaining ? 1 : 0;
  state.rainIntensity += (targetRain - state.rainIntensity) * Math.min(1, dt * 1.4);

  // Update traffic lights
  for (const light of state.trafficLights) {
    light.timer -= dt;
    if (light.timer <= 0) {
      if (light.phase === 'ns_green') {
        light.phase = 'ns_yellow';
        light.timer = 1.6;
      } else if (light.phase === 'ns_yellow') {
        light.phase = 'ew_green';
        light.timer = 7.5;
      } else if (light.phase === 'ew_green') {
        light.phase = 'ew_yellow';
        light.timer = 1.6;
      } else {
        light.phase = 'ns_green';
        light.timer = 7.5;
      }
    }
  }

  // Update ambient city traffic & pedestrians
  updateTraffic(state, dt);
  updatePedestrians(state, dt);
  if (state.cashierWaveTimer > 0) state.cashierWaveTimer -= rawDt;
  if (state.policeSirenTimer > 0) state.policeSirenTimer -= rawDt;
  for (let i = state.dirtTracks.length - 1; i >= 0; i--) {
    state.dirtTracks[i].alpha -= dt * 0.035;
    if (state.dirtTracks[i].alpha <= 0) state.dirtTracks.splice(i, 1);
  }

  // Rush hour extra exit detection
  const hour = state.timeOfDay / 60;
  const occ = state.cars.filter((c) => c.state === 'parked').length;
  const tot = Math.max(1, countSpots(state).total);
  state.rushHourBypassOpen = ((hour >= 7.5 && hour <= 10.5) || (hour >= 16 && hour <= 19.5)) && occ / tot >= 0.55;

  // Parking lot simulation
  if (state.screen === 'PLAYING' && !state.daySummaryOpen) {
    updateSpawning(state, dt);
    updateEvents(state, dt);
    updateCars(state, dt);
    updateCleanlinessAndRepairs(state, dt);
    updateAlerts(state, dt);

    // Autosave
    state.autosaveTimer -= rawDt;
    if (state.autosaveTimer <= 0) {
      state.autosaveTimer = 20;
      saveGame(state);
    }
  }

  // Tow truck physics
  updateTowTruck(state, rawDt, input);

  // Floating texts & particles
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const f = state.floatingTexts[i];
    f.y += f.vy * rawDt;
    f.life -= rawDt;
    if (f.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * rawDt;
    p.y += p.vy * rawDt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= rawDt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  // GPS route update in TOW mode
  if (state.mode === 'TOW') {
    const target = getActiveGpsTarget(state);
    if (target) {
      const gps = computeCityGpsPath({ x: state.towTruck.x, y: state.towTruck.y }, target);
      state.gpsPath = gps.path;
      state.gpsDistanceKm = gps.distanceKm;
    } else {
      state.gpsPath = [];
      state.gpsDistanceKm = 0;
    }
  } else {
    sound.updateEngine(false, 0);
  }
}

export function getActiveGpsTarget(state: GameState): Point | null {
  if (state.towTruck.attachedCarId) {
    return {
      x: IMPOUND_ZONE.x + IMPOUND_ZONE.w / 2,
      y: IMPOUND_ZONE.y + IMPOUND_ZONE.h / 2,
    };
  }
  // Nearest violating / wreck car
  const targets = state.cars.filter(
    (c) => (c.violation !== null || c.state === 'wreck_street') && c.state !== 'towed'
  );
  if (targets.length === 0) return null;
  if (state.selectedCarId) {
    const selected = targets.find((c) => c.id === state.selectedCarId);
    if (selected) return { x: selected.x, y: selected.y };
  }
  targets.sort(
    (a, b) =>
      Math.hypot(a.x - state.towTruck.x, a.y - state.towTruck.y) -
      Math.hypot(b.x - state.towTruck.x, b.y - state.towTruck.y)
  );
  return { x: targets[0].x, y: targets[0].y };
}

function handleEndOfDay(state: GameState) {
  const c = countSpots(state);
  const maint = Math.round(
    c.total * 12 + c.washes * 95 + c.barriers * 35 + c.payMachines * 25 + (state.surface === 'cobblestone' ? 60 : state.surface === 'asphalt' ? 35 : 15)
  );
  const solarOffset = Math.min(1, c.canopies * 0.16);
  const elec = Math.round((c.ev * 45 + c.lamps * 14 + c.cctv * 18) * (1 - solarOffset));
  const guard = state.upgrades.hasGuard ? 320 : 0;

  state.ledger.maintenanceCost += maint;
  state.ledger.electricityCost += elec;
  state.ledger.guardCost += guard;
  state.money -= maint + elec + guard;

  // Subscriber passive income
  if (state.pricing.subscriptionActive) {
    const subs = Math.min(c.total, Math.max(2, Math.floor(c.total * (state.reputation / 200))));
    const subIncome = subs * state.pricing.subscriptionPrice;
    state.ledger.subscriptionRevenue += subIncome;
    state.money += subIncome;
    state.totalEarned += subIncome;
  }

  state.ledgerHistory.push({ ...state.ledger });
  state.lastDaySummary = { ...state.ledger };
  state.day += 1;
  // Automatic seasonal cycle every 2 days
  const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter'];
  const nextSeasonIdx = Math.floor(((state.day - 1) / 2) % seasons.length);
  if (seasons[nextSeasonIdx] !== state.season) {
    state.season = seasons[nextSeasonIdx];
    showToast(state, `Nadeszła nowa pora roku: ${SEASON_INFO[state.season].name}!`, 'ok');
  }
  state.ledger = createEmptyLedger(state.day);
  state.daySummaryOpen = true;
  saveGame(state);
}

export function setSeason(state: GameState, season: Season) {
  state.season = season;
  if (season === 'winter') {
    state.snowLevel = Math.max(state.snowLevel, 0.35);
    state.leafLevel = 0;
  } else if (season === 'autumn') {
    state.leafLevel = Math.max(state.leafLevel, 0.35);
    state.snowLevel = 0;
  } else {
    state.snowLevel = 0;
    state.leafLevel = 0;
  }
  showToast(state, `Ustawiono porę roku: ${SEASON_INFO[season].name}`, 'ok');
  saveGame(state);
}

export function clearSnowAndLeaves(state: GameState) {
  const cost = state.season === 'winter' ? 280 : 180;
  if (state.money < cost) {
    showToast(state, `Potrzeba ${cost} zł na usługę.`, 'err');
    return;
  }
  state.money -= cost;
  state.ledger.repairCost += cost;
  state.snowLevel = 0;
  state.leafLevel = 0;
  state.cleanliness = Math.min(100, state.cleanliness + 28);
  sound.playBuild();
  showToast(state, state.season === 'winter' ? 'Plac odśnieżony! Przyczepność poprawiona.' : 'Liście uprzątnięte z placu!', 'ok');
  recomputeRatings(state);
}

export function triggerCityEvent(state: GameState) {
  const tpl = CITY_EVENT_TEMPLATES[Math.floor(Math.random() * CITY_EVENT_TEMPLATES.length)];
  state.cityEvent = {
    id: nextId('ce'),
    title: tpl.title,
    description: tpl.description,
    demandMult: tpl.demandMult,
    priceTolerance: tpl.priceTolerance,
    timeLeft: tpl.duration,
    maxTime: tpl.duration,
  };
  sound.playLevelUp();
  showToast(state, `Event: ${tpl.title}! Duży napływ aut i tolerancja wyższych cen.`, 'ok');
  recomputeRatings(state);
}

function updateSpawning(state: GameState, dt: number) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;

  // Rush hour curve: 07:30-10:30 & 16:00-19:30
  const hour = state.timeOfDay / 60;
  let demand = 0.7;
  if (hour >= 7.5 && hour <= 10.5) demand = 1.65;
  else if (hour >= 16 && hour <= 19.5) demand = 1.55;
  else if (hour >= 22 || hour < 6) demand = 0.4;
  else demand = 1.0;

  const repFactor = 0.55 + (state.reputation / 100) * 0.9;
  const eventTol = state.cityEvent ? state.cityEvent.priceTolerance : 0;
  const priceFactor = clamp(
    1.35 - (state.pricing.hourlyRate * (1 - state.pricing.promoDiscountPct / 100) - (8 + eventTol)) * 0.045,
    0.45,
    1.6
  );
  const rainBonus = state.isRaining ? 1.25 : 1.0;
  const eventMult = state.cityEvent ? state.cityEvent.demandMult : 1.0;

  const rate = Math.max(
    0.85,
    5.4 / (demand * repFactor * priceFactor * rainBonus * eventMult * (1 + (state.level - 1) * 0.14))
  );
  state.spawnTimer = rate;
  trySpawnIncomingCar(state);
}

function updateEvents(state: GameState, dt: number) {
  if (state.cityEvent) {
    state.cityEvent.timeLeft -= dt;
    if (state.cityEvent.timeLeft <= 0) {
      showToast(state, `Event "${state.cityEvent.title}" zakończył się.`, 'ok');
      state.cityEvent = null;
      recomputeRatings(state);
    }
  }

  for (let i = state.events.length - 1; i >= 0; i--) {
    const ev = state.events[i];
    ev.timeLeft -= dt;
    if (ev.timeLeft <= 0) {
      if (ev.kind === 'rain') {
        state.isRaining = false;
        showToast(state, 'Ulewa ustała. Nawierzchnia schnie.', 'ok');
      }
      state.events.splice(i, 1);
    }
  }

  state.eventTimer -= dt;
  if (state.eventTimer > 0) return;
  state.eventTimer = 42 + Math.random() * 38;

  const roll = Math.random();
  if (roll < 0.24 && !state.cityEvent) {
    triggerCityEvent(state);
  } else if (roll < 0.48 && !state.isRaining) {
    state.isRaining = true;
    state.events.push({
      id: nextId('ev'),
      kind: 'rain',
      title: state.season === 'winter' ? 'Śnieżyca nad miastem' : 'Ulewa nad miastem',
      description: 'Więcej kierowców szuka parkingu, gorsza przyczepność holownika.',
      timeLeft: 55,
    });
    showToast(
      state,
      state.season === 'winter' ? 'Zaczęła się śnieżyca! Śliska droga.' : 'Nadciągnęła ulewa! Śliska droga podczas holowania.',
      'warn'
    );
  } else if (roll < 0.68 && state.level >= 3) {
    // Breakdown of a pay machine or barrier
    const machines: GridTile[] = [];
    for (let y = 0; y < state.gridRows; y++) {
      for (let x = 0; x < state.gridCols; x++) {
        const t = state.grid[y][x];
        if ((t.kind === 'pay_machine' || t.kind === 'barrier') && !t.broken) machines.push(t);
      }
    }
    if (machines.length > 0) {
      const m = machines[Math.floor(Math.random() * machines.length)];
      m.broken = true;
      pushAlert(state, {
        tile: { x: m.x, y: m.y },
        severity: 'critical',
        title: m.kind === 'barrier' ? 'Awaria szlabanu' : 'Awaria parkomatu',
        detail: 'Napraw urządzenie (120 zł), by odblokować obsługę',
        timeLeft: 90,
        maxTime: 90,
        actionLabel: 'Napraw (120 zł)',
        actionType: 'repair',
      });
      sound.playAlert();
      showToast(state, 'Awaria urządzenia na placu! Kliknij alert, aby naprawić.', 'err');
    }
  } else if (roll < 0.88) {
    const hasStreetWreck = state.cars.some((c) => c.state === 'wreck_street');
    if (!hasStreetWreck && countActiveTowAlerts(state) < getMaxTowAlerts(state)) {
      spawnWreckEvent(state);
    }
  }
}

function updateCleanlinessAndRepairs(state: GameState, dt: number) {
  const dirtRate = state.surface === 'dirt' ? 0.32 : state.surface === 'asphalt' ? 0.14 : 0.08;
  const cleanRate = state.upgrades.autoCleanLevel * 0.25;
  const seasonDirt = state.season === 'autumn' ? state.leafLevel * 0.28 : state.season === 'winter' ? state.snowLevel * 0.3 : 0;

  if (state.season === 'autumn') {
    state.leafLevel = clamp(state.leafLevel + dt * 0.014, 0, 1);
    state.snowLevel = Math.max(0, state.snowLevel - dt * 0.05);
  } else if (state.season === 'winter') {
    state.snowLevel = clamp(state.snowLevel + dt * (state.isRaining ? 0.04 : 0.015), 0, 1);
    state.leafLevel = Math.max(0, state.leafLevel - dt * 0.05);
  } else {
    state.snowLevel = Math.max(0, state.snowLevel - dt * 0.08);
    state.leafLevel = Math.max(0, state.leafLevel - dt * 0.08);
  }

  state.cleanliness = clamp(state.cleanliness - (dirtRate + seasonDirt - cleanRate) * dt * (state.isRaining ? 1.35 : 1), 15, 100);
  recomputeRatings(state);
}

function updateAlerts(state: GameState, dt: number) {
  for (let i = state.alerts.length - 1; i >= 0; i--) {
    const al = state.alerts[i];
    al.timeLeft -= dt;
    if (al.carId) {
      const car = state.cars.find((c) => c.id === al.carId);
      if (!car || car.state === 'towed' || car.state === 'leaving_city') {
        state.alerts.splice(i, 1);
        continue;
      }
      al.timeLeft = car.violationTimer;
    }
    if (al.tile) {
      const t = state.grid[al.tile.y]?.[al.tile.x];
      if (!t || !t.broken) {
        state.alerts.splice(i, 1);
        continue;
      }
    }
    if (al.timeLeft <= 0) {
      state.alerts.splice(i, 1);
    }
  }
}

function updateTraffic(state: GameState, dt: number) {
  for (const t of state.traffic) {
    t.braking = false;
    let shouldStop = false;

    // Check traffic lights ahead
    if (t.roadAxis === 'h') {
      const iy = t.roadIndex;
      for (let ix = 0; ix < V_ROADS.length; ix++) {
        const stopLine = V_ROADS[ix] - t.dir * (ROAD_WIDTH / 2 + 26);
        const dist = (stopLine - t.x) * t.dir;
        if (dist > 0 && dist < 72) {
          const light = getTrafficLightForIntersection(state, ix, iy);
          if (light && light.phase !== 'ew_green') {
            shouldStop = true;
            break;
          }
        }
      }
    } else {
      const ix = t.roadIndex;
      for (let iy = 0; iy < H_ROADS.length; iy++) {
        const stopLine = H_ROADS[iy] - t.dir * (ROAD_WIDTH / 2 + 26);
        const dist = (stopLine - t.y) * t.dir;
        if (dist > 0 && dist < 72) {
          const light = getTrafficLightForIntersection(state, ix, iy);
          if (light && light.phase !== 'ns_green') {
            shouldStop = true;
            break;
          }
        }
      }
    }

    // Check spacing to other traffic cars ahead
    for (const o of state.traffic) {
      if (o.id === t.id || o.roadAxis !== t.roadAxis || o.roadIndex !== t.roadIndex || o.dir !== t.dir) continue;
      const dist = t.roadAxis === 'h' ? (o.x - t.x) * t.dir : (o.y - t.y) * t.dir;
      if (dist > 0 && dist < 96) {
        shouldStop = true;
        break;
      }
    }

    // Yield to tow truck if directly in front
    const dx = state.towTruck.x - t.x;
    const dy = state.towTruck.y - t.y;
    const fwdX = Math.cos(t.angle);
    const fwdY = Math.sin(t.angle);
    const ahead = dx * fwdX + dy * fwdY;
    const side = Math.abs(-dx * fwdY + dy * fwdX);
    if (ahead > 10 && ahead < 105 && side < 34) shouldStop = true;

    if (shouldStop) {
      t.braking = true;
      t.speed = Math.max(0, t.speed - 280 * dt);
    } else {
      t.speed = Math.min(t.maxSpeed, t.speed + 120 * dt);
    }

    t.x += Math.cos(t.angle) * t.speed * dt;
    t.y += Math.sin(t.angle) * t.speed * dt;

    // Wrap around world edges
    if (t.roadAxis === 'h') {
      if (t.dir === 1 && t.x > WORLD_WIDTH + 90) t.x = -90;
      if (t.dir === -1 && t.x < -90) t.x = WORLD_WIDTH + 90;
    } else {
      if (t.dir === 1 && t.y > WORLD_HEIGHT + 90) t.y = -90;
      if (t.dir === -1 && t.y < -90) t.y = WORLD_HEIGHT + 90;
    }
  }
}

function updatePedestrians(state: GameState, dt: number) {
  for (const p of state.pedestrians) {
    if (p.scaredTimer > 0) p.scaredTimer -= dt;
    const speed = p.scaredTimer > 0 ? 92 : 34;
    p.walkPhase += dt * (p.scaredTimer > 0 ? 15 : 6.5);
    if (p.axis === 'h') {
      p.x += p.dir * speed * dt;
      if (p.x > p.maxCoord) {
        p.x = p.maxCoord;
        p.dir = -1;
      } else if (p.x < p.minCoord) {
        p.x = p.minCoord;
        p.dir = 1;
      }
      p.angle = p.dir === 1 ? 0 : Math.PI;
    }
  }
}

function updateCars(state: GameState, dt: number) {
  const cStats = countSpots(state);
  const brokenMachine = state.grid.some((row) => row.some((t) => (t.kind === 'pay_machine' || t.kind === 'barrier') && t.broken));
  const rushBonus = state.rushHourBypassOpen ? 0.65 : 1.0;
  const anprBonus = state.upgrades.hasAnpr ? 0.55 : 1.0;
  const serviceSpeed =
    (cStats.barriers > 0 ? 0.85 : cStats.booths > 0 ? 2.6 : 1.6) *
    (cStats.payMachines > 0 ? 0.72 : 1) *
    anprBonus *
    rushBonus *
    (brokenMachine ? 2.1 : 1);

  const night = isNightTime(state.timeOfDay);

  for (let i = state.cars.length - 1; i >= 0; i--) {
    const car = state.cars[i];
    car.headlightsOn = night || state.isRaining;
    car.blinkTimer += dt;
    if (car.state === 'towed' || car.state === 'wreck_street') {
      car.turnSignal = 'hazard';
      if (car.state === 'wreck_street') {
        car.violationTimer -= dt;
        if (car.violationTimer <= 0) {
          state.cars.splice(i, 1);
        }
      }
      continue;
    }

    if (car.state === 'approaching' || car.state === 'driving_to_spot' || car.state === 'driving_to_exit' || car.state === 'leaving_city') {
      if (car.state === 'approaching') car.turnSignal = 'right';
      else if (car.state === 'driving_to_exit') car.turnSignal = 'left';
      else car.turnSignal = 'none';

      if (car.path.length > 0) {
        // Hold approaching cars politely behind anyone already waiting at the entry gate
        if (car.state === 'approaching') {
          const blockedByQueue = state.cars.some(
            (other) =>
              other.id !== car.id &&
              (other.state === 'waiting_entry' || other.state === 'approaching') &&
              other.x > car.x &&
              Math.hypot(other.x - car.x, other.y - car.y) < 62
          );
          if (blockedByQueue) {
            car.braking = true;
            continue;
          }
        }
        car.braking = false;

        const next = car.path[0];
        const dx = next.x - car.x;
        const dy = next.y - car.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          // Snap cleanly onto waypoint center so cars track lanes straight and park dead-center
          car.x = next.x;
          car.y = next.y;
          car.path.shift();
          if (car.path.length === 0) {
            if (car.state === 'approaching') {
              car.state = 'waiting_entry';
              car.angle = Math.PI / 2;
              car.waitTimer = Math.max(0.4, serviceSpeed * 0.65);
            } else if (car.state === 'driving_to_spot') {
              car.state = 'parked';
              if (car.targetSpot) {
                const center = tileToWorldCenter(car.targetSpot.x, car.targetSpot.y);
                car.x = center.x;
                car.y = center.y;
                car.angle = getParkingAngleForSpot(state, car.targetSpot);
              } else {
                car.angle = Math.PI / 2;
              }
              car.turnSignal = 'none';
              checkSpotViolation(state, car);
            } else if (car.state === 'driving_to_exit') {
              car.state = 'waiting_exit';
              car.angle = -Math.PI / 2;
              car.waitTimer = serviceSpeed;
            } else if (car.state === 'leaving_city') {
              state.cars.splice(i, 1);
              continue;
            }
          }
        } else {
          const desiredAngle = Math.atan2(dy, dx);
          const turnSpeed = car.state === 'driving_to_spot' || car.state === 'driving_to_exit' ? 11 : 8;
          car.angle += angleDiff(car.angle, desiredAngle) * Math.min(1, dt * turnSpeed);
          const spd = car.state === 'leaving_city' ? 145 : 92;
          const step = Math.min(dist, spd * dt);
          car.x += (dx / dist) * step;
          car.y += (dy / dist) * step;
          // Leave subtle dirt tracks on gravel lot
          if (state.surface === 'dirt' && car.state !== 'leaving_city' && Math.random() < dt * 8) {
            state.dirtTracks.push({ x: car.x, y: car.y, angle: car.angle, alpha: 0.42 });
            if (state.dirtTracks.length > 140) state.dirtTracks.shift();
          }
        }
      }
    } else if (car.state === 'waiting_entry') {
      car.waitTimer -= dt;
      if (car.waitTimer <= 0 && car.targetSpot) {
        const entryTile = findEntryTile(state);
        const lotPath = findLotPath(state, entryTile, car.targetSpot);
        sound.playBarrier();
        car.path = lotPath;
        car.state = 'driving_to_spot';
      }
    } else if (car.state === 'parked') {
      car.parkedTime += dt;

      // Wheel clamp resolution: after countdown, driver pays fine & leaves
      if (car.clamped) {
        car.turnSignal = 'hazard';
        car.clampTimer -= dt;
        if (car.clampTimer <= 0) {
          const fine = car.fineAmount || state.pricing.fineOverstay;
          state.money += fine;
          state.totalEarned += fine;
          state.ledger.fineRevenue += fine;
          state.ledger.violationsHandled += 1;
          state.stats.totalFines += 1;
          car.clamped = false;
          car.violation = null;
          car.turnSignal = 'none';
          state.alerts = state.alerts.filter((a) => a.carId !== car.id);
          addXp(state, 42);
          sound.playCash();
          addFloatingText(state, car.x, car.y - 26, `Blokada +${fine} zł`, '#f59e0b');
          startCarLeaving(state, car, true);
        }
        continue;
      }

      if (car.violation === null && car.parkedTime >= car.paidTime) {
        const canOverstay = countActiveTowAlerts(state) < getMaxTowAlerts(state);
        if (!canOverstay || Math.random() < 0.9) {
          startCarLeaving(state, car);
        } else {
          car.violation = 'overstay';
          car.turnSignal = 'hazard';
          car.violationMaxTime = state.upgrades.hasGuard ? 115 : 80;
          car.violationTimer = car.violationMaxTime;
          car.fineAmount = state.pricing.fineOverstay;
          pushAlert(state, {
            carId: car.id,
            severity: 'warning',
            title: 'Przekroczony czas postoju',
            detail: `${car.plate} · mandat ${car.fineAmount} zł`,
            timeLeft: car.violationTimer,
            maxTime: car.violationMaxTime,
            actionLabel: 'Holuj auto',
            actionType: 'tow',
          });
          sound.playAlert();
        }
      } else if (car.violation !== null) {
        car.turnSignal = 'hazard';
        car.violationTimer -= dt;
        if (car.violationTimer <= 0) {
          if (state.upgrades.hasAnpr) {
            // e-Bilet / ANPR automatically bills offender instead of letting them escape!
            const autoFine = Math.round((car.fineAmount || state.pricing.fineOverstay) * 0.8);
            state.money += autoFine;
            state.ledger.fineRevenue += autoFine;
            addFloatingText(state, car.x, car.y - 26, `e-Bilet +${autoFine} zł`, '#38bdf8');
            car.violation = null;
            startCarLeaving(state, car, true);
          } else {
            state.reputation = clamp(state.reputation - 2.2, 5, 100);
            showToast(state, `Kierowca ${car.plate} uciekł przed holownikiem!`, 'err');
            startCarLeaving(state, car, true);
          }
        }
      }
    } else if (car.state === 'waiting_exit') {
      car.waitTimer -= dt;
      if (car.waitTimer <= 0) {
        if (car.violation !== 'unpaid_escape') {
          chargeDriverExit(state, car);
          state.cashierWaveTimer = 1.6;
        }
        sound.playBarrier();
        car.state = 'leaving_city';
        car.turnSignal = 'right';
        car.path = [
          { x: car.x, y: H_ROADS[0] + 30 },
          { x: WORLD_WIDTH + 120, y: H_ROADS[0] + 30 },
        ];
      }
    }
  }
}

function checkSpotViolation(state: GameState, car: Car) {
  if (!car.targetSpot) return;
  const tile = state.grid[car.targetSpot.y]?.[car.targetSpot.x];
  if (!tile) return;

  let v: ViolationType | null = null;
  let fine = 0;

  if (tile.kind === 'spot_disabled' && !car.isDisabledPermitted) {
    v = 'wrong_disabled';
    fine = state.pricing.fineSpecialSpot;
  } else if (tile.kind === 'spot_family' && !car.isFamilyPermitted) {
    v = 'wrong_family';
    fine = Math.round(state.pricing.fineSpecialSpot * 0.85);
  } else if (tile.kind === 'spot_ev' && !car.isEv) {
    v = 'wrong_ev';
    fine = state.pricing.fineEvNoCharge;
  }

  if (v && countActiveTowAlerts(state) < getMaxTowAlerts(state)) {
    car.violation = v;
    car.violationMaxTime = state.upgrades.hasGuard ? 115 : 80;
    car.violationTimer = car.violationMaxTime;
    car.fineAmount = fine;
    pushAlert(state, {
      carId: car.id,
      severity: 'critical',
      title: VIOLATION_LABELS[v],
      detail: `${car.plate} · mandat ${fine} zł`,
      timeLeft: car.violationTimer,
      maxTime: car.violationMaxTime,
      actionLabel: 'Holuj auto',
      actionType: 'tow',
    });
    sound.playAlert();
  }
}

function startCarLeaving(state: GameState, car: Car, escaped = false) {
  const from = car.targetSpot ?? worldToTile(car.x, car.y);
  const exitTile = findExitTile(state, from);
  car.path = findLotPath(state, from, exitTile);
  car.state = 'driving_to_exit';
  if (escaped) {
    car.violation = 'unpaid_escape';
  }
}

function chargeDriverExit(state: GameState, car: Car) {
  const spotTile = car.targetSpot ? state.grid[car.targetSpot.y]?.[car.targetSpot.x] : null;
  const discount = 1 - state.pricing.promoDiscountPct / 100;
  const hours = Math.max(1, car.parkedTime / 28);
  const mult = spotTile?.kind === 'spot_vip' ? 1.65 : spotTile?.kind === 'spot_disabled' || spotTile?.kind === 'spot_family' ? 1.15 : 1;

  let fee = car.isSubscriber ? 0 : Math.max(state.pricing.minFee, Math.round(hours * state.pricing.hourlyRate * mult * discount));
  if (fee > 0) {
    state.ledger.parkingRevenue += fee;
  }

  let evFee = 0;
  if (spotTile?.kind === 'spot_ev' && car.isEv) {
    evFee = Math.round(car.evChargeKwh * state.pricing.evRatePerKwh * discount);
    state.ledger.evRevenue += evFee;
  }

  let washFee = 0;
  const cStats = countSpots(state);
  if (cStats.washes > 0 && !car.washed && Math.random() < 0.34) {
    washFee = state.pricing.carWashPrice;
    car.washed = true;
    state.ledger.washRevenue += washFee;
  }

  let addons = 0;
  if (cStats.coffeeKiosks > 0 && Math.random() < 0.4) {
    addons += 14 * cStats.coffeeKiosks;
  }
  if (cStats.parcelLockers > 0 && Math.random() < 0.45) {
    addons += 8 * cStats.parcelLockers;
  }
  if (cStats.bikeRacks > 0 && Math.random() < 0.35) {
    addons += 4 * cStats.bikeRacks;
  }
  if (addons > 0) {
    state.ledger.addonsRevenue += addons;
  }

  const total = fee + evFee + washFee + addons;
  if (total > 0) {
    state.money += total;
    state.totalEarned += total;
    state.stats.totalCarsServed += 1;
    state.ledger.carsServed += 1;
    addXp(state, 18 + (evFee > 0 ? 10 : 0) + (washFee > 0 ? 8 : 0) + (addons > 0 ? 5 : 0));
    sound.playCash();
    addFloatingText(state, car.x, car.y - 26, `+${total} zł`, '#34d399');
  }
}

function updateTowTruck(state: GameState, rawDt: number, input: InputState) {
  const truck = state.towTruck;
  const dt = Math.min(rawDt, 0.05);
  truck.beaconPhase += dt * 7;
  if (truck.hornTimer > 0) truck.hornTimer -= dt;

  if (state.mode !== 'TOW') {
    truck.speed *= 0.85;
    truck.vx = 0;
    truck.vy = 0;
    return;
  }

  if (input.hJustPressed) {
    sound.playHorn();
    truck.hornTimer = 0.35;
    // Scare nearby pedestrians slightly!
    for (const p of state.pedestrians) {
      if (Math.hypot(p.x - truck.x, p.y - truck.y) < 160) p.scaredTimer = 2.0;
    }
  }

  // Handle E: service station refuel/repair OR attach/detach vehicle
  if (input.eJustPressed) {
    if (isInsideServiceZone(truck.x, truck.y)) {
      refuelAndRepairTruck(state);
      return;
    }
    if (truck.attachedCarId) {
      const car = state.cars.find((c) => c.id === truck.attachedCarId);
      if (car) {
        if (isInsideImpound(car.x, car.y) || isInsideImpound(truck.x, truck.y)) {
          completeImpoundDelivery(state, car);
        } else {
          car.state = car.violation === 'wreck' ? 'wreck_street' : 'parked';
          car.speed = 0;
          truck.attachedCarId = null;
          sound.playWinch(false);
          showToast(state, 'Odpięto pojazd.', 'warn');
        }
      } else {
        truck.attachedCarId = null;
      }
    } else {
      // Find nearest violating or wreck car within hook range
      let best: Car | null = null;
      let bestD = 92;
      for (const c of state.cars) {
        if ((c.violation !== null || c.state === 'wreck_street') && c.state !== 'towed') {
          const d = Math.hypot(c.x - truck.x, c.y - truck.y);
          if (d < bestD) {
            bestD = d;
            best = c;
          }
        }
      }
      if (best) {
        truck.attachedCarId = best.id;
        best.state = 'towed';
        sound.playWinch(true);
        showToast(state, `Podpięto ${best.plate}! Zawieź na parking policyjny.`, 'ok');
        addParticles(state, best.x, best.y, 10, '#f59e0b', 50, 3);
      } else {
        showToast(state, 'Podjedź bliżej auta z naruszeniem lub wraku i wciśnij E.', 'warn');
      }
    }
  }

  const modelDef = TOW_TRUCK_MODELS[truck.model];
  const fuelLimping = truck.fuel <= 0 ? 0.42 : 1.0;
  const speedBonus = (1 + (state.upgrades.towSpeedLevel - 1) * 0.14) * modelDef.speedMult;
  const maxSpeed = (truck.attachedCarId ? 285 : 345) * speedBonus * (state.isRaining ? 0.9 : 1) * fuelLimping;
  const accel = (truck.attachedCarId ? 310 : 390) * speedBonus * fuelLimping;
  const seasonGrip = SEASON_INFO[state.season].gripMult;
  const grip = (state.isRaining ? 0.89 : 0.945) * seasonGrip;

  let throttle = 0;
  if (input.w) throttle += 1;
  if (input.s) throttle -= 1;

  let steer = 0;
  if (input.a) steer -= 1;
  if (input.d) steer += 1;

  truck.turnSignal = steer < 0 ? 'left' : steer > 0 ? 'right' : 'none';
  truck.handbraking = input.space;
  const fwdX = Math.cos(truck.angle);
  const fwdY = Math.sin(truck.angle);

  if (throttle !== 0 && truck.fuel > 0) {
    truck.fuel = Math.max(0, truck.fuel - dt * (truck.attachedCarId ? 0.85 : 0.55));
  }

  if (truck.handbraking) {
    truck.vx *= 0.9;
    truck.vy *= 0.9;
    if (Math.hypot(truck.vx, truck.vy) > 65) {
      truck.wheelsSkid.push({ x: truck.x - fwdX * 22, y: truck.y - fwdY * 22 });
      if (truck.wheelsSkid.length > 90) truck.wheelsSkid.shift();
    }
  } else if (throttle !== 0) {
    truck.vx += fwdX * throttle * accel * dt;
    truck.vy += fwdY * throttle * accel * dt;
  } else {
    truck.vx *= 0.95;
    truck.vy *= 0.95;
  }

  // Forward vs lateral velocity decomposition for crisp arcade-inertia drift feel
  const forwardVel = truck.vx * fwdX + truck.vy * fwdY;
  const sideX = -fwdY;
  const sideY = fwdX;
  const lateralVel = truck.vx * sideX + truck.vy * sideY;

  const clampedFwd = clamp(forwardVel, -maxSpeed * 0.45, maxSpeed);
  const lateralKeep = truck.handbraking ? 0.88 : grip * 0.62;
  truck.vx = fwdX * clampedFwd + sideX * lateralVel * lateralKeep;
  truck.vy = fwdY * clampedFwd + sideY * lateralVel * lateralKeep;

  truck.speed = clampedFwd;
  const steerPower = Math.min(1, Math.abs(clampedFwd) / 110);
  const dirSign = clampedFwd >= -5 ? 1 : -1;
  truck.steerAngle = steer * 0.45;
  truck.angle += steer * (truck.handbraking ? 3.5 : 2.75) * steerPower * dirSign * dt;

  truck.x = clamp(truck.x + truck.vx * dt, 40, WORLD_WIDTH - 40);
  truck.y = clamp(truck.y + truck.vy * dt, 40, WORLD_HEIGHT - 40);

  // Building collisions
  const armorFactor = Math.max(0.3, 1 - (state.upgrades.towArmorLevel - 1) * 0.2) * modelDef.armorMult;
  for (const b of CITY_MAP.buildings) {
    const r = 24;
    const closestX = clamp(truck.x, b.x, b.x + b.w);
    const closestY = clamp(truck.y, b.y, b.y + b.h);
    const dx = truck.x - closestX;
    const dy = truck.y - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r) {
      const dist = Math.sqrt(distSq) || 1;
      const push = r - dist;
      truck.x += (dx / dist) * push;
      truck.y += (dy / dist) * push;
      const impact = Math.hypot(truck.vx, truck.vy);
      if (impact > 95) {
        applyTowDamage(state, Math.round((impact / 42) * armorFactor));
        sound.playCrash();
        addParticles(state, closestX, closestY, 8, '#fbbf24', 90, 3);
      }
      truck.vx *= -0.3;
      truck.vy *= -0.3;
    }
  }

  // Ambient traffic collisions
  for (const t of state.traffic) {
    const dx = truck.x - t.x;
    const dy = truck.y - t.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 42) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      const overlap = 42 - dist;
      truck.x += nx * overlap * 0.7;
      truck.y += ny * overlap * 0.7;
      t.speed *= 0.2;
      const impact = Math.hypot(truck.vx, truck.vy);
      if (impact > 80) {
        applyTowDamage(state, Math.round((impact / 36) * armorFactor));
        sound.playCrash();
        addParticles(state, (truck.x + t.x) / 2, (truck.y + t.y) / 2, 10, '#f87171', 110, 3.5);
      }
      truck.vx *= 0.45;
      truck.vy *= 0.45;
    }
  }

  // Articulated towed car inertia joint physics!
  if (truck.attachedCarId) {
    const car = state.cars.find((c) => c.id === truck.attachedCarId);
    if (car) {
      const hitchDist = 34;
      const hitchX = truck.x - Math.cos(truck.angle) * hitchDist;
      const hitchY = truck.y - Math.sin(truck.angle) * hitchDist;

      const towLen = 46;
      const dx = car.x - hitchX;
      const dy = car.y - hitchY;
      const d = Math.hypot(dx, dy) || 1;

      const targetX = hitchX + (dx / d) * towLen;
      const targetY = hitchY + (dy / d) * towLen;
      // Smooth spring-damped inertia follow
      car.x += (targetX - car.x) * Math.min(1, dt * 14);
      car.y += (targetY - car.y) * Math.min(1, dt * 14);
      const desiredAngle = Math.atan2(hitchY - car.y, hitchX - car.x);
      car.angle += angleDiff(car.angle, desiredAngle) * Math.min(1, dt * 9);

      // Auto-complete delivery when stopping smoothly inside impound zone
      if (isInsideImpound(car.x, car.y) && Math.hypot(truck.vx, truck.vy) < 42) {
        completeImpoundDelivery(state, car);
      }
    }
  }

  sound.updateEngine(true, Math.hypot(truck.vx, truck.vy));
}

function applyTowDamage(state: GameState, amount: number) {
  if (amount <= 0) return;
  const modelDef = TOW_TRUCK_MODELS[state.towTruck.model];
  state.towTruck.damage = clamp(state.towTruck.damage + amount, 0, 100);
  if (state.towTruck.attachedCarId) {
    const car = state.cars.find((c) => c.id === state.towTruck.attachedCarId);
    if (car) {
      car.damage = clamp(car.damage + amount * 1.1 * modelDef.damageCut, 0, 100);
    }
  }
}

export function isInsideServiceZone(x: number, y: number): boolean {
  return (
    x >= SERVICE_ZONE.x &&
    x <= SERVICE_ZONE.x + SERVICE_ZONE.w &&
    y >= SERVICE_ZONE.y &&
    y <= SERVICE_ZONE.y + SERVICE_ZONE.h
  );
}

export function refuelAndRepairTruck(state: GameState) {
  const fuelNeeded = Math.max(0, 100 - state.towTruck.fuel);
  const dmgNeeded = state.towTruck.damage;
  if (fuelNeeded < 2 && dmgNeeded < 2) {
    showToast(state, 'Holownik zatankowany i sprawny.', 'ok');
    return;
  }
  const fuelCost = Math.round(fuelNeeded * 2.2);
  const repairCost = Math.round(dmgNeeded * 3.0);
  const total = fuelCost + repairCost;
  if (state.money < total) {
    showToast(state, `Brak środków na serwis (${total} zł).`, 'err');
    return;
  }
  state.money -= total;
  state.ledger.fuelCost += fuelCost;
  state.ledger.repairCost += repairCost;
  state.towTruck.fuel = 100;
  state.towTruck.damage = 0;
  sound.playRefuel();
  addFloatingText(state, state.towTruck.x, state.towTruck.y - 28, `Serwis -${total} zł`, '#38bdf8');
  showToast(state, 'Holownik zatankowany do pełna i naprawiony!', 'ok');
}

export function isInsideImpound(x: number, y: number): boolean {
  return (
    x >= IMPOUND_ZONE.x &&
    x <= IMPOUND_ZONE.x + IMPOUND_ZONE.w &&
    y >= IMPOUND_ZONE.y &&
    y <= IMPOUND_ZONE.y + IMPOUND_ZONE.h
  );
}

function completeImpoundDelivery(state: GameState, car: Car) {
  const modelDef = TOW_TRUCK_MODELS[state.towTruck.model];
  const penalty = Math.round(car.damage * 4.5);
  const fine = car.fineAmount || 0;
  const bigVehicle = car.body === 'suv' || car.body === 'van' || car.body === 'vip' || car.body === 'wreck';
  const modelBonus = bigVehicle ? modelDef.bonusBig : 0;
  const cleanBonus = car.noDamageBonus > 0 && car.damage < 42 ? car.noDamageBonus : 0;
  const reward = Math.max(180, car.towReward + fine + modelBonus + cleanBonus - penalty);

  state.money += reward;
  state.totalEarned += reward;
  state.ledger.towRevenue += reward;
  if (fine > 0) state.ledger.fineRevenue += fine;
  state.ledger.violationsHandled += 1;
  state.stats.totalTowed += 1;
  state.policeSirenTimer = 2.4;
  if (car.damage < 15) {
    state.stats.perfectTows += 1;
    state.reputation = clamp(state.reputation + 2.5, 5, 100);
  } else {
    state.reputation = clamp(state.reputation - 1.5, 5, 100);
  }

  addXp(state, 95);
  sound.playPoliceBlip();
  sound.playCash();
  addFloatingText(state, car.x, car.y - 30, `+${reward} zł`, '#34d399');
  addParticles(state, car.x, car.y, 18, '#34d399', 95, 4);
  showToast(
    state,
    `Odholowano! +${reward} zł${cleanBonus > 0 ? ` (bonus +${cleanBonus} zł bez kolizji)` : ''}${penalty > 0 ? ` (uszk. -${penalty} zł)` : ''}`,
    penalty > 120 ? 'warn' : 'ok'
  );

  state.cars = state.cars.filter((c) => c.id !== car.id);
  state.alerts = state.alerts.filter((a) => a.carId !== car.id);
  state.events = state.events.filter((e) => e.targetCarId !== car.id);
  state.towTruck.attachedCarId = null;
  saveGame(state);
}

export function applyWheelClamp(state: GameState, carId: string) {
  const car = state.cars.find((c) => c.id === carId);
  if (!car || !car.violation || car.state === 'wreck_street' || car.clamped) return;
  car.clamped = true;
  car.clampTimer = 9;
  car.turnSignal = 'hazard';
  sound.playClamp();
  addFloatingText(state, car.x, car.y - 26, 'Blokada na koła!', '#fbbf24');
  showToast(state, `Założono blokadę na ${car.plate}. Kierowca wkrótce opłaci mandat.`, 'ok');
}

export function buyOrSelectTruck(state: GameState, model: TowTruckModel) {
  if (state.upgrades.ownedTrucks.includes(model)) {
    state.towTruck.model = model;
    showToast(state, `Wybrano pojazd: ${TOW_TRUCK_MODELS[model].name}`, 'ok');
    saveGame(state);
    return;
  }
  const def = TOW_TRUCK_MODELS[model];
  if (state.money < def.cost) {
    showToast(state, `Potrzeba ${def.cost} zł na ${def.name}.`, 'err');
    return;
  }
  state.money -= def.cost;
  state.upgrades.ownedTrucks.push(model);
  state.towTruck.model = model;
  addXp(state, 120);
  sound.playLevelUp();
  showToast(state, `Kupiono: ${def.name}!`, 'ok');
  saveGame(state);
}

export function issueDirectFine(state: GameState, carId: string) {
  const car = state.cars.find((c) => c.id === carId);
  if (!car || !car.violation) return;
  const fine = car.fineAmount || state.pricing.fineOverstay;
  state.money += fine;
  state.totalEarned += fine;
  state.ledger.fineRevenue += fine;
  state.ledger.violationsHandled += 1;
  state.stats.totalFines += 1;
  addXp(state, 35);
  sound.playCash();
  addFloatingText(state, car.x, car.y - 26, `Mandat +${fine} zł`, '#f59e0b');
  showToast(state, `Wystawiono mandat ${fine} zł dla ${car.plate}`, 'ok');
  car.violation = null;
  state.alerts = state.alerts.filter((a) => a.carId !== car.id);
  startCarLeaving(state, car, true);
}

export function repairTile(state: GameState, tx: number, ty: number) {
  const tile = state.grid[ty]?.[tx];
  if (!tile || !tile.broken) return;
  const cost = 120;
  if (state.money < cost) {
    showToast(state, 'Brak środków na naprawę (120 zł).', 'err');
    return;
  }
  state.money -= cost;
  state.ledger.repairCost += cost;
  tile.broken = false;
  sound.playBuild();
  const pos = tileToWorldCenter(tx, ty);
  addFloatingText(state, pos.x, pos.y - 20, 'Naprawiono!', '#38bdf8');
  state.alerts = state.alerts.filter((a) => !(a.tile && a.tile.x === tx && a.tile.y === ty));
  showToast(state, 'Urządzenie zostało naprawione.', 'ok');
}

export function applyBuildClick(state: GameState, tx: number, ty: number) {
  if (tx < 0 || ty < 0 || tx >= state.gridCols || ty >= state.gridRows) return;
  const tile = state.grid[ty][tx];
  const tool = state.activeTool;

  if (tool === 'select') {
    if (tile.broken) {
      repairTile(state, tx, ty);
      return;
    }
    const car = state.cars.find((c) => c.targetSpot?.x === tx && c.targetSpot?.y === ty);
    state.selectedCarId = car ? car.id : null;
    return;
  }

  if (tool === 'erase') {
    if (tile.kind === 'entry') {
      showToast(state, 'Nie można usunąć głównego wjazdu.', 'err');
      return;
    }
    if (tile.kind === 'exit' && countSpots(state).exits <= 1) {
      showToast(state, 'Musi pozostać co najmniej jeden wyjazd.', 'err');
      return;
    }
    if (tile.hasCanopy || tile.hasLamp || tile.hasCctv) {
      tile.hasCanopy = false;
      tile.hasLamp = false;
      tile.hasCctv = false;
      state.money += 180;
      sound.playBuild();
      return;
    }
    if (tile.kind !== 'empty') {
      tile.kind = 'empty';
      tile.broken = false;
      state.money += 100;
      sound.playBuild();
      addParticles(state, tileToWorldCenter(tx, ty).x, tileToWorldCenter(tx, ty).y, 8, '#cbd5e1', 50, 3);
      recomputeRatings(state);
    }
    return;
  }

  if (tool === 'move') {
    if (!state.movingTile) {
      if (tile.kind === 'empty' || tile.kind === 'entry' || tile.kind === 'exit') return;
      state.movingTile = { x: tx, y: ty, kind: tile.kind };
      showToast(state, 'Wybierz nowe wolne pole docelowe.', 'ok');
    } else {
      if (tile.kind !== 'empty') {
        showToast(state, 'Pole docelowe musi być puste.', 'warn');
        return;
      }
      const src = state.grid[state.movingTile.y][state.movingTile.x];
      tile.kind = state.movingTile.kind;
      src.kind = 'empty';
      state.movingTile = null;
      sound.playBuild();
      recomputeRatings(state);
    }
    return;
  }

  const def = BUILD_TOOLS.find((t) => t.id === tool);
  if (!def || !def.tileKind) return;

  if (state.level < def.minLevel) {
    showToast(state, `Odblokujesz na poziomie ${def.minLevel}!`, 'warn');
    return;
  }
  if (state.money < def.cost) {
    showToast(state, `Za mało gotówki (potrzeba ${def.cost} zł).`, 'err');
    return;
  }

  // Overlays allowed on existing spots
  if (def.tileKind === 'solar_canopy' && isSpotKind(tile.kind)) {
    if (tile.hasCanopy) return;
    tile.hasCanopy = true;
    state.money -= def.cost;
    addXp(state, 28);
    sound.playBuild();
    recomputeRatings(state);
    return;
  }
  if (def.tileKind === 'lamp' && (isSpotKind(tile.kind) || tile.kind === 'road')) {
    if (tile.hasLamp) return;
    tile.hasLamp = true;
    state.money -= def.cost;
    addXp(state, 18);
    sound.playBuild();
    recomputeRatings(state);
    return;
  }
  if (def.tileKind === 'cctv' && (isSpotKind(tile.kind) || tile.kind === 'road')) {
    if (tile.hasCctv) return;
    tile.hasCctv = true;
    state.money -= def.cost;
    addXp(state, 22);
    sound.playBuild();
    recomputeRatings(state);
    return;
  }

  if (tile.kind === 'entry' || tile.kind === 'exit') {
    showToast(state, 'To pole wjazdu/wyjazdu jest stałe.', 'warn');
    return;
  }

  if (def.tileKind === 'exit' && ty !== 0) {
    showToast(state, 'Dodatkowy wyjazd można postawić tylko w górnym rzędzie przy ulicy.', 'warn');
    return;
  }

  if (def.tileKind === 'barrier' && tile.kind !== 'road' && tile.kind !== 'empty') {
    showToast(state, 'Szlaban postaw na drodze lub wolnym polu.', 'warn');
    return;
  }

  if (tile.kind === def.tileKind) return;

  tile.kind = def.tileKind;
  tile.broken = false;
  state.money -= def.cost;
  addXp(state, 20);
  sound.playBuild();
  const wp = tileToWorldCenter(tx, ty);
  addParticles(state, wp.x, wp.y, 10, '#f59e0b', 60, 3);
  recomputeRatings(state);
}

export function upgradeSurface(state: GameState, target: SurfaceType) {
  const info = SURFACE_INFO[target];
  if (state.surface === target) return;
  if (state.level < info.minLevel) {
    showToast(state, `Odblokujesz na poziomie ${info.minLevel}.`, 'warn');
    return;
  }
  if (state.money < info.cost) {
    showToast(state, `Potrzeba ${info.cost} zł na nawierzchnię.`, 'err');
    return;
  }
  state.money -= info.cost;
  state.surface = target;
  state.cleanliness = Math.min(100, state.cleanliness + 25);
  addXp(state, 110);
  sound.playLevelUp();
  showToast(state, `Ulepszono nawierzchnię: ${info.name}!`, 'ok');
  recomputeRatings(state);
  saveGame(state);
}

export function expandParkingLot(state: GameState) {
  if (state.upgrades.lotExpanded) return;
  if (state.level < 4) {
    showToast(state, 'Powiększenie terenu odblokuje się na poziomie 4.', 'warn');
    return;
  }
  const cost = 12000;
  if (state.money < cost) {
    showToast(state, `Potrzeba ${cost} zł na powiększenie terenu.`, 'err');
    return;
  }
  state.money -= cost;
  state.upgrades.lotExpanded = true;

  const newGrid: GridTile[][] = [];
  for (let y = 0; y < EXPANDED_ROWS; y++) {
    const row: GridTile[] = [];
    for (let x = 0; x < EXPANDED_COLS; x++) {
      if (y < state.gridRows && x < state.gridCols) {
        row.push(state.grid[y][x]);
      } else {
        row.push({
          x,
          y,
          kind: 'empty',
          hasCanopy: false,
          hasLamp: false,
          hasCctv: false,
          broken: false,
          repairTimer: 0,
          dirt: 0.1,
        });
      }
    }
    newGrid.push(row);
  }
  state.grid = newGrid;
  state.gridCols = EXPANDED_COLS;
  state.gridRows = EXPANDED_ROWS;
  addXp(state, 240);
  sound.playLevelUp();
  showToast(state, 'Teren powiększony do 16×10 pól!', 'ok');
  recomputeRatings(state);
  saveGame(state);
}

export function cleanAndRepairAll(state: GameState) {
  const cost = 450;
  if (state.money < cost) {
    showToast(state, 'Potrzeba 450 zł na sprzątanie i naprawę.', 'err');
    return;
  }
  state.money -= cost;
  state.ledger.repairCost += cost;
  state.cleanliness = 100;
  state.towTruck.damage = 0;
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      state.grid[y][x].dirt = 0;
      state.grid[y][x].broken = false;
    }
  }
  state.alerts = state.alerts.filter((a) => !a.tile);
  sound.playBuild();
  showToast(state, 'Plac posprzątany, a holownik naprawiony!', 'ok');
  recomputeRatings(state);
}

export function enterTowMode(state: GameState, targetCarId?: string) {
  state.mode = 'TOW';
  if (targetCarId) {
    state.selectedCarId = targetCarId;
  }
  showToast(state, 'Tryb holownika: W/A/S/D jazda · Spacja hamulec · E podepnij/odepnij', 'ok');
}
