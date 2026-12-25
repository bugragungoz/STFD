/** Settings (kept by the Rust side) and the theme and language they select. */
import { effect, signal } from '@preact/signals';
import { api } from '../api';
import type { Settings } from '../api/types';
import { setLanguage } from '../i18n';
import { themeById } from '../lib/themes';

/** The app puts them on the window before the page runs (src-tauri/src/window.rs). */
const early = (globalThis as { __stfdSettings?: Settings }).__stfdSettings ?? null;
export const settings = signal<Settings | null>(early);

/** The interface sizes to choose from, in percent (SCALES in the Rust side's model.rs). */
export const SCALES = [90, 100, 110, 125, 150];

effect(() => {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = themeById(settings.value?.theme).id;
});

effect(() => {
  setLanguage(settings.value?.language ?? 'system');
});

export async function loadSettings(): Promise<void> {
  settings.value = await api.getSettings();
}

let queue: Promise<unknown> = Promise.resolve();
let saving = 0;

/**
 * Saves a change; the screen updates at once and settles on what the Rust side stored. Quick changes
 * are stored one after another, and only the answer to the last one is shown.
 */
export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const before = settings.value;
  if (!before) return;
  const next = { ...before, ...patch };
  settings.value = next;
  saving++;
  const stored = queue.then(() => api.setSettings(next));
  queue = stored.catch(() => {});
  try {
    const got = await stored;
    if (saving === 1) settings.value = got;
  } catch (e) {
    const old = Object.fromEntries((Object.keys(patch) as (keyof Settings)[]).map((k) => [k, before[k]])) as Partial<Settings>;
    if (settings.value) settings.value = { ...settings.value, ...old };
    throw e;
  } finally {
    saving--;
  }
}

/** The interface one size larger (1) or smaller (-1). */
export function nextScale(now: number, step: 1 | -1): number {
  const at = SCALES.indexOf(now);
  return SCALES[Math.max(0, Math.min(SCALES.length - 1, (at < 0 ? 1 : at) + step))]!;
}
