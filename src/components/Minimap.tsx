import { useEffect, useRef } from 'react';
import {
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

interface MinimapProps {
  stateRef: React.MutableRefObject<GameState>;
}

export function Minimap({ stateRef }: MinimapProps) {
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

          ctx.fillStyle = '#18202a';
          ctx.fillRect(0, 0, w, h);

          // Roads
          ctx.fillStyle = '#384152';
          for (const hy of H_ROADS) {
            ctx.fillRect(0, hy * sy - 3, w, 6);
          }
          for (const vx of V_ROADS) {
            ctx.fillRect(vx * sx - 3, 0, 6, h);
          }

          // Parking lot block
          ctx.fillStyle = '#10b981';
          ctx.fillRect(
            LOT_ORIGIN_X * sx,
            LOT_ORIGIN_Y * sy,
            state.gridCols * TILE_SIZE * sx,
            state.gridRows * TILE_SIZE * sy
          );

          // Fuel & repair service station
          ctx.fillStyle = '#34d399';
          ctx.fillRect(
            SERVICE_ZONE.x * sx,
            SERVICE_ZONE.y * sy,
            SERVICE_ZONE.w * sx,
            SERVICE_ZONE.h * sy
          );

          // Police Impound zone
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(
            IMPOUND_ZONE.x * sx,
            IMPOUND_ZONE.y * sy,
            IMPOUND_ZONE.w * sx,
            IMPOUND_ZONE.h * sy
          );

          // GPS Route
          if (state.gpsPath.length >= 2) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(state.gpsPath[0].x * sx, state.gpsPath[0].y * sy);
            for (let i = 1; i < state.gpsPath.length; i++) {
              ctx.lineTo(state.gpsPath[i].x * sx, state.gpsPath[i].y * sy);
            }
            ctx.stroke();
          }

          // Active violation / wreck pins
          for (const car of state.cars) {
            if (car.violation !== null || car.state === 'wreck_street') {
              ctx.fillStyle = car.violation === 'wreck' ? '#f59e0b' : '#ef4444';
              ctx.beginPath();
              ctx.arc(car.x * sx, car.y * sy, 3.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Player tow truck triangle
          const tx = state.towTruck.x * sx;
          const ty = state.towTruck.y * sy;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(state.towTruck.angle);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(7, 0);
          ctx.lineTo(-4.5, -4);
          ctx.lineTo(-4.5, 4);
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
    <div className="bg-[#0f141c]/92 border border-white/15 rounded-lg p-2 shadow-xl w-[224px]">
      <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5 px-0.5">
        <span className="font-semibold">Mapa GPS</span>
        <span className="font-mono-num text-amber-400">
          {stateRef.current.gpsDistanceKm.toFixed(1).replace('.', ',')} km
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={208}
        height={158}
        className="block w-full rounded border border-white/10"
      />
      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 px-0.5">
        <span>Zielony: Plac</span>
        <span>·</span>
        <span>Nieb.: Policja</span>
      </div>
    </div>
  );
}
