import { Lock, Truck, X } from 'lucide-react';
import { VIOLATION_LABELS, formatMoney } from '../game/constants';
import { Car } from '../game/types';

interface CarInspectorProps {
  car: Car;
  onClose: () => void;
  onTow: (carId: string) => void;
  onClamp: (carId: string) => void;
  onFine: (carId: string) => void;
}

const BODY_LABELS: Record<Car['body'], string> = {
  sedan: 'Sedan',
  suv: 'SUV',
  hatchback: 'Hatchback',
  ev: 'Elektryczny (EV)',
  vip: 'Limuzyna VIP',
  van: 'Dostawczy',
  wreck: 'Wrak',
};

export function CarInspector({ car, onClose, onTow, onClamp, onFine }: CarInspectorProps) {
  const perks: string[] = [];
  if (car.isEv) perks.push('EV');
  if (car.isDisabledPermitted) perks.push('Karta niepełnospr.');
  if (car.isFamilyPermitted) perks.push('Karta rodzinna');
  if (car.isVip) perks.push('VIP');
  if (car.isSubscriber) perks.push('Abonament');

  return (
    <div className="pointer-events-auto w-72 bg-[#101620]/95 border border-white/15 rounded-xl p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <div className="font-mono-num font-bold text-white text-base leading-tight">{car.plate}</div>
          <div className="text-xs text-slate-400">{BODY_LABELS[car.body]}</div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Zamknij podgląd"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-1 text-xs border-y border-white/10 py-2.5 mb-3">
        <div className="flex justify-between">
          <span className="text-slate-400">Uprawnienia</span>
          <span className="text-slate-200 text-right">{perks.length ? perks.join(', ') : 'Brak'}</span>
        </div>
        {car.state !== 'wreck_street' && (
          <div className="flex justify-between">
            <span className="text-slate-400">Czas postoju</span>
            <span className="font-mono-num text-white">
              {Math.round(car.parkedTime)} / {Math.round(car.paidTime)} s
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-400">Uszkodzenia</span>
          <span className="font-mono-num text-slate-200">{Math.round(car.damage)}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Status</span>
          <span className={car.violation ? 'text-amber-400 font-semibold' : 'text-emerald-400'}>
            {car.clamped
              ? `Blokada (${Math.ceil(car.clampTimer)} s)`
              : car.violation
                ? VIOLATION_LABELS[car.violation]
                : 'Opłacony'}
          </span>
        </div>
        {car.violation && (
          <div className="flex justify-between">
            <span className="text-slate-400">Mandat / holowanie</span>
            <span className="font-mono-num text-emerald-400">
              {formatMoney(car.fineAmount || car.towReward)}
            </span>
          </div>
        )}
      </div>

      {car.violation && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => onTow(car.id)}
            className="col-span-2 py-1.5 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5" />
            Holuj pojazd
          </button>
          {car.state !== 'wreck_street' && !car.clamped && (
            <button
              onClick={() => onClamp(car.id)}
              className="py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-amber-300 font-medium text-[11px] flex items-center justify-center gap-1 cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              Blokada
            </button>
          )}
          {car.state !== 'wreck_street' && (
            <button
              onClick={() => onFine(car.id)}
              className="py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-medium text-[11px] cursor-pointer"
            >
              Mandat
            </button>
          )}
        </div>
      )}
    </div>
  );
}
