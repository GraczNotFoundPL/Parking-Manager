import {
  CITY_MAP,
  H_ROADS,
  IMPOUND_ZONE,
  LOT_ORIGIN_X,
  LOT_ORIGIN_Y,
  NEON_PRESETS,
  ROAD_WIDTH,
  SERVICE_ZONE,
  TILE_SIZE,
  TOW_TRUCK_MODELS,
  V_ROADS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { getActiveGpsTarget, getDaylightFactor, isNightTime } from './simulation';
import { Car, CityBuilding, GameState, GridTile, Point } from './types';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  panOffsetX: number;
  panOffsetY: number;
  manualZoom: number;
}

export function createInitialCamera(): CameraState {
  return {
    x: LOT_ORIGIN_X + 6 * TILE_SIZE,
    y: LOT_ORIGIN_Y + 4 * TILE_SIZE,
    zoom: 0.92,
    panOffsetX: 0,
    panOffsetY: 0,
    manualZoom: 0.95,
  };
}

export function updateCamera(state: GameState, cam: CameraState, dt: number, viewW: number, viewH: number, timeSec: number) {
  let targetX = LOT_ORIGIN_X + (state.gridCols * TILE_SIZE) / 2;
  let targetY = LOT_ORIGIN_Y + (state.gridRows * TILE_SIZE) / 2;
  let targetZoom = cam.manualZoom;

  if (state.screen === 'TITLE') {
    targetX = LOT_ORIGIN_X + 6 * TILE_SIZE + Math.sin(timeSec * 0.22) * 140;
    targetY = LOT_ORIGIN_Y + 3.5 * TILE_SIZE + Math.cos(timeSec * 0.16) * 80;
    targetZoom = Math.min(1.05, Math.max(0.75, viewW / 1400));
  } else if (state.mode === 'TOW') {
    const t = state.towTruck;
    const lookX = t.vx * 0.34;
    const lookY = t.vy * 0.34;
    targetX = t.x + lookX;
    targetY = t.y + lookY;
    const spd = Math.hypot(t.vx, t.vy);
    targetZoom = Math.max(0.68, 0.98 - spd * 0.00075);
  } else {
    // Management / Build mode fits the parking lot comfortably
    const lotW = state.gridCols * TILE_SIZE + 160;
    const lotH = state.gridRows * TILE_SIZE + 190;
    const fitZoom = Math.min(viewW / lotW, viewH / lotH);
    targetZoom = Math.max(0.58, Math.min(1.25, fitZoom * cam.manualZoom));
    targetX += cam.panOffsetX;
    targetY += cam.panOffsetY;
  }

  const smooth = Math.min(1, dt * (state.mode === 'TOW' ? 6.5 : 5.0));
  cam.x += (targetX - cam.x) * smooth;
  cam.y += (targetY - cam.y) * smooth;
  cam.zoom += (targetZoom - cam.zoom) * smooth;
}

