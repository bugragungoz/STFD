/** The window: maximized, full screen, in front; and what the title bar's buttons do. */
import { signal } from '@preact/signals';
import { api } from '../api';
import type { WindowState } from '../api/types';
import { t } from '../i18n';
import { snapshot } from './apps';
import { confirm } from './dialogs';

export const windowState = signal<WindowState>({ maximized: true, fullscreen: false, focused: true });

export function followWindow(): void {
  api.onWindow((s) => (windowState.value = s));
  void api.getWindow().then((s) => (windowState.value = s));
}

export function followedNames(): string[] {
  const snap = snapshot.value;
  return (snap?.status ?? []).filter((s) => s.phase).map((s) => snap?.apps.find((a) => a.id === s.id)?.name ?? '');
}

/** Ends STFD. While it follows an app it asks first: nobody would close what that leaves behind. */
export async function quit(): Promise<void> {
  const names = followedNames();
  if (names.length) {
    const ok = await confirm({
      title: t('quit.title'),
      body: t('quit.body', { names: names.join(', ') }),
      confirmLabel: t('quit.confirm'),
      cancelLabel: t('common.cancel'),
      danger: true,
    });
    if (!ok) return;
  }
  await api.quit();
}
