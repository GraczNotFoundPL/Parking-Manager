import { Download, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { useRef } from 'react';
import {
  BRAND_LINE_COLORS,
  LEVELS,
  LOGO_SYMBOLS,
  NEON_PRESETS,
  SEASON_INFO,
  SURFACE_INFO,
  TOW_TRUCK_MODELS,
  formatMoney,
} from '../game/constants';
import { countSpots } from '../game/simulation';
import { BrandingConfig, GameState, NeonStyle, PricingConfig, Season, SurfaceType, TowTruckModel } from '../game/types';

export type PanelId = 'none' | 'pricing' | 'upgrades' | 'finance' | 'branding' | 'settings';

interface PanelsProps {
  panel: PanelId;
  state: GameState;
  onClose: () => void;
  onUpdatePricing: (patch: Partial<PricingConfig>) => void;
  onUpdateBranding: (patch: Partial<BrandingConfig>) => void;
  onSetSeason: (season: Season) => void;
  onUpgradeSurface: (surface: SurfaceType) => void;
  onExpandLot: () => void;
  onBuyUpgrade: (key: 'towSpeed' | 'towArmor' | 'guard' | 'autoClean' | 'anpr') => void;
  onSelectTruck: (model: TowTruckModel) => void;
  onCleanAndRepair: () => void;
  onToggleMute: () => void;
  onExportSave: () => void;
  onImportSave: (text: string) => void;
  onResetGame: () => void;
  onCloseDaySummary: () => void;
}

export function Panels({
  panel,
  state,
  onClose,
  onUpdatePricing,
  onUpdateBranding,
  onSetSeason,
  onUpgradeSurface,
  onExpandLot,
  onBuyUpgrade,
  onSelectTruck,
  onCleanAndRepair,
  onToggleMute,
  onExportSave,
  onImportSave,
  onResetGame,
  onCloseDaySummary,
}: PanelsProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (state.daySummaryOpen && state.lastDaySummary) {
    const l = state.lastDaySummary;
    const revenue =
      l.parkingRevenue +
      l.evRevenue +
      l.washRevenue +
      (l.addonsRevenue ?? 0) +
      l.subscriptionRevenue +
      l.fineRevenue +
      l.towRevenue;
    const costs = l.maintenanceCost + l.electricityCost + l.repairCost + (l.fuelCost ?? 0) + l.guardCost;
    const profit = revenue - costs;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
        <div className="w-full max-w-md bg-[#111722] border border-white/15 rounded-xl p-6 shadow-2xl">
          <h2 className="font-display text-3xl font-bold text-white mb-1">Podsumowanie dnia {l.day}</h2>
          <p className="text-xs text-slate-400 mb-5">
            Obsłużone auta: {l.carsServed} · Interwencje: {l.violationsHandled}
          </p>

          <div className="space-y-1.5 text-sm border-b border-white/10 pb-3 mb-3">
            <Row label="Postój" value={formatMoney(l.parkingRevenue)} pos />
            <Row label="Ładowanie EV" value={formatMoney(l.evRevenue)} pos />
            <Row label="Myjnia" value={formatMoney(l.washRevenue)} pos />
            <Row label="Usługi (rowery, kawa, paczki)" value={formatMoney(l.addonsRevenue ?? 0)} pos />
            <Row label="Abonamenty" value={formatMoney(l.subscriptionRevenue)} pos />
            <Row label="Mandaty" value={formatMoney(l.fineRevenue)} pos />
            <Row label="Holowanie" value={formatMoney(l.towRevenue)} pos />
          </div>

          <div className="space-y-1.5 text-sm border-b border-white/10 pb-3 mb-4">
            <Row label="Utrzymanie placu" value={`-${formatMoney(l.maintenanceCost)}`} />
            <Row label="Energia elektryczna" value={`-${formatMoney(l.electricityCost)}`} />
            <Row label="Naprawy i czystość" value={`-${formatMoney(l.repairCost)}`} />
            <Row label="Paliwo holownika" value={`-${formatMoney(l.fuelCost ?? 0)}`} />
            <Row label="Strażnik" value={`-${formatMoney(l.guardCost)}`} />
          </div>

          <div className="flex items-center justify-between text-base font-semibold mb-5">
            <span className="text-slate-200">Wynik netto</span>
            <span className={`font-mono-num ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {profit >= 0 ? '+' : ''}
              {formatMoney(profit)}
            </span>
          </div>

          <button
            onClick={onCloseDaySummary}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
          >
            Rozpocznij dzień {state.day}
          </button>
        </div>
      </div>
    );
  }

  if (panel === 'none') return null;

  const spots = countSpots(state);
  const nextLevel = LEVELS.find((l) => l.level === state.level + 1);
  const curLevelDef = LEVELS.find((l) => l.level === state.level) ?? LEVELS[0];

  const titles: Record<Exclude<PanelId, 'none'>, string> = {
    pricing: 'Cennik i zasady',
    upgrades: 'Rozwój i ulepszenia',
    finance: 'Finanse i oceny kierowców',
    branding: 'Szyld, branding i pora roku',
    settings: 'Ustawienia i zapis gry',
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4">
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col bg-[#111722] border border-white/15 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">{titles[panel]}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {panel === 'pricing' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <SliderField
                  label="Stawka za godzinę"
                  value={state.pricing.hourlyRate}
                  min={2}
                  max={30}
                  step={1}
                  display={`${state.pricing.hourlyRate} zł/h`}
                  onChange={(v) => onUpdatePricing({ hourlyRate: v })}
                />
                <SliderField
                  label="Opłata minimalna"
                  value={state.pricing.minFee}
                  min={2}
                  max={25}
                  step={1}
                  display={`${state.pricing.minFee} zł`}
                  onChange={(v) => onUpdatePricing({ minFee: v })}
                />
                <SliderField
                  label="Cena ładowania EV"
                  value={state.pricing.evRatePerKwh}
                  min={1}
                  max={8}
                  step={0.2}
                  display={`${state.pricing.evRatePerKwh.toFixed(1)} zł/kWh`}
                  onChange={(v) => onUpdatePricing({ evRatePerKwh: Number(v.toFixed(1)) })}
                />
                <SliderField
                  label="Cena myjni"
                  value={state.pricing.carWashPrice}
                  min={15}
                  max={80}
                  step={1}
                  display={`${state.pricing.carWashPrice} zł`}
                  onChange={(v) => onUpdatePricing({ carWashPrice: v })}
                />
              </div>

              <div className="pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
                <SliderField
                  label="Mandat za przekroczenie czasu"
                  value={state.pricing.fineOverstay}
                  min={50}
                  max={500}
                  step={10}
                  display={`${state.pricing.fineOverstay} zł`}
                  onChange={(v) => onUpdatePricing({ fineOverstay: v })}
                />
                <SliderField
                  label="Mandat za miejsce specjalne"
                  value={state.pricing.fineSpecialSpot}
                  min={150}
                  max={900}
                  step={25}
                  display={`${state.pricing.fineSpecialSpot} zł`}
                  onChange={(v) => onUpdatePricing({ fineSpecialSpot: v })}
                />
                <SliderField
                  label="Mandat EV bez ładowania"
                  value={state.pricing.fineEvNoCharge}
                  min={100}
                  max={600}
                  step={20}
                  display={`${state.pricing.fineEvNoCharge} zł`}
                  onChange={(v) => onUpdatePricing({ fineEvNoCharge: v })}
                />
                <SliderField
                  label="Promocja (rabat)"
                  value={state.pricing.promoDiscountPct}
                  min={0}
                  max={50}
                  step={5}
                  display={state.pricing.promoDiscountPct === 0 ? 'Brak' : `-${state.pricing.promoDiscountPct}%`}
                  onChange={(v) => onUpdatePricing({ promoDiscountPct: v })}
                />
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-white">Abonamenty dzienne</div>
                  <div className="text-xs text-slate-400">
                    Stały przychód dzienny zależny od liczby miejsc i reputacji.
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-amber-400 text-sm">
                    {state.pricing.subscriptionPrice} zł/dzień
                  </span>
                  <button
                    onClick={() => onUpdatePricing({ subscriptionActive: !state.pricing.subscriptionActive })}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      state.pricing.subscriptionActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-300 border border-white/10'
                    }`}
                  >
                    {state.pricing.subscriptionActive ? 'Aktywne' : 'Wyłączone'}
                  </button>
                </div>
              </div>
            </>
          )}

          {panel === 'upgrades' && (
            <>
              <div className="p-4 rounded-lg bg-slate-900/70 border border-white/10">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="font-semibold text-white">
                    Poziom {state.level}: {curLevelDef.name}
                  </span>
                  <span className="font-mono-num text-xs text-amber-400">
                    {nextLevel ? `${Math.round(state.xp)} / ${nextLevel.xpRequired} PD` : 'Maksymalny poziom'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden mb-2">
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{
                      width: nextLevel
                        ? `${Math.min(100, Math.round(((state.xp - curLevelDef.xpRequired) / (nextLevel.xpRequired - curLevelDef.xpRequired)) * 100))}%`
                        : '100%',
                    }}
                  />
                </div>
                {nextLevel && (
                  <div className="text-xs text-slate-400">
                    Odblokowania na poziomie {nextLevel.level}: {nextLevel.unlocks.join(' · ')}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Nawierzchnia placu</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['dirt', 'asphalt', 'cobblestone'] as SurfaceType[]).map((sKey) => {
                    const info = SURFACE_INFO[sKey];
                    const active = state.surface === sKey;
                    const locked = state.level < info.minLevel;
                    return (
                      <button
                        key={sKey}
                        disabled={active || locked}
                        onClick={() => onUpgradeSurface(sKey)}
                        className={`text-left p-3.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-emerald-950/50 border-emerald-500/60'
                            : locked
                              ? 'bg-slate-900/40 border-white/5 opacity-60 cursor-not-allowed'
                              : 'bg-slate-900/70 border-white/10 hover:border-amber-400/60 cursor-pointer'
                        }`}
                      >
                        <div className="font-semibold text-white text-sm mb-0.5">{info.name}</div>
                        <div className="text-xs text-slate-400 mb-2 leading-snug">{info.desc}</div>
                        <div className="font-mono-num text-xs font-semibold text-amber-400">
                          {active ? 'Aktywna' : locked ? `Od poz. ${info.minLevel}` : formatMoney(info.cost)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Flota holowników</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  {(['standard', 'flatbed', 'heavy'] as TowTruckModel[]).map((mKey) => {
                    const m = TOW_TRUCK_MODELS[mKey];
                    const owned = state.upgrades.ownedTrucks.includes(mKey);
                    const active = state.towTruck.model === mKey;
                    return (
                      <button
                        key={mKey}
                        onClick={() => onSelectTruck(mKey)}
                        className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-slate-900/70 border-white/10 hover:border-amber-400/50'
                        }`}
                      >
                        <div className="font-semibold text-white text-sm mb-0.5">{m.name}</div>
                        <div className="text-xs text-slate-400 mb-2 leading-snug">{m.desc}</div>
                        <div className="font-mono-num text-xs font-semibold text-amber-400">
                          {active ? 'Wybrany' : owned ? 'W garażu — użyj' : formatMoney(m.cost)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Ulepszenia operacyjne</h3>
                <div className="space-y-2.5">
                  <UpgradeRow
                    title="System e-Bilet (rozpoznawanie tablic)"
                    desc="Przyspiesza wjazd/wyjazd i automatycznie obciąża dłużników."
                    price={state.upgrades.hasAnpr ? 'Aktywny' : state.level < 3 ? 'Od poz. 3' : formatMoney(3800)}
                    disabled={state.upgrades.hasAnpr || state.level < 3}
                    onClick={() => onBuyUpgrade('anpr')}
                  />
                  <UpgradeRow
                    title={`Silnik holownika (poz. ${state.upgrades.towSpeedLevel}/4)`}
                    desc="Większa prędkość i przyspieszenie z przyczepionym autem."
                    price={state.upgrades.towSpeedLevel >= 4 ? 'Maks.' : formatMoney(1800 * state.upgrades.towSpeedLevel)}
                    disabled={state.upgrades.towSpeedLevel >= 4}
                    onClick={() => onBuyUpgrade('towSpeed')}
                  />
                  <UpgradeRow
                    title={`Wzmocnienie holownika (poz. ${state.upgrades.towArmorLevel}/4)`}
                    desc="Mniejsze uszkodzenia podczas kolizji w mieście."
                    price={state.upgrades.towArmorLevel >= 4 ? 'Maks.' : formatMoney(1600 * state.upgrades.towArmorLevel)}
                    disabled={state.upgrades.towArmorLevel >= 4}
                    onClick={() => onBuyUpgrade('towArmor')}
                  />
                  <UpgradeRow
                    title="Strażnik parkingu"
                    desc="Szybciej wykrywa naruszenia i wydłuża czas na reakcję. Koszt 320 zł/dzień."
                    price={state.upgrades.hasGuard ? 'Zatrudniony' : formatMoney(2400)}
                    disabled={state.upgrades.hasGuard}
                    onClick={() => onBuyUpgrade('guard')}
                  />
                  <UpgradeRow
                    title={`Powiększenie terenu (${state.upgrades.lotExpanded ? '16×10' : '12×8 → 16×10'})`}
                    desc="Odblokowuje dodatkowe 64 pola pod nowe miejsca i myjnię (od poz. 4)."
                    price={state.upgrades.lotExpanded ? 'Powiększony' : state.level < 4 ? 'Od poz. 4' : formatMoney(12000)}
                    disabled={state.upgrades.lotExpanded || state.level < 4}
                    onClick={onExpandLot}
                  />
                  <UpgradeRow
                    title={`Ekipa sprzątająca (poz. ${state.upgrades.autoCleanLevel}/3)`}
                    desc="Automatycznie utrzymuje czystość nawierzchni."
                    price={state.upgrades.autoCleanLevel >= 3 ? 'Maks.' : formatMoney(1400 * (state.upgrades.autoCleanLevel + 1))}
                    disabled={state.upgrades.autoCleanLevel >= 3}
                    onClick={() => onBuyUpgrade('autoClean')}
                  />
                  <UpgradeRow
                    title="Sprzątanie placu i naprawa holownika"
                    desc="Przywraca 100% czystości, usuwa awarie i naprawia holownik."
                    price={formatMoney(450)}
                    disabled={false}
                    onClick={onCleanAndRepair}
                  />
                </div>
              </div>
            </>
          )}

          {panel === 'finance' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pb-4 border-b border-white/10">
                <RatingCard label="Cena" val={state.ratings.price} />
                <RatingCard label="Nawierzchnia" val={state.ratings.surface} />
                <RatingCard label="Bezpieczeństwo" val={state.ratings.safety} />
                <RatingCard label="Czystość" val={state.ratings.cleanliness} />
                <RatingCard label="Specjalne" val={state.ratings.specialSpots} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 mb-2">Bilans dnia {state.day}</h3>
                  <div className="space-y-1.5">
                    <Row label="Postój" value={formatMoney(state.ledger.parkingRevenue)} pos />
                    <Row label="Ładowanie EV" value={formatMoney(state.ledger.evRevenue)} pos />
                    <Row label="Myjnia" value={formatMoney(state.ledger.washRevenue)} pos />
                    <Row label="Usługi dodatkowe" value={formatMoney(state.ledger.addonsRevenue ?? 0)} pos />
                    <Row label="Abonamenty" value={formatMoney(state.ledger.subscriptionRevenue)} pos />
                    <Row label="Mandaty" value={formatMoney(state.ledger.fineRevenue)} pos />
                    <Row label="Holowanie" value={formatMoney(state.ledger.towRevenue)} pos />
                    <Row label="Paliwo" value={`-${formatMoney(state.ledger.fuelCost ?? 0)}`} />
                    <Row label="Naprawy" value={`-${formatMoney(state.ledger.repairCost)}`} />
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 mb-2">Infrastruktura i statystyki</h3>
                  <div className="space-y-1.5">
                    <Row label="Miejsca łącznie" value={`${spots.total}`} />
                    <Row label="Specjalne (N/R/EV/VIP)" value={`${spots.disabled}/${spots.family}/${spots.ev}/${spots.vip}`} />
                    <Row label="Parkomaty / Szlabany" value={`${spots.payMachines} / ${spots.barriers}`} />
                    <Row label="Obsłużone auta" value={`${state.stats.totalCarsServed}`} />
                    <Row label="Odholowane pojazdy" value={`${state.stats.totalTowed}`} />
                    <Row label="Wystawione mandaty" value={`${state.stats.totalFines}`} />
                    <Row label="Łączne przychody" value={formatMoney(state.totalEarned)} pos />
                  </div>
                </div>
              </div>
            </>
          )}

          {panel === 'branding' && (
            <div className="space-y-5">
              {/* Live marquee sign preview */}
              <div className="p-5 rounded-lg bg-slate-950/90 border border-white/10 flex items-center justify-center">
                <div
                  className="inline-flex items-center gap-3 px-4 py-2 rounded border-2 bg-slate-900"
                  style={{
                    borderColor: NEON_PRESETS[state.branding.neonStyle].color,
                    boxShadow:
                      state.branding.neonStyle !== 'off'
                        ? `0 0 18px ${NEON_PRESETS[state.branding.neonStyle].color}66`
                        : 'none',
                  }}
                >
                  <div
                    className="w-8 h-7 rounded flex items-center justify-center font-display font-extrabold text-lg"
                    style={{
                      backgroundColor: NEON_PRESETS[state.branding.neonStyle].color,
                      color: state.branding.neonStyle === 'amber' ? '#0f172a' : '#ffffff',
                    }}
                  >
                    {state.branding.logoSymbol}
                  </div>
                  <span className="font-display font-bold text-xl tracking-wide text-white uppercase">
                    {state.branding.lotName || 'Parking'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Nazwa parkingu na szyldzie</label>
                <input
                  type="text"
                  maxLength={22}
                  value={state.branding.lotName}
                  onChange={(e) => onUpdateBranding({ lotName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  placeholder="Np. Parking Centrum"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Symbol logo</div>
                <div className="flex items-center gap-2">
                  {LOGO_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      onClick={() => onUpdateBranding({ logoSymbol: sym })}
                      className={`w-11 h-10 rounded-lg font-display font-bold text-lg border cursor-pointer transition-colors ${
                        state.branding.logoSymbol === sym
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-200 border-white/10 hover:border-amber-400/50'
                      }`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Kolor malowanych linii na placu</div>
                <div className="flex flex-wrap items-center gap-2">
                  {BRAND_LINE_COLORS.map((col) => (
                    <button
                      key={col.value}
                      onClick={() => onUpdateBranding({ lineColor: col.value })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-2 cursor-pointer transition-colors ${
                        state.branding.lineColor === col.value
                          ? 'bg-white/15 border-amber-400 text-white'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-sm border border-black/40" style={{ backgroundColor: col.value }} />
                      {col.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Styl oświetlenia neonowego</div>
                <div className="flex flex-wrap items-center gap-2">
                  {(Object.keys(NEON_PRESETS) as NeonStyle[]).map((key) => {
                    const p = NEON_PRESETS[key];
                    return (
                      <button
                        key={key}
                        onClick={() => onUpdateBranding({ neonStyle: key })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-2 cursor-pointer transition-colors ${
                          state.branding.neonStyle === key
                            ? 'bg-white/15 border-amber-400 text-white'
                            : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="text-xs font-semibold text-slate-400 mb-2">Pora roku (zmienia się też automatycznie co 2 dni)</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['spring', 'summer', 'autumn', 'winter'] as Season[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => onSetSeason(s)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        state.season === s
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-200 border-white/10 hover:border-amber-400/50'
                      }`}
                    >
                      {SEASON_INFO[s].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {panel === 'settings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-900/70 border border-white/10">
                <div>
                  <div className="font-semibold text-white">Efekty dźwiękowe</div>
                  <div className="text-xs text-slate-400">Silnik holownika, wciągarka, szlabany, klakson i alerty.</div>
                </div>
                <button
                  onClick={onToggleMute}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  {state.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  {state.muted ? 'Wyciszono' : 'Włączone'}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-900/70 border border-white/10">
                <div>
                  <div className="font-semibold text-white">Zapis lokalny (.json)</div>
                  <div className="text-xs text-slate-400">
                    Postęp zapisuje się automatycznie. Możesz też wykonać kopię zapasową lub wczytać plik.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onExportSave}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Eksportuj
                  </button>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Importuj
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => {
                        if (typeof r.result === 'string') onImportSave(r.result);
                      };
                      r.readAsText(f);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-900/70 border border-white/10">
                <div>
                  <div className="font-semibold text-white">Nowa rozgrywka</div>
                  <div className="text-xs text-slate-400">Resetuje obecny stan i zaczyna od poziomu 1.</div>
                </div>
                <button
                  onClick={onResetGame}
                  className="px-3.5 py-2 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/30 text-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Zacznij od nowa
                </button>
              </div>

              <div className="pt-2 text-xs text-slate-400">
                Skróty klawiszowe: W/A/S/D — jazda · Spacja — hamulec · E — hak / tankowanie · H — klakson · M — mapa · F11 — pełny ekran · P — pauza.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, pos }: { label: string; value: string; pos?: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs py-0.5">
      <span className="text-slate-300">{label}</span>
      <span className={`font-mono-num font-semibold ${pos ? 'text-emerald-400' : 'text-slate-200'}`}>{value}</span>
    </div>
  );
}

function RatingCard({ label, val }: { label: string; val: number }) {
  return (
    <div className="p-2.5 rounded-lg bg-slate-900/70 border border-white/10 text-center">
      <div className="text-[11px] text-slate-400 mb-0.5">{label}</div>
      <div className="font-mono-num text-lg font-bold text-amber-400">{val.toFixed(1)}</div>
    </div>
  );
}

function UpgradeRow({
  title,
  desc,
  price,
  disabled,
  onClick,
}: {
  title: string;
  desc: string;
  price: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-900/70 border border-white/10">
      <div>
        <div className="font-semibold text-white text-sm">{title}</div>
        <div className="text-xs text-slate-400">{desc}</div>
      </div>
      <button
        disabled={disabled}
        onClick={onClick}
        className={`px-3.5 py-2 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap shrink-0 transition-colors ${
          disabled
            ? 'bg-slate-800/70 text-slate-400 cursor-not-allowed'
            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
        }`}
      >
        {price}
      </button>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono-num font-semibold text-amber-400">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="pm-slider"
      />
    </div>
  );
}
