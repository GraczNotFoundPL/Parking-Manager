export type GameScreen = 'TITLE' | 'PLAYING';
export type GameMode = 'MANAGE' | 'BUILD' | 'TOW';
export type SurfaceType = 'dirt' | 'asphalt' | 'cobblestone';

export type TileKind =
  | 'empty'
  | 'road'
  | 'entry'
  | 'exit'
  | 'spot_regular'
  | 'spot_disabled'
  | 'spot_family'
  | 'spot_ev'
  | 'spot_vip'
  | 'booth'
  | 'pay_machine'
  | 'barrier'
  | 'lamp'
  | 'cctv'
  | 'solar_canopy'
  | 'car_wash'
  | 'trash_bin'
  | 'bike_rack'
  | 'parcel_locker'
  | 'coffee_kiosk';

export type BuildTool =
  | 'select'
  | 'road'
  | 'spot_regular'
  | 'spot_disabled'
  | 'spot_family'
  | 'spot_ev'
  | 'spot_vip'
  | 'pay_machine'
  | 'barrier'
  | 'lamp'
  | 'cctv'
  | 'solar_canopy'
  | 'car_wash'
  | 'bike_rack'
  | 'parcel_locker'
  | 'coffee_kiosk'
  | 'exit'
  | 'move'
  | 'erase';

export type CarBodyType = 'sedan' | 'suv' | 'hatchback' | 'ev' | 'vip' | 'van' | 'wreck';

export type ViolationType =
  | 'overstay'
  | 'wrong_disabled'
  | 'wrong_family'
  | 'wrong_ev'
  | 'blocking'
  | 'unpaid_escape'
  | 'wreck';

export type CarState =
  | 'approaching'
  | 'waiting_entry'
  | 'entering'
  | 'driving_to_spot'
  | 'parked'
  | 'driving_to_exit'
  | 'waiting_exit'
  | 'exiting'
  | 'leaving_city'
  | 'towed'
  | 'wreck_street';

export interface GridTile {
  x: number;
  y: number;
  kind: TileKind;
  hasCanopy: boolean;
  hasLamp: boolean;
  hasCctv: boolean;
  broken: boolean;
  repairTimer: number;
  dirt: number; // 0..1
  queueCount?: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Car {
  id: string;
  body: CarBodyType;
  color: string;
  accentColor: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  width: number;
  length: number;
  state: CarState;
  targetSpot: { x: number; y: number } | null;
  path: Point[];
  isEv: boolean;
  isDisabledPermitted: boolean;
  isFamilyPermitted: boolean;
  isVip: boolean;
  isSubscriber: boolean;
  parkedTime: number;
  paidTime: number; // seconds paid for
  evChargeKwh: number;
  washed: boolean;
  violation: ViolationType | null;
  violationTimer: number; // seconds left before heavy penalty / escape
  violationMaxTime: number;
  fineAmount: number;
  entryFeePaid: number;
  plate: string;
  waitTimer: number;
  damage: number; // 0..100
  headlightsOn: boolean;
  braking: boolean;
  blinkTimer: number;
  towReward: number;
  turnSignal: 'none' | 'left' | 'right' | 'hazard';
  clamped: boolean;
  clampTimer: number;
  noDamageBonus: number;
  coffeeBought?: boolean;
}

export interface Pedestrian {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  color: string;
  hairColor: string;
  walkPhase: number;
  axis: 'h' | 'v';
  dir: 1 | -1;
  minCoord: number;
  maxCoord: number;
  scaredTimer: number;
}

export type TowTruckModel = 'standard' | 'flatbed' | 'heavy';

export type RadioStation = 'off' | 'lofi' | 'funk' | 'synth';

export interface TrafficCar {
  id: string;
  body: CarBodyType;
  color: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  maxSpeed: number;
  roadAxis: 'h' | 'v';
  roadIndex: number; // which street line
  dir: 1 | -1;
  laneOffset: number;
  braking: boolean;
}

export interface TowTruck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  steerAngle: number;
  attachedCarId: string | null;
  damage: number; // 0..100
  fuel: number; // 0..100
  model: TowTruckModel;
  beaconPhase: number;
  handbraking: boolean;
  hornTimer: number;
  wheelsSkid: Point[];
  turnSignal: 'none' | 'left' | 'right' | 'hazard';
}

export interface PricingConfig {
  hourlyRate: number; // PLN / hour
  minFee: number; // PLN
  evRatePerKwh: number; // PLN / kWh
  fineOverstay: number; // PLN
  fineSpecialSpot: number; // PLN
  fineEvNoCharge: number; // PLN
  promoDiscountPct: number; // 0..50%
  subscriptionActive: boolean;
  subscriptionPrice: number; // PLN / day
  carWashPrice: number; // PLN
}

export interface UpgradesState {
  towSpeedLevel: number; // 1..4
  towArmorLevel: number; // 1..4
  hasGuard: boolean;
  lotExpanded: boolean; // expands from 12x8 to 16x10 on Lv4+
  autoCleanLevel: number; // 0..3
  hasAnpr: boolean; // e-Bilet / rozpoznawanie tablic
  ownedTrucks: TowTruckModel[];
}

export interface RatingsBreakdown {
  overall: number; // 0..5
  price: number;
  surface: number;
  safety: number;
  cleanliness: number;
  specialSpots: number;
}

