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

/** Saves a change; the screen updates at once and settles on what the Rust side stored. */
export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const before = settings.value;
  if (!before) return;
  settings.value = { ...before, ...patch };
  try {
    settings.value = await api.setSettings({ ...before, ...patch });
  } catch (e) {
    settings.value = before;
    throw e;
  }
}

/** The interface one size larger (1) or smaller (-1). */
export function nextScale(now: number, step: 1 | -1): number {
  const at = SCALES.indexOf(now);
  return SCALES[Math.max(0, Math.min(SCALES.length - 1, (at < 0 ? 1 : at) + step))]!;
}