export function screenToWorld(sx: number, sy: number, cam: CameraState, viewW: number, viewH: number): Point {
  return {
    x: (sx - viewW / 2) / cam.zoom + cam.x,
    y: (sy - viewH / 2) / cam.zoom + cam.y,
  };
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: CameraState,
  viewW: number,
  viewH: number,
  timeSec: number
) {
  ctx.save();
  ctx.clearRect(0, 0, viewW, viewH);

  // Outer ground tone
  ctx.fillStyle = '#2c333d';
  ctx.fillRect(0, 0, viewW, viewH);

  // Apply camera transform
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const halfW = viewW / (2 * cam.zoom) + 260;
  const halfH = viewH / (2 * cam.zoom) + 260;
  const minX = cam.x - halfW;
  const maxX = cam.x + halfW;
  const minY = cam.y - halfH;
  const maxY = cam.y + halfH;

  // 1. City sidewalks / grass base (seasonal tint)
  drawCityGround(ctx, state.season);

  // 2. City roads, markings & crosswalks
  drawCityRoads(ctx);

  // 2.5 Rain puddles with light reflections
  if (state.rainIntensity > 0.1) {
    drawPuddles(ctx, state.rainIntensity, timeSec);
  }

  // 3. Police impound zone & gas/repair service station
  drawImpoundZone(ctx, timeSec, !!state.towTruck.attachedCarId, state.policeSirenTimer);
  drawServiceZone(ctx, timeSec, state.towTruck.fuel < 35);

  // 4. Parking lot base, tiles, equipment
  drawParkingLot(ctx, state, timeSec);

  // 5. GPS route ribbon on road surface (below vehicles)
  if (state.mode === 'TOW' && state.gpsPath.length >= 2) {
    drawGpsRoute(ctx, state.gpsPath, timeSec);
  }

  // 6. Skid marks & gravel dirt tracks
  drawDirtTracks(ctx, state);
  drawSkidMarks(ctx, state);

  // 6.5 Pedestrians along city sidewalks
  drawPedestrians(ctx, state, minX, maxX, minY, maxY);

  // 7. Traffic lights at intersections
  drawTrafficLights(ctx, state);

  // 8. Vehicles (ambient traffic + parking lot cars)
  const daylight = getDaylightFactor(state.timeOfDay);
  const night = isNightTime(state.timeOfDay) || daylight < 0.6;

  for (const t of state.traffic) {
    if (t.x < minX || t.x > maxX || t.y < minY || t.y > maxY) continue;
    drawSimpleCar(ctx, t.x, t.y, t.angle, t.body, t.color, '#111827', night, t.braking, false);
  }

  // Tow cable between tow truck and attached car
  if (state.towTruck.attachedCarId) {
    const attached = state.cars.find((c) => c.id === state.towTruck.attachedCarId);
    if (attached) {
      const hitchX = state.towTruck.x - Math.cos(state.towTruck.angle) * 32;
      const hitchY = state.towTruck.y - Math.sin(state.towTruck.angle) * 32;
      const frontX = attached.x + Math.cos(attached.angle) * 20;
      const frontY = attached.y + Math.sin(attached.angle) * 20;
      ctx.save();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hitchX, hitchY);
      ctx.lineTo(frontX, frontY);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hitchX, hitchY);
      ctx.lineTo(frontX, frontY);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const car of state.cars) {
    if (car.x < minX || car.x > maxX || car.y < minY || car.y > maxY) continue;
    drawDetailedCar(ctx, car, night, timeSec, state.selectedCarId === car.id);
  }

  // 9. Tow truck
  drawTowTruck(ctx, state, night, timeSec);

  // 10. Diegetic GPS chevron ring around tow truck when towing
  if (state.mode === 'TOW') {
    const target = getActiveGpsTarget(state);
    if (target) {
      const a = Math.atan2(target.y - state.towTruck.y, target.x - state.towTruck.x);
      ctx.save();
      ctx.translate(state.towTruck.x + Math.cos(a) * 62, state.towTruck.y + Math.sin(a) * 62);
      ctx.rotate(a);
      ctx.fillStyle = state.towTruck.attachedCarId ? '#3b82f6' : '#f59e0b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 11. Overhead solar canopies & street trees (seasonal foliage)
  drawSolarCanopies(ctx, state);
  drawTrees(ctx, minX, maxX, minY, maxY, state.season);

  // 12. 2.5D Extruded Buildings (with camera-relative perspective!)
  for (const b of CITY_MAP.buildings) {
    if (b.x + b.w < minX - 100 || b.x > maxX + 100 || b.y + b.h < minY - 100 || b.y > maxY + 100) continue;
    drawBuilding25D(ctx, b, cam.x, cam.y, night);
  }

  // 13. Particles & floating cash/alert texts
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const f of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  // 14. Night lighting pools (world space)
  if (daylight < 0.85) {
    drawNightLightPools(ctx, state, daylight);
  }

  ctx.restore();

  // 15. Screen-space atmosphere (dusk/night tint & rain)
  if (daylight < 0.95) {
    const darkness = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(10, 18, 36, ${darkness.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (state.rainIntensity > 0.02 || state.season === 'winter' || state.season === 'autumn') {
    drawSeasonPrecipitation(ctx, viewW, viewH, state.season, state.rainIntensity, timeSec);
  }
}

function drawCityGround(ctx: CanvasRenderingContext2D, season: GameState['season']) {
  const isWinter = season === 'winter';
  const isAutumn = season === 'autumn';
  // Base sunlit urban concrete / sidewalk tone
  ctx.fillStyle = isWinter ? '#b8c4d0' : isAutumn ? '#413e38' : '#38414d';
  ctx.fillRect(-400, -400, WORLD_WIDTH + 800, WORLD_HEIGHT + 800);

  // Inner city blocks (sidewalks)
  for (let bx = 0; bx < V_ROADS.length - 1; bx++) {
    for (let by = 0; by < H_ROADS.length - 1; by++) {
      const left = V_ROADS[bx] + ROAD_WIDTH / 2;
      const right = V_ROADS[bx + 1] - ROAD_WIDTH / 2;
      const top = H_ROADS[by] + ROAD_WIDTH / 2;
      const bottom = H_ROADS[by + 1] - ROAD_WIDTH / 2;
      if (isWinter) {
        ctx.fillStyle = bx === 0 && by === 0 ? '#cbd5e1' : '#b4bfcc';
      } else if (isAutumn) {
        ctx.fillStyle = bx === 0 && by === 0 ? '#5c5240' : '#4f4a45';
      } else {
        ctx.fillStyle = bx === 0 && by === 0 ? '#4d5d4e' : '#4a525e';
      }
      ctx.fillRect(left, top, right - left, bottom - top);

      // Crisp light sidewalk curb border
      ctx.strokeStyle = isWinter ? '#e2e8f0' : '#7e8896';
      ctx.lineWidth = 4;
      ctx.strokeRect(left + 2, top + 2, right - left - 4, bottom - top - 4);
    }
  }
}

function drawCityRoads(ctx: CanvasRenderingContext2D) {
  // Asphalt base
  ctx.fillStyle = '#242930';
  for (const hy of H_ROADS) {
    ctx.fillRect(-200, hy - ROAD_WIDTH / 2, WORLD_WIDTH + 400, ROAD_WIDTH);
  }
  for (const vx of V_ROADS) {
    ctx.fillRect(vx - ROAD_WIDTH / 2, -200, ROAD_WIDTH, WORLD_HEIGHT + 400);
  }

  // Center dashed lane dividers
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 22]);
  for (const hy of H_ROADS) {
    ctx.beginPath();
    ctx.moveTo(-100, hy);
    ctx.lineTo(WORLD_WIDTH + 100, hy);
    ctx.stroke();
  }
  for (const vx of V_ROADS) {
    ctx.beginPath();
    ctx.moveTo(vx, -100);
    ctx.lineTo(vx, WORLD_HEIGHT + 100);
    ctx.stroke();
  }
  ctx.restore();

  // Intersections: crisp zebra crosswalks
  ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
  for (const vx of V_ROADS) {
    for (const hy of H_ROADS) {
      // Clear dashes in intersection box
      ctx.fillStyle = '#242930';
      ctx.fillRect(vx - ROAD_WIDTH / 2, hy - ROAD_WIDTH / 2, ROAD_WIDTH, ROAD_WIDTH);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
      for (let s = -48; s <= 40; s += 18) {
        ctx.fillRect(vx + s, hy - ROAD_WIDTH / 2 - 22, 10, 18);
        ctx.fillRect(vx + s, hy + ROAD_WIDTH / 2 + 4, 10, 18);
        ctx.fillRect(vx - ROAD_WIDTH / 2 - 22, hy + s, 18, 10);
        ctx.fillRect(vx + ROAD_WIDTH / 2 + 4, hy + s, 18, 10);
      }
    }
  }
}

function drawPuddles(ctx: CanvasRenderingContext2D, intensity: number, timeSec: number) {
  ctx.save();
  ctx.globalAlpha = 0.34 * intensity;
  for (let i = 0; i < H_ROADS.length; i++) {
    const hy = H_ROADS[i];
    for (let k = 0; k < 5; k++) {
      const px = 420 + k * 900 + (i % 2) * 260;
      const py = hy + (k % 2 === 0 ? 22 : -26);
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(px, py, 44, 18, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Subtle shimmer reflection
      ctx.fillStyle = 'rgba(254, 240, 138, 0.5)';
      ctx.beginPath();
      ctx.ellipse(px - 8 + Math.sin(timeSec * 3 + k) * 4, py - 2, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDirtTracks(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.dirtTracks.length === 0) return;
  ctx.save();
  for (const dt of state.dirtTracks) {
    ctx.save();
    ctx.translate(dt.x, dt.y);
    ctx.rotate(dt.angle);
    ctx.globalAlpha = dt.alpha * 0.5;
    ctx.fillStyle = '#3b2f20';
    ctx.fillRect(-5, -10, 10, 3);
    ctx.fillRect(-5, 7, 10, 3);
    ctx.restore();
  }
  ctx.restore();
}

function drawPedestrians(ctx: CanvasRenderingContext2D, state: GameState, minX: number, maxX: number, minY: number, maxY: number) {
  for (const p of state.pedestrians) {
    if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
    const bob = Math.sin(p.walkPhase) * 1.4;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shoulders/coat
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.4, 5.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hairColor;
    ctx.beginPath();
    ctx.arc(-0.8, 0, 3.4, Math.PI * 0.4, Math.PI * 1.6);
    ctx.fill();
    ctx.restore();
  }
}

function drawServiceZone(ctx: CanvasRenderingContext2D, timeSec: number, lowFuel: boolean) {
  const z = SERVICE_ZONE;
  ctx.save();
  ctx.fillStyle = '#202830';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.strokeStyle = lowFuel ? (timeSec % 0.7 < 0.35 ? '#ef4444' : '#fbbf24') : '#10b981';
  ctx.lineWidth = lowFuel ? 6 : 4;
  ctx.strokeRect(z.x + 2, z.y + 2, z.w - 4, z.h - 4);

  // Fuel pump canopy
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(z.x + 48, z.y + 38, 180, 90);
  ctx.fillStyle = '#065f46';
  ctx.fillRect(z.x + 40, z.y + 30, 180, 88);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.strokeRect(z.x + 40, z.y + 30, 180, 88);
  ctx.fillStyle = '#ecfdf5';
  ctx.font = '800 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PALIWO / WARSZTAT', z.x + 130, z.y + 82);

  // Fuel dispensers
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(z.x + 255, z.y + 42, 22, 34);
  ctx.fillRect(z.x + 255, z.y + 92, 22, 34);

  ctx.fillStyle = lowFuel ? '#fde047' : '#a7f3d0';
  ctx.font = '600 15px "Outfit", sans-serif';
  ctx.fillText('Wjedź i wciśnij E (tankowanie i naprawa)', z.x + z.w / 2, z.y + z.h - 24);
  ctx.restore();
}

function drawImpoundZone(ctx: CanvasRenderingContext2D, timeSec: number, active: boolean, sirenTimer: number) {
  const z = IMPOUND_ZONE;
  ctx.save();
  // Asphalt pad
  ctx.fillStyle = '#202630';
  ctx.fillRect(z.x, z.y, z.w, z.h);

  // Diagonal yellow/blue hazard perimeter
  ctx.strokeStyle = active
    ? timeSec % 0.8 < 0.4
      ? '#60a5fa'
      : '#f59e0b'
    : '#3b82f6';
  ctx.lineWidth = active ? 8 : 5;
  ctx.setLineDash([22, 12]);
  ctx.strokeRect(z.x + 4, z.y + 4, z.w - 8, z.h - 8);
  ctx.setLineDash([]);

  // Painted bays inside
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(z.x + (z.w / 4) * i, z.y + 40);
    ctx.lineTo(z.x + (z.w / 4) * i, z.y + 180);
    ctx.stroke();
  }

  // Parked Police Cruiser with flashing red/blue lights
  const px = z.x + 90;
  const py = z.y + 110;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, -26, -13, 52, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-10, -11, 20, 22);
  const redOn = Math.sin(timeSec * (sirenTimer > 0 ? 16 : 6)) > 0;
  ctx.fillStyle = redOn ? '#ef4444' : '#3b82f6';
  ctx.fillRect(-2, -9, 5, 8);
  ctx.fillStyle = redOn ? '#3b82f6' : '#ef4444';
  ctx.fillRect(-2, 1, 5, 8);
  ctx.restore();

  // Flashing siren ambient pool
  const glowA = sirenTimer > 0 ? 0.36 : 0.14;
  ctx.fillStyle = redOn ? `rgba(239, 68, 68, ${glowA})` : `rgba(59, 130, 246, ${glowA})`;
  ctx.beginPath();
  ctx.arc(px, py, sirenTimer > 0 ? 110 : 62, 0, Math.PI * 2);
  ctx.fill();

  // Painted ground label
  ctx.fillStyle = active ? '#60a5fa' : 'rgba(147, 197, 253, 0.72)';
  ctx.font = '800 32px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PARKING POLICYJNY', z.x + z.w / 2, z.y + z.h - 68);
  ctx.font = '600 18px "Outfit", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(active ? 'ZATRZYMAJ SIĘ I WCIŚNIJ E' : 'STREFA ODHOLOWANIA (~2,0 km)', z.x + z.w / 2, z.y + z.h - 38);
  ctx.restore();
}

function drawParkingLot(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number) {
  const lotW = state.gridCols * TILE_SIZE;
  const lotH = state.gridRows * TILE_SIZE;

  // Driveway apron linking entry/exit to H_ROADS[0]
  ctx.fillStyle = state.surface === 'dirt' ? '#705e47' : '#2a3038';
  for (let x = 0; x < state.gridCols; x++) {
    const k = state.grid[0][x].kind;
    if (k === 'entry' || k === 'exit') {
      ctx.fillRect(LOT_ORIGIN_X + x * TILE_SIZE, H_ROADS[0] + ROAD_WIDTH / 2 - 4, TILE_SIZE, LOT_ORIGIN_Y - (H_ROADS[0] + ROAD_WIDTH / 2) + 8);
    }
  }

  // Base perimeter curb & fence
  ctx.fillStyle = state.surface === 'dirt' ? '#6d5c45' : state.surface === 'asphalt' ? '#2c333c' : '#535862';
  ctx.fillRect(LOT_ORIGIN_X - 8, LOT_ORIGIN_Y - 8, lotW + 16, lotH + 16);
  ctx.strokeStyle = state.surface === 'dirt' ? '#4f402e' : '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(LOT_ORIGIN_X - 8, LOT_ORIGIN_Y - 8, lotW + 16, lotH + 16);

  // Subtle surface grain on lot
  if (state.surface === 'cobblestone') {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < lotW; x += 22) {
      ctx.beginPath();
      ctx.moveTo(LOT_ORIGIN_X + x, LOT_ORIGIN_Y);
      ctx.lineTo(LOT_ORIGIN_X + x, LOT_ORIGIN_Y + lotH);
      ctx.stroke();
    }
    for (let y = 0; y < lotH; y += 16) {
      ctx.beginPath();
      ctx.moveTo(LOT_ORIGIN_X, LOT_ORIGIN_Y + y);
      ctx.lineTo(LOT_ORIGIN_X + lotW, LOT_ORIGIN_Y + y);
      ctx.stroke();
    }
  }

  // Render each tile
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      const tile = state.grid[y][x];
      const wx = LOT_ORIGIN_X + x * TILE_SIZE;
      const wy = LOT_ORIGIN_Y + y * TILE_SIZE;
      drawLotTile(ctx, state, tile, wx, wy, timeSec);
    }
  }

  // Build mode grid overlay & hover preview
  if (state.mode === 'BUILD') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= state.gridCols; x++) {
      ctx.beginPath();
      ctx.moveTo(LOT_ORIGIN_X + x * TILE_SIZE, LOT_ORIGIN_Y);
      ctx.lineTo(LOT_ORIGIN_X + x * TILE_SIZE, LOT_ORIGIN_Y + lotH);
      ctx.stroke();
    }
    for (let y = 0; y <= state.gridRows; y++) {
      ctx.beginPath();
      ctx.moveTo(LOT_ORIGIN_X, LOT_ORIGIN_Y + y * TILE_SIZE);
      ctx.lineTo(LOT_ORIGIN_X + lotW, LOT_ORIGIN_Y + y * TILE_SIZE);
      ctx.stroke();
    }

    if (state.hoverTile) {
      const hx = LOT_ORIGIN_X + state.hoverTile.x * TILE_SIZE;
      const hy = LOT_ORIGIN_Y + state.hoverTile.y * TILE_SIZE;
      ctx.fillStyle = state.activeTool === 'erase' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(245, 158, 11, 0.28)';
      ctx.strokeStyle = state.activeTool === 'erase' ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.fillRect(hx + 1, hy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.strokeRect(hx + 1, hy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    }
    if (state.movingTile) {
      const mx = LOT_ORIGIN_X + state.movingTile.x * TILE_SIZE;
      const my = LOT_ORIGIN_Y + state.movingTile.y * TILE_SIZE;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(mx + 2, my + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
    ctx.restore();
  }

  // Settled autumn leaves or winter snow blanket on lot
  if (state.leafLevel > 0.05) {
    ctx.save();
    ctx.globalAlpha = state.leafLevel * 0.8;
    for (let i = 0; i < 42; i++) {
      const lx = LOT_ORIGIN_X + ((i * 197) % (lotW - 24)) + 12;
      const ly = LOT_ORIGIN_Y + ((i * 131) % (lotH - 24)) + 12;
      ctx.fillStyle = i % 3 === 0 ? '#d97706' : i % 3 === 1 ? '#b45309' : '#dc2626';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 6, 3.5, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (state.snowLevel > 0.05) {
    ctx.save();
    ctx.fillStyle = `rgba(241, 245, 249, ${(state.snowLevel * 0.42).toFixed(3)})`;
    ctx.fillRect(LOT_ORIGIN_X, LOT_ORIGIN_Y, lotW, lotH);
    ctx.restore();
  }

  // Custom 2.5D glowing entrance branding marquee sign
  const neon = NEON_PRESETS[state.branding.neonStyle];
  const hasNeon = state.branding.neonStyle !== 'off';
  const signW = Math.max(185, state.branding.lotName.length * 11 + 64);
  ctx.save();
  if (hasNeon) {
    ctx.shadowColor = neon.color;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(LOT_ORIGIN_X + 10, LOT_ORIGIN_Y - 40, signW, 30);
  ctx.strokeStyle = neon.color;
  ctx.lineWidth = hasNeon ? 2.5 : 1.5;
  ctx.strokeRect(LOT_ORIGIN_X + 10, LOT_ORIGIN_Y - 40, signW, 30);
  ctx.shadowBlur = 0;

  // Logo emblem box
  ctx.fillStyle = hasNeon ? neon.color : '#2563eb';
  ctx.fillRect(LOT_ORIGIN_X + 14, LOT_ORIGIN_Y - 36, 28, 22);
  ctx.fillStyle = state.branding.neonStyle === 'amber' ? '#0f172a' : '#ffffff';
  ctx.font = '800 15px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.branding.logoSymbol, LOT_ORIGIN_X + 28, LOT_ORIGIN_Y - 19);

  // Lot custom name
  ctx.fillStyle = hasNeon ? '#f8fafc' : '#e2e8f0';
  ctx.font = '700 16px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.branding.lotName.slice(0, 22).toUpperCase(), LOT_ORIGIN_X + 50, LOT_ORIGIN_Y - 19);
  ctx.restore();
}

function drawLotTile(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  tile: GridTile,
  wx: number,
  wy: number,
  timeSec: number
) {
  const s = TILE_SIZE;
  const cx = wx + s / 2;
  const cy = wy + s / 2;

  // Base fill
  if (tile.kind === 'empty') {
    ctx.fillStyle = state.surface === 'dirt' ? '#7b684e' : state.surface === 'asphalt' ? '#363f49' : '#636872';
    ctx.fillRect(wx, wy, s, s);
    if (state.surface === 'dirt') {
      // Gravel specks
      ctx.fillStyle = 'rgba(54, 42, 28, 0.25)';
      ctx.fillRect(wx + 12, wy + 18, 4, 3);
      ctx.fillRect(wx + 44, wy + 34, 5, 3);
      ctx.fillRect(wx + 28, wy + 52, 4, 4);
    }
  } else if (tile.kind === 'road' || tile.kind === 'entry' || tile.kind === 'exit') {
    ctx.fillStyle = state.surface === 'dirt' ? '#63523b' : '#262d36';
    ctx.fillRect(wx, wy, s, s);

    if (tile.kind === 'entry') {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 16);
      ctx.lineTo(cx - 12, cy - 4);
      ctx.lineTo(cx + 12, cy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.fillStyle = '#ecfdf5';
      ctx.textAlign = 'center';
      ctx.fillText('WJAZD', cx, wy + 14);
    } else if (tile.kind === 'exit') {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx - 12, cy + 4);
      ctx.lineTo(cx + 12, cy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 10px "Outfit", sans-serif';
      ctx.fillStyle = '#fffbeb';
      ctx.textAlign = 'center';
      ctx.fillText('WYJAZD', cx, wy + s - 8);
    } else if (state.surface !== 'dirt') {
      ctx.fillStyle = 'rgba(226,232,240,0.16)';
      ctx.fillRect(cx - 2, cy - 8, 4, 16);
    }
  } else if (
    tile.kind === 'spot_regular' ||
    tile.kind === 'spot_disabled' ||
    tile.kind === 'spot_family' ||
    tile.kind === 'spot_ev' ||
    tile.kind === 'spot_vip'
  ) {
    // Spot background
    let fill = state.surface === 'dirt' ? '#705d45' : '#303742';
    let line = state.branding.lineColor || '#e2e8f0';
    let iconLabel = '';

    if (tile.kind === 'spot_disabled') {
      fill = state.surface === 'dirt' ? '#2c4c70' : '#1d4ed8';
      line = '#bfdbfe';
      iconLabel = '♿';
    } else if (tile.kind === 'spot_family') {
      fill = state.surface === 'dirt' ? '#6b3b55' : '#9d174d';
      line = '#fbcfe8';
      iconLabel = 'RODZ.';
    } else if (tile.kind === 'spot_ev') {
      fill = state.surface === 'dirt' ? '#245244' : '#065f46';
      line = '#6ee7b7';
      iconLabel = '⚡EV';
    } else if (tile.kind === 'spot_vip') {
      fill = '#2d2415';
      line = '#fbbf24';
      iconLabel = 'VIP';
    }

    ctx.fillStyle = fill;
    ctx.fillRect(wx + 2, wy + 2, s - 4, s - 4);

    // Parking bay lines
    ctx.strokeStyle = state.surface === 'dirt' ? 'rgba(241, 245, 249, 0.55)' : line;
    ctx.lineWidth = state.surface === 'dirt' ? 2 : 3;
    ctx.strokeRect(wx + 4, wy + 4, s - 8, s - 8);

    // Wheel bumper
    ctx.fillStyle = tile.kind === 'spot_vip' ? '#fbbf24' : '#cbd5e1';
    ctx.fillRect(wx + 16, wy + 7, s - 32, 4);

    if (iconLabel) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = iconLabel === '♿' ? '700 22px sans-serif' : '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(iconLabel, cx, cy + 8);
    }

    // EV Charger pedestal
    if (tile.kind === 'spot_ev') {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(wx + s - 14, wy + 6, 9, 14);
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(wx + s - 12, wy + 8, 5, 5);
    }
  } else if (tile.kind === 'booth') {
    // Manual Level 1 cashier booth + visible cashier worker
    ctx.fillStyle = '#4f402e';
    ctx.fillRect(wx, wy, s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(wx + 14, wy + 18, 44, 38);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(wx + 10, wy + 14, 44, 36);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(wx + 14, wy + 18, 36, 12);
    // Visible cashier silhouette peeking out
    const wave = state.cashierWaveTimer > 0 ? Math.sin(timeSec * 16) * 2.5 : 0;
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(wx + 32, wy + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(wx + 32 + wave * 0.4, wy + 24, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.rushHourBypassOpen ? 'SZCZYT' : 'KASA', wx + 32, wy + 45);
  } else if (tile.kind === 'bike_rack') {
    ctx.fillStyle = state.surface === 'dirt' ? '#63523b' : '#2f3742';
    ctx.fillRect(wx + 2, wy + 2, s - 4, s - 4);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    for (let k = 14; k <= 54; k += 13) {
      ctx.beginPath();
      ctx.moveTo(wx + k, wy + 16);
      ctx.lineTo(wx + k, wy + 52);
      ctx.stroke();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(wx + 15, wy + 20, 6, 22);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(wx + 41, wy + 24, 6, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 9px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROWERY', cx, wy + s - 6);
  } else if (tile.kind === 'parcel_locker') {
    ctx.fillStyle = '#2d343e';
    ctx.fillRect(wx + 2, wy + 2, s - 4, s - 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(wx + 10, wy + 12, s - 20, s - 26);
    ctx.fillStyle = '#1e293b';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(wx + 14 + c * 14, wy + 16 + r * 14, 11, 10);
      }
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 9px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PACZKOMAT', cx, wy + s - 5);
  } else if (tile.kind === 'coffee_kiosk') {
    ctx.fillStyle = '#2d343e';
    ctx.fillRect(wx + 2, wy + 2, s - 4, s - 4);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(wx + 10, wy + 14, s - 20, s - 26);
    // Striped cafe awning
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#fef3c7';
      ctx.fillRect(wx + 10 + i * 12, wy + 12, 12, 10);
    }
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAWA', cx, wy + 42);
  } else if (tile.kind === 'pay_machine') {
    ctx.fillStyle = '#2a313b';
    ctx.fillRect(wx, wy, s, s);
    ctx.fillStyle = tile.broken ? '#ef4444' : '#38bdf8';
    ctx.fillRect(cx - 12, cy - 16, 24, 32);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 8, cy - 12, 16, 11);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 9px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BILET', cx, cy + 12);
  } else if (tile.kind === 'barrier') {
    ctx.fillStyle = '#262d36';
    ctx.fillRect(wx, wy, s, s);
    // Base housing
    ctx.fillStyle = tile.broken ? '#b91c1c' : '#f59e0b';
    ctx.fillRect(wx + 6, cy - 10, 14, 20);
    // Animated red-white arm
    const open = state.cars.some((c) => Math.hypot(c.x - cx, c.y - cy) < 58);
    ctx.save();
    ctx.translate(wx + 16, cy);
    ctx.rotate(open ? -Math.PI / 2.2 : 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -3, s - 22, 6);
    ctx.fillStyle = '#ef4444';
    for (let k = 6; k < s - 28; k += 14) {
      ctx.fillRect(k, -3, 7, 6);
    }
    ctx.restore();
  } else if (tile.kind === 'car_wash') {
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(wx + 2, wy + 2, s - 4, s - 4);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(wx + 6, wy + 8, s - 12, 12);
    ctx.fillRect(wx + 6, wy + s - 20, s - 12, 12);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MYJNIA', cx, cy + 4);
  } else if (tile.kind === 'lamp') {
    ctx.fillStyle = '#303742';
    ctx.fillRect(wx, wy, s, s);
    drawLampFixture(ctx, cx, cy);
  } else if (tile.kind === 'cctv') {
    ctx.fillStyle = '#303742';
    ctx.fillRect(wx, wy, s, s);
    drawCctvFixture(ctx, cx, cy, timeSec);
  } else if (tile.kind === 'solar_canopy') {
    ctx.fillStyle = '#2b323d';
    ctx.fillRect(wx, wy, s, s);
    drawSolarPanel(ctx, wx + 4, wy + 4, s - 8, s - 8);
  }

  // Attached overlays
  if (tile.hasLamp) {
    drawLampFixture(ctx, wx + 12, wy + 12);
  }
  if (tile.hasCctv) {
    drawCctvFixture(ctx, wx + s - 12, wy + 12, timeSec);
  }

  // Broken alert icon
  if (tile.broken && Math.sin(timeSec * 8) > -0.2) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy - 18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy - 13);
  }
}

function drawLampFixture(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCctvFixture(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = timeSec % 1.4 < 0.7 ? '#ef4444' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(x, y, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawSolarPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(x + 6, y + 8, w, h);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / 3) * i, y);
    ctx.lineTo(x + (w / 3) * i, y + h);
    ctx.stroke();
  }
}

function drawSolarCanopies(ctx: CanvasRenderingContext2D, state: GameState) {
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      if (state.grid[y][x].hasCanopy) {
        const wx = LOT_ORIGIN_X + x * TILE_SIZE;
        const wy = LOT_ORIGIN_Y + y * TILE_SIZE;
        ctx.save();
        ctx.globalAlpha = 0.76;
        drawSolarPanel(ctx, wx + 2, wy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.restore();
      }
    }
  }
}

function drawGpsRoute(ctx: CanvasRenderingContext2D, path: Point[], timeSec: number) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark outline for contrast
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.stroke();

  // Animated amber dashed center line
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 18]);
  ctx.lineDashOffset = -timeSec * 65;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawSkidMarks(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.towTruck.wheelsSkid.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 5;
  for (let i = 1; i < state.towTruck.wheelsSkid.length; i++) {
    const a = state.towTruck.wheelsSkid[i - 1];
    const b = state.towTruck.wheelsSkid[i];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 30) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTrafficLights(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const light of state.trafficLights) {
    const vx = V_ROADS[light.ix];
    const hy = H_ROADS[light.iy];
    const ewColor = light.phase === 'ew_green' ? '#10b981' : light.phase === 'ew_yellow' ? '#f59e0b' : '#ef4444';
    const nsColor = light.phase === 'ns_green' ? '#10b981' : light.phase === 'ns_yellow' ? '#f59e0b' : '#ef4444';

    // Tiny corner signal dots
    const r = ROAD_WIDTH / 2 + 8;
    ctx.fillStyle = ewColor;
    ctx.beginPath();
    ctx.arc(vx - r, hy + r, 5, 0, Math.PI * 2);
    ctx.arc(vx + r, hy - r, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = nsColor;
    ctx.beginPath();
    ctx.arc(vx - r, hy - r, 5, 0, Math.PI * 2);
    ctx.arc(vx + r, hy + r, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSimpleCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  body: string,
  color: string,
  accent: string,
  night: boolean,
  braking: boolean,
  highlight: boolean
) {
  const len = body === 'van' ? 56 : body === 'suv' ? 52 : 46;
  const wid = body === 'van' || body === 'suv' ? 28 : 25;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Headlight beams at night
  if (night) {
    const grad = ctx.createLinearGradient(len / 2, 0, len / 2 + 95, 0);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(len / 2, -wid / 2 + 4);
    ctx.lineTo(len / 2 + 95, -wid - 16);
    ctx.lineTo(len / 2 + 95, wid + 16);
    ctx.lineTo(len / 2, wid / 2 - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(-len / 2 + 4, -wid / 2 + 5, len, wid);

  if (highlight) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(-len / 2 - 4, -wid / 2 - 4, len + 8, wid + 8);
  }

  // Main chassis
  ctx.fillStyle = color;
  roundRect(ctx, -len / 2, -wid / 2, len, wid, 6);
  ctx.fill();

  // Windshield & rear glass
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, -len * 0.25, -wid / 2 + 3, len * 0.56, wid - 6, 3);
  ctx.fill();

  // Roof
  ctx.fillStyle = accent === '#111827' ? color : accent;
  roundRect(ctx, -len * 0.16, -wid / 2 + 4.5, len * 0.32, wid - 9, 2);
  ctx.fill();

  // Headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(len / 2 - 3, -wid / 2 + 3, 3, 6);
  ctx.fillRect(len / 2 - 3, wid / 2 - 9, 3, 6);

  // Brake / tail lights
  ctx.fillStyle = braking ? '#ff2a2a' : '#991b1b';
  ctx.fillRect(-len / 2, -wid / 2 + 3, 3, 6);
  ctx.fillRect(-len / 2, wid / 2 - 9, 3, 6);

  ctx.restore();
}

function drawDetailedCar(
  ctx: CanvasRenderingContext2D,
  car: Car,
  night: boolean,
  timeSec: number,
  selected: boolean
) {
  drawSimpleCar(
    ctx,
    car.x,
    car.y,
    car.angle,
    car.body,
    car.color,
    car.accentColor,
    night && car.state !== 'wreck_street',
    car.braking || car.state === 'waiting_exit',
    selected
  );

  // Blinking amber turn signals / hazard lights on detailed cars
  if (car.turnSignal !== 'none' && Math.sin(timeSec * 9) > 0) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = '#fb923c';
    const showL = car.turnSignal === 'left' || car.turnSignal === 'hazard';
    const showR = car.turnSignal === 'right' || car.turnSignal === 'hazard';
    if (showL) {
      ctx.fillRect(20, -14, 5, 4);
      ctx.fillRect(-23, -14, 5, 4);
    }
    if (showR) {
      ctx.fillRect(20, 10, 5, 4);
      ctx.fillRect(-23, 10, 5, 4);
    }
    ctx.restore();
  }

  // Bright yellow wheel clamp visual
  if (car.clamped) {
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(car.x + 12, car.y + 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B', car.x + 12, car.y + 15);
    ctx.restore();
  }

  // Alert ring above violating or wreck vehicles
  if (car.violation !== null || car.state === 'wreck_street') {
    const pulse = 0.7 + 0.3 * Math.sin(timeSec * 8);
    ctx.save();
    ctx.strokeStyle = car.violation === 'wreck' ? '#f59e0b' : '#ef4444';
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(car.x, car.y, 32 + Math.sin(timeSec * 6) * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.fillStyle = car.violation === 'wreck' ? '#d97706' : '#dc2626';
    ctx.beginPath();
    ctx.arc(car.x, car.y - 34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(car.violation === 'wreck' ? 'W' : '!', car.x, car.y - 29);
    ctx.restore();
  }
}

function drawTowTruck(ctx: CanvasRenderingContext2D, state: GameState, night: boolean, timeSec: number) {
  const t = state.towTruck;
  const len = 66;
  const wid = 32;

  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(t.angle);

  // Headlights
  if (night || state.mode === 'TOW') {
    const grad = ctx.createLinearGradient(len / 2, 0, len / 2 + 140, 0);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(len / 2, -wid / 2 + 4);
    ctx.lineTo(len / 2 + 140, -wid - 24);
    ctx.lineTo(len / 2 + 140, wid + 24);
    ctx.lineTo(len / 2, wid / 2 - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-len / 2 + 5, -wid / 2 + 6, len, wid);

  // Flatbed chassis
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, -len / 2, -wid / 2, len, wid, 5);
  ctx.fill();

  // Recovery deck
  ctx.fillStyle = '#334155';
  ctx.fillRect(-len / 2 + 4, -wid / 2 + 4, len * 0.56, wid - 8);
  // Hazard yellow stripes on deck edge
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-len / 2 + 2, -wid / 2 + 3, 6, wid - 6);

  // Hydraulic boom
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-len / 2 - 2, -6, 30, 12);

  // Cab colored by selected tow truck model
  ctx.fillStyle = TOW_TRUCK_MODELS[t.model].bodyColor;
  roundRect(ctx, 2, -wid / 2 + 1, len / 2 - 2, wid - 2, 5);
  ctx.fill();

  // Tow truck turn signal blinkers
  if (t.turnSignal !== 'none' && Math.sin(timeSec * 9) > 0) {
    ctx.fillStyle = '#fb923c';
    if (t.turnSignal === 'left') {
      ctx.fillRect(len / 2 - 6, -wid / 2 - 2, 5, 4);
      ctx.fillRect(-len / 2 + 2, -wid / 2 - 2, 5, 4);
    } else if (t.turnSignal === 'right') {
      ctx.fillRect(len / 2 - 6, wid / 2 - 2, 5, 4);
      ctx.fillRect(-len / 2 + 2, wid / 2 - 2, 5, 4);
    }
  }

  // Windshield
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, 16, -wid / 2 + 4, 12, wid - 8, 2);
  ctx.fill();

  // Flashing roof beacon
  const flash = Math.sin(t.beaconPhase) > 0;
  ctx.fillStyle = flash ? '#f59e0b' : '#3b82f6';
  ctx.beginPath();
  ctx.arc(10, -7, 4, 0, Math.PI * 2);
  ctx.arc(10, 7, 4, 0, Math.PI * 2);
  ctx.fill();

  if (state.mode === 'TOW') {
    ctx.globalAlpha = 0.28 + 0.12 * Math.sin(timeSec * 12);
    ctx.fillStyle = flash ? '#fbbf24' : '#60a5fa';
    ctx.beginPath();
    ctx.arc(10, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Horn ring visual
  if (t.hornTimer > 0) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len / 2, 0, 20 + (0.35 - t.hornTimer) * 90, -0.7, 0.7);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBuilding25D(
  ctx: CanvasRenderingContext2D,
  b: CityBuilding,
  camX: number,
  camY: number,
  night: boolean
) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;

  // Perspective extrusion offset relative to camera center (authentic GTA Chinatown Wars look!)
  const factor = b.height * 0.0011;
  const ox = Math.max(-54, Math.min(54, (cx - camX) * factor));
  const oy = Math.max(-54, Math.min(54, (cy - camY) * factor));

  const rx = b.x + ox;
  const ry = b.y + oy;

  // Cast shadow on south-east side
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.fillRect(b.x + 18, b.y + 20, b.w, b.h);

  // Side walls connecting footprint to roof
  ctx.fillStyle = b.wallColor;
  // Top face
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x + b.w, b.y);
  ctx.lineTo(rx + b.w, ry);
  ctx.lineTo(rx, ry);
  ctx.closePath();
  ctx.fill();

  // Bottom face (slightly darker)
  ctx.fillStyle = shadeColor(b.wallColor, -18);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.h);
  ctx.lineTo(b.x + b.w, b.y + b.h);
  ctx.lineTo(rx + b.w, ry + b.h);
  ctx.lineTo(rx, ry + b.h);
  ctx.closePath();
  ctx.fill();

  // Left face
  ctx.fillStyle = shadeColor(b.wallColor, -8);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x, b.y + b.h);
  ctx.lineTo(rx, ry + b.h);
  ctx.lineTo(rx, ry);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = shadeColor(b.wallColor, -26);
  ctx.beginPath();
  ctx.moveTo(b.x + b.w, b.y);
  ctx.lineTo(b.x + b.w, b.y + b.h);
  ctx.lineTo(rx + b.w, ry + b.h);
  ctx.lineTo(rx + b.w, ry);
  ctx.closePath();
  ctx.fill();

  // Roof deck
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(rx, ry, b.w, b.h);

  // Parapet border
  ctx.strokeStyle = shadeColor(b.roofColor, 20);
  ctx.lineWidth = 4;
  ctx.strokeRect(rx + 2, ry + 2, b.w - 4, b.h - 4);

  // Roof AC / utility units
  for (const ac of b.acUnits) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(rx + ac.rx + 4, ry + ac.ry + 4, ac.rw, ac.rh);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(rx + ac.rx, ry + ac.ry, ac.rw, ac.rh);
    ctx.fillStyle = '#475569';
    ctx.fillRect(rx + ac.rx + 3, ry + ac.ry + 3, ac.rw - 6, ac.rh - 6);
  }

  // Optional roof label / neon sign
  if (b.label) {
    ctx.fillStyle = night && b.hasNeon ? b.neonColor ?? b.accentColor : 'rgba(241, 245, 249, 0.8)';
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, rx + b.w / 2, ry + b.h / 2 + 8);
  }
}

