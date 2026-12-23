import { SAVE_KEY, SAVE_VERSION } from './constants';
import { GameState, SavePayload } from './types';

export function buildSavePayload(state: GameState): SavePayload {
  return {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    money: Math.round(state.money),
    totalEarned: Math.round(state.totalEarned),
    xp: Math.round(state.xp),
    level: state.level,
    reputation: Number(state.reputation.toFixed(1)),
    cleanliness: Number(state.cleanliness.toFixed(1)),
    day: state.day,
    timeOfDay: Math.round(state.timeOfDay),
    surface: state.surface,
    gridCols: state.gridCols,
    gridRows: state.gridRows,
    grid: state.grid,
    pricing: state.pricing,
    upgrades: state.upgrades,
    ledger: state.ledger,
    ledgerHistory: state.ledgerHistory.slice(-14),
    stats: state.stats,
    fuel: Math.round(state.towTruck.fuel),
    towModel: state.towTruck.model,
    radioStation: state.radioStation,
    season: state.season,
    branding: state.branding,
  };
}

export function saveGame(state: GameState): boolean {
  try {
    const payload = buildSavePayload(state);
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedPayload(): SavePayload | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    if (!parsed || typeof parsed.money !== 'number' || !Array.isArray(parsed.grid)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedGame(): boolean {
  return loadSavedPayload() !== null;
}

export function exportSaveToFile(state: GameState) {
  const payload = buildSavePayload(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `parking-manager-dzien-${state.day}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedSave(text: string): SavePayload | null {
  try {
    const parsed = JSON.parse(text) as SavePayload;
    if (
      !parsed ||
      typeof parsed.money !== 'number' ||
      typeof parsed.level !== 'number' ||
      !Array.isArray(parsed.grid) ||
      parsed.grid.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
