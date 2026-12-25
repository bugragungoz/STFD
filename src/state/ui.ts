/** Where the window is: the view, the app it shows, and what is open on top of it. */
import { signal } from '@preact/signals';

export type Page = 'apps' | 'app' | 'add' | 'history';
export type Section = 'appearance' | 'closing' | 'watching' | 'about';

export const page = signal<Page>('apps');
export const openId = signal<string | null>(null);
/** The open section of Settings; null while it is closed. */
export const settingsSection = signal<Section | null>(null);
export const menuOpen = signal(false);
export const finderOpen = signal(false);
export const keysOpen = signal(false);

export function showApp(id: string): void {
  openId.value = id;
  page.value = 'app';
}

export function showPage(p: Page): void {
  page.value = p;
}

export function showSettings(section: Section = 'appearance'): void {
  menuOpen.value = false;
  settingsSection.value = section;
}
