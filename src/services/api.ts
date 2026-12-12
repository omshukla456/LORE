/**
 * LORE Persistence & API Adapter
 *
 * Currently backed by localStorage for zero-backend interactive prototyping.
 * Structured with async repository boundaries so each method can swap directly
 * to Spring Boot REST endpoints (/api/v1/library, /api/v1/rankings, etc.)
 * backed by PostgreSQL without touching UI components.
 */

const STORAGE_KEY = 'lore_universe_state_v1';

export function loadPersistedState<T>(fallback: T): T {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function savePersistedState<T>(state: T): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function exportUniverseJson(data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lore-universe-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
