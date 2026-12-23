import { Upload } from 'lucide-react';
import { useRef } from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onImportSave: (text: string) => void;
  onOpenWebsite?: () => void;
}

export function TitleScreen({ hasSave, onContinue, onNewGame, onImportSave, onOpenWebsite }: TitleScreenProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px]">
      <div className="w-full max-w-lg px-8 py-10 bg-[#101620]/94 border border-white/12 rounded-xl shadow-2xl">
        <div className="flex items-baseline gap-3 mb-2">
          <div className="w-9 h-9 rounded-md bg-blue-600 border border-blue-400/60 flex items-center justify-center shrink-0">
            <span className="font-display font-extrabold text-2xl text-white leading-none">P</span>
          </div>
          <h1 className="font-display font-extrabold text-5xl tracking-tight text-white leading-none">
            Parking Manager
          </h1>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed mb-7">
          Rozbuduj miejski plac od żwirowego parkingu po nowoczesne centrum premium z ładowarkami EV,
          zarządzaj cenami oraz ręcznie holuj auta naruszające przepisy na parking policyjny.
        </p>

        <div className="flex flex-col gap-3">
          {hasSave && (
            <button
              onClick={onContinue}
              className="w-full py-3 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Kontynuuj zapisaną grę
            </button>
          )}
          <button
            onClick={onNewGame}
            className={`w-full py-3 px-5 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ${
              hasSave
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            Nowa gra
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-white/5 text-slate-300 border border-white/12 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Importuj zapis (.json)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') onImportSave(reader.result);
              };
              reader.readAsText(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="mt-7 pt-5 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between gap-4">
          <span>Sterowanie: W/A/S/D · Spacja · E · H</span>
          {onOpenWebsite ? (
            <button
              onClick={onOpenWebsite}
              className="text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Strona gry
            </button>
          ) : (
            <span>Zapis automatyczny</span>
          )}
        </div>
      </div>
    </div>
  );
}
