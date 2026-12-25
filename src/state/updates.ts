/** A new version, in one state at a time: Settings > About shows it, the status bar names it. */
import { computed, signal } from '@preact/signals';
import { api } from '../api';
import type { NewVersion } from '../api/types';
import { errorMessage } from '../lib/errors';
import { settings } from './settings';
import { showSettings } from './ui';

export type UpdateState =
  | { is: 'unknown' }
  | { is: 'asking' }
  | { is: 'newest'; at: number }
  | { is: 'available'; found: NewVersion }
  | { is: 'loading'; found: NewVersion; bytes: number }
  | { is: 'ready'; found: NewVersion }
  | { is: 'failed'; message: string; found: NewVersion | null };

export const update = signal<UpdateState>({ is: 'unknown' });

/** The newer version, whatever became of it since. */
export const newer = computed<NewVersion | null>(() => {
  const u = update.value;
  return 'found' in u ? u.found : null;
});

export async function lookForUpdate(asked = true): Promise<void> {
  if (update.value.is === 'asking' || update.value.is === 'loading') return;
  const before = update.value;
  update.value = { is: 'asking' };
  try {
    const { at, newer: found } = await api.checkUpdate(asked);
    if (!found) update.value = { is: 'newest', at };
    else update.value = { is: found.ready ? 'ready' : 'available', found };
  } catch (e) {
    // The question at the start says nothing when there is no connection.
    update.value = asked ? { is: 'failed', message: errorMessage(e), found: null } : before;
  }
}

export async function downloadUpdate(): Promise<void> {
  const found = newer.value;
  if (!found) return;
  update.value = { is: 'loading', found, bytes: 0 };
  try {
    const done = await api.downloadUpdate();
    update.value = { is: done ? 'ready' : 'available', found };
  } catch (e) {
    update.value = { is: 'failed', message: errorMessage(e), found };
  }
}

export async function installUpdate(): Promise<void> {
  const found = newer.value;
  try {
    await api.installUpdate();
  } catch (e) {
    update.value = { is: 'failed', message: errorMessage(e), found };
  }
}

/** At the start: why the last update did not happen, else the question the settings ask for. */
export async function startUpdates(): Promise<void> {
  api.onUpdateProgress((bytes) => {
    const u = update.value;
    if (u.is === 'loading') update.value = { ...u, bytes };
  });
  const failure = await api.updateFailure();
  if (failure) {
    update.value = { is: 'failed', message: errorMessage(failure), found: null };
    showSettings('about');
  } else if (settings.value?.checkUpdates) {
    await lookForUpdate(false);
  }
}