function drawTrees(
  ctx: CanvasRenderingContext2D,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  season: GameState['season']
) {
  for (let i = 0; i < CITY_MAP.trees.length; i++) {
    const t = CITY_MAP.trees[i];
    if (t.x < minX || t.x > maxX || t.y < minY || t.y > maxY) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(t.x + 6, t.y + 8, t.r, 0, Math.PI * 2);
    ctx.fill();
    if (season === 'autumn') {
      ctx.fillStyle = i % 3 === 0 ? '#c2410c' : i % 3 === 1 ? '#d97706' : '#991b1b';
    } else if (season === 'winter') {
      ctx.fillStyle = '#cbd5e1';
    } else {
      ctx.fillStyle = t.shade;
    }
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = season === 'winter' ? 'rgba(255,255,255,0.65)' : season === 'autumn' ? 'rgba(251, 191, 36, 0.35)' : 'rgba(134, 239, 172, 0.22)';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.28, t.y - t.r * 0.28, t.r * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNightLightPools(ctx: CanvasRenderingContext2D, state: GameState, daylight: number) {
  const alpha = Math.min(0.45, (0.85 - daylight) * 0.65);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Street lamps
  for (const lamp of CITY_MAP.lamps) {
    const g = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 115);
    g.addColorStop(0, `rgba(253, 224, 71, ${alpha})`);
    g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 115, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player-placed parking lot lamps
  for (let y = 0; y < state.gridRows; y++) {
    for (let x = 0; x < state.gridCols; x++) {
      const t = state.grid[y][x];
      if (t.kind === 'lamp' || t.hasLamp) {
        const lx = LOT_ORIGIN_X + (x + 0.5) * TILE_SIZE;
        const ly = LOT_ORIGIN_Y + (y + 0.5) * TILE_SIZE;
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 130);
        g.addColorStop(0, `rgba(254, 240, 138, ${alpha * 1.1})`);
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 130, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawSeasonPrecipitation(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  season: GameState['season'],
  rainIntensity: number,
  timeSec: number
) {
  ctx.save();
  if (season === 'winter') {
    const count = rainIntensity > 0.2 ? 95 : 42;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
    for (let i = 0; i < count; i++) {
      const px = ((i * 173 + timeSec * (36 + (i % 5) * 14)) % (w + 80)) - 40;
      const py = ((i * 97 + timeSec * (72 + (i % 4) * 26)) % (h + 60)) - 30;
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season === 'autumn' && rainIntensity < 0.25) {
    // Gentle drifting autumn leaves
    for (let i = 0; i < 18; i++) {
      const px = ((i * 211 + timeSec * (28 + (i % 3) * 12) + Math.sin(timeSec + i) * 24) % (w + 80)) - 40;
      const py = ((i * 137 + timeSec * (44 + (i % 4) * 10)) % (h + 60)) - 30;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.72)' : 'rgba(185, 28, 28, 0.65)';
      ctx.beginPath();
      ctx.ellipse(px, py, 5, 2.8, timeSec + i, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (rainIntensity > 0.05 && season !== 'winter') {
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.26 * rainIntensity})`;
    ctx.lineWidth = 1.4;
    const count = Math.floor(110 * rainIntensity);
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const px = ((i * 173 + timeSec * 520) % (w + 200)) - 100;
      const py = ((i * 97 + timeSec * 980) % (h + 100)) - 50;
      ctx.moveTo(px, py);
      ctx.lineTo(px - 10, py + 24);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function shadeColor(hex: string, pct: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + pct));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + pct));
  const b = Math.min(255, Math.max(0, (num & 255) + pct));
  return `rgb(${r},${g},${b})`;
}
