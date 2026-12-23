import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  CITY_MAP,
  H_ROADS,
  IMPOUND_ZONE,
  LOT_ORIGIN_X,
  LOT_ORIGIN_Y,
  SERVICE_ZONE,
  TILE_SIZE,
  V_ROADS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../game/constants';
import { GameState } from '../game/types';

interface CityMapModalProps {
  stateRef: React.MutableRefObject<GameState>;
  onClose: () => void;
}

export function CityMapModal({ stateRef, onClose }: CityMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      const state = stateRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const sx = w / WORLD_WIDTH;
          const sy = h / WORLD_HEIGHT;

          ctx.fillStyle = '#18202c';
          ctx.fillRect(0, 0, w, h);

          // Buildings footprint
          ctx.fillStyle = '#283241';
          for (const b of CITY_MAP.buildings) {
            ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
          }

          // Roads
          ctx.fillStyle = '#475569';
          for (const hy of H_ROADS) ctx.fillRect(0, hy * sy - 8, w, 16);
          for (const vx of V_ROADS) ctx.fillRect(vx * sx - 8, 0, 16, h);

          // Parking lot
          ctx.fillStyle = '#10b981';
          ctx.fillRect(
            LOT_ORIGIN_X * sx,
            LOT_ORIGIN_Y * sy,
            state.gridCols * TILE_SIZE * sx,
            state.gridRows * TILE_SIZE * sy
          );
          ctx.fillStyle = '#ecfdf5';
          ctx.font = '700 12px "Outfit", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            'TWÓJ PARKING',
            (LOT_ORIGIN_X + (state.gridCols * TILE_SIZE) / 2) * sx,
            (LOT_ORIGIN_Y + (state.gridRows * TILE_SIZE) / 2) * sy + 4
          );

          // Service station / repair workshop
          ctx.fillStyle = '#059669';
          ctx.fillRect(
            SERVICE_ZONE.x * sx,
            SERVICE_ZONE.y * sy,
            SERVICE_ZONE.w * sx,
            SERVICE_ZONE.h * sy
          );
          ctx.fillStyle = '#ecfdf5';
          ctx.font = '700 10px "Outfit", sans-serif';
          ctx.fillText('PALIWO / SERWIS', (SERVICE_ZONE.x + SERVICE_ZONE.w / 2) * sx, (SERVICE_ZONE.y + SERVICE_ZONE.h / 2) * sy + 4);

          // Police Impound
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(
            IMPOUND_ZONE.x * sx,
            IMPOUND_ZONE.y * sy,
            IMPOUND_ZONE.w * sx,
            IMPOUND_ZONE.h * sy
          );
          ctx.fillStyle = '#eff6ff';
          ctx.font = '700 11px "Outfit", sans-serif';
          ctx.fillText('POLICJA (~2 km)', (IMPOUND_ZONE.x + IMPOUND_ZONE.w / 2) * sx, (IMPOUND_ZONE.y + IMPOUND_ZONE.h / 2) * sy + 4);

          // GPS route
          if (state.gpsPath.length >= 2) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(state.gpsPath[0].x * sx, state.gpsPath[0].y * sy);
            for (let i = 1; i < state.gpsPath.length; i++) {
              ctx.lineTo(state.gpsPath[i].x * sx, state.gpsPath[i].y * sy);
            }
            ctx.stroke();
          }

          // Ambient traffic dots
          ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
          for (const t of state.traffic) {
            ctx.fillRect(t.x * sx - 2, t.y * sy - 2, 4, 4);
          }

          // Violations / wrecks
          for (const c of state.cars) {
            if (c.violation !== null || c.state === 'wreck_street') {
              ctx.fillStyle = c.violation === 'wreck' ? '#f59e0b' : '#ef4444';
              ctx.beginPath();
              ctx.arc(c.x * sx, c.y * sy, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }

          // Player tow truck
          ctx.save();
          ctx.translate(state.towTruck.x * sx, state.towTruck.y * sy);
          ctx.rotate(state.towTruck.angle);
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(-7, -6);
          ctx.lineTo(-7, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [stateRef]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-4xl bg-[#101620] border border-white/15 rounded-xl p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-white leading-none">Pełna mapa miasta</h2>
            <p className="text-xs text-slate-400 mt-1">
              Skrót: M · Zielony: Twój parking i serwis · Niebieski: Parking policyjny · Czerwony/żółty: interwencje
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Zamknij mapę"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={860}
          height={600}
          className="block w-full rounded-lg border border-white/10"
        />
      </div>
    </div>
  );
}
