import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GameMode } from '../game/types';
import { PanelId } from './Panels';

interface TutorialStep {
  title: string;
  body: string;
  tip: string;
  actionLabel?: string;
  mode?: GameMode;
  panel?: PanelId;
}

const STEPS: TutorialStep[] = [
  {
    title: 'Witaj w Parking Manager',
    body: 'Rozbudowuj miejski parking od żwirowego placu po centrum premium. U góry ekranu widzisz stan kasy, poziom i XP, obłożenie miejsc, ocenę kierowców oraz zegar dnia.',
    tip: 'Kliknij przycisk pauzy lub 2x, aby przyspieszyć czas symulacji.',
  },
  {
    title: 'Budowa i układ placu',
    body: 'W trybie Buduj rozmieszczasz na siatce drogi dojazdowe, miejsca postojowe, dodatkowy wyjazd na godziny szczytu, stojaki na rowery, paczkomat i kiosk kawowy.',
    tip: 'Każde miejsce musi stykać się z drogą dojazdową, aby kierowcy mogli wjechać i wyjechać.',
    actionLabel: 'Otwórz tryb Buduj',
    mode: 'BUILD',
  },
  {
    title: 'Rozwój, nawierzchnia i ulepszenia',
    body: 'W panelu Rozwój zmieniasz nawierzchnię (żwir → asfalt → kostka), powiększasz teren do 16×10, kupujesz system e-Bilet, strażnika oraz lepsze holowniki (laweta, ciężki holownik).',
    tip: 'Poziom 3 odblokowuje parkomaty, automatyczne szlabany i ładowarki EV.',
    actionLabel: 'Otwórz Rozwój',
    panel: 'upgrades',
  },
  {
    title: 'Cennik, mandaty i eventy miejskie',
    body: 'W zakładce Cennik sterujesz stawką za godzinę, opłatą minimalną, ceną ładowania EV, mandatami i abonamentami. Eventy (mecz, koncert, targi) zwiększają ruch i tolerancję wyższych cen.',
    tip: 'Zbyt wysokie ceny poza eventami obniżają ocenę kierowców i napływ aut.',
    actionLabel: 'Otwórz Cennik',
    panel: 'pricing',
  },
  {
    title: 'Kontrola aut i blokady kół',
    body: 'W trybie Plac kliknij dowolny zaparkowany samochód, aby sprawdzić bilet i czas postoju. Gdy kierowca łamie przepisy, możesz wystawić mandat, założyć blokadę koła albo odholować auto.',
    tip: 'Pojazdy nieuprawnione na miejscach dla niepełnosprawnych, rodzinnych i EV dają wyższy mandat.',
    actionLabel: 'Przejdź do trybu Plac',
    mode: 'MANAGE',
  },
  {
    title: 'Ręczne holowanie (WASD)',
    body: 'Gdy pojawi się alert naruszenia, przełącz na Holownik. Podjedź blisko auta i naciśnij E, aby je podpiąć, a następnie jedź trasą GPS (~2 km) na parking policyjny i odepnij klawiszem E.',
    tip: 'W/A/S/D — jazda · Spacja — ręczny · E — podpięcie · H — klakson. Kolizje obniżają wypłatę!',
    actionLabel: 'Wypróbuj Holownik',
    mode: 'TOW',
  },
  {
    title: 'Warsztat, pory roku i własny szyld',
    body: 'Paliwo uzupełnisz i holownik naprawisz w warsztacie na wschód od parkingu. Jesienią zmiataj liście, zimą odśnieżaj plac i uważaj na śliskie zakręty. Mapę miasta otwierasz klawiszem M.',
    tip: 'W zakładce Szyld ustawisz własną nazwę, symbol logo, kolor linii i styl neonów.',
    actionLabel: 'Otwórz Szyld',
    panel: 'branding',
  },
];

interface TutorialOverlayProps {
  stepIndex: number;
  onChangeStep: (next: number) => void;
  onClose: (completed: boolean) => void;
  onTriggerAction: (mode?: GameMode, panel?: PanelId) => void;
}

export function TutorialOverlay({
  stepIndex,
  onChangeStep,
  onClose,
  onTriggerAction,
}: TutorialOverlayProps) {
  const safeIdx = Math.max(0, Math.min(STEPS.length - 1, stepIndex));
  const step = STEPS[safeIdx];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === STEPS.length - 1;
  const pct = Math.round(((safeIdx + 1) / STEPS.length) * 100);

  return (
    <div className="pointer-events-auto fixed bottom-24 left-4 z-40 w-[360px] max-w-[calc(100vw-2rem)] rounded-xl border border-amber-400/35 bg-[#0f1520]/96 p-5 shadow-2xl backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono-num text-[11px] font-semibold text-amber-400">
            Samouczek · {safeIdx + 1} / {STEPS.length}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-white">
            {step.title}
          </h3>
        </div>
        <button
          onClick={() => onClose(false)}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          title="Zamknij samouczek"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-amber-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="mt-3.5 text-[13px] leading-relaxed text-slate-200">
        {step.body}
      </p>

      <p className="mt-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs leading-relaxed text-slate-300">
        {step.tip}
      </p>

      {step.actionLabel && (
        <button
          onClick={() => onTriggerAction(step.mode, step.panel)}
          className="mt-3 w-full rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 cursor-pointer"
        >
          {step.actionLabel}
        </button>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <button
          onClick={() => onClose(false)}
          className="text-xs text-slate-400 transition-colors hover:text-white cursor-pointer"
        >
          Pomiń
        </button>

        <div className="flex items-center gap-1.5">
          <button
            disabled={isFirst}
            onClick={() => onChangeStep(safeIdx - 1)}
            className="inline-flex items-center gap-1 rounded-md border border-white/12 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Wstecz
          </button>
          <button
            onClick={() => (isLast ? onClose(true) : onChangeStep(safeIdx + 1))}
            className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isLast ? 'Zakończ' : 'Dalej'}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