export interface DailyLedger {
  day: number;
  parkingRevenue: number;
  evRevenue: number;
  washRevenue: number;
  addonsRevenue: number;
  subscriptionRevenue: number;
  fineRevenue: number;
  towRevenue: number;
  maintenanceCost: number;
  electricityCost: number;
  repairCost: number;
  fuelCost: number;
  guardCost: number;
  carsServed: number;
  violationsHandled: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ActiveEvent {
  id: string;
  kind: 'rain' | 'breakdown' | 'escape' | 'wreck';
  title: string;
  description: string;
  timeLeft: number;
  targetTile?: { x: number; y: number };
  targetCarId?: string;
}

export interface AlertItem {
  id: string;
  carId?: string;
  tile?: { x: number; y: number };
  severity: 'warning' | 'critical' | 'info';
  title: string;
  detail: string;
  timeLeft: number;
  maxTime: number;
  actionLabel?: string;
  actionType?: 'tow' | 'repair' | 'fine';
}

export interface CityBuilding {
  x: number;
  y: number;
  w: number;
  h: number;
  height: number; // 2.5D extrusion height
  roofColor: string;
  wallColor: string;
  accentColor: string;
  style: 'residential' | 'office' | 'commercial' | 'industrial' | 'police';
  label?: string;
  hasNeon?: boolean;
  neonColor?: string;
  windowsRows: number;
  windowsCols: number;
  acUnits: { rx: number; ry: number; rw: number; rh: number }[];
}

export interface StreetLamp {
  x: number;
  y: number;
}

export interface TreeProp {
  x: number;
  y: number;
  r: number;
  shade: string;
}

export interface TrafficLight {
  ix: number;
  iy: number;
  phase: 'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow';
  timer: number;
}

export interface CityMapData {
  worldWidth: number;
  worldHeight: number;
  roadWidth: number;
  hRoads: number[]; // y centers
  vRoads: number[]; // x centers
  buildings: CityBuilding[];
  lamps: StreetLamp[];
  trees: TreeProp[];
  impoundZone: { x: number; y: number; w: number; h: number };
  serviceZone: { x: number; y: number; w: number; h: number }; // Gas station & repair workshop
  lotOrigin: { x: number; y: number };
  lotEntryWorld: Point;
  lotExitWorld: Point;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface GameState {
  version: number;
  screen: GameScreen;
  mode: GameMode;
  paused: boolean;
  speedMultiplier: 1 | 2;
  muted: boolean;

  money: number;
  totalEarned: number;
  xp: number;
  level: number;
  reputation: number; // 0..100
  cleanliness: number; // 0..100

  day: number;
  timeOfDay: number; // 0..1440 minutes (starts 08:30 = 510)
  season: Season;
  snowLevel: number; // 0..1 snow accumulation on lot in winter
  leafLevel: number; // 0..1 autumn leaves accumulation on lot
  isRaining: boolean;
  rainIntensity: number; // 0..1
  cityEvent: CityEvent | null;
  branding: BrandingConfig;

  surface: SurfaceType;
  gridCols: number;
  gridRows: number;
  grid: GridTile[][];

  cars: Car[];
  traffic: TrafficCar[];
  pedestrians: Pedestrian[];
  towTruck: TowTruck;
  pricing: PricingConfig;
  upgrades: UpgradesState;
  ratings: RatingsBreakdown;
  ledger: DailyLedger;
  ledgerHistory: DailyLedger[];

  events: ActiveEvent[];
  alerts: AlertItem[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  dirtTracks: { x: number; y: number; angle: number; alpha: number }[];
  trafficLights: TrafficLight[];
  radioStation: RadioStation;
  rushHourBypassOpen: boolean;
  cashierWaveTimer: number;
  policeSirenTimer: number;
  mapOpen: boolean;

  activeTool: BuildTool;
  movingTile: { x: number; y: number; kind: TileKind } | null;
  hoverTile: { x: number; y: number } | null;
  selectedCarId: string | null;

  spawnTimer: number;
  eventTimer: number;
  autosaveTimer: number;
  stats: {
    totalCarsServed: number;
    totalTowed: number;
    totalFines: number;
    perfectTows: number;
  };
  toastMessage: { text: string; tone: 'ok' | 'warn' | 'err'; timer: number } | null;
  gpsPath: Point[];
  gpsDistanceKm: number;
  daySummaryOpen: boolean;
  lastDaySummary: DailyLedger | null;
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface CityEvent {
  id: string;
  title: string;
  description: string;
  demandMult: number;
  priceTolerance: number; // extra PLN allowed without hurting price rating
  timeLeft: number;
  maxTime: number;
}

export type NeonStyle = 'amber' | 'sky' | 'rose' | 'emerald' | 'off';

export interface BrandingConfig {
  lotName: string;
  logoSymbol: string;
  lineColor: string;
  neonStyle: NeonStyle;
}

export interface SavePayload {
  version: number;
  savedAt: string;
  money: number;
  totalEarned: number;
  xp: number;
  level: number;
  reputation: number;
  cleanliness: number;
  day: number;
  timeOfDay: number;
  season?: Season;
  branding?: BrandingConfig;
  surface: SurfaceType;
  gridCols: number;
  gridRows: number;
  grid: GridTile[][];
  pricing: PricingConfig;
  upgrades: UpgradesState;
  ledger: DailyLedger;
  ledgerHistory: DailyLedger[];
  stats: GameState['stats'];
  fuel?: number;
  towModel?: TowTruckModel;
  radioStation?: RadioStation;
}
