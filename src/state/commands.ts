/** Every command and setting, for the command search and the keys. */
import { api } from '../api';
import { LANGUAGES, locale, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { manualUrl } from '../lib/links';
import { THEMES, themeName } from '../lib/themes';
import { apps } from './apps';
import { openApp } from './launch';
import { nextScale, saveSettings, settings } from './settings';
import { toast } from './toasts';
import { finderOpen, keysOpen, menuOpen, type Section, settingsSection, showApp, showPage, showSettings } from './ui';
import { undoLast } from './undo';
import { lookForUpdate } from './updates';
import { quit } from './window';

export interface Command {
  id: string;
  name: string;
  /** Its key, or where it is found; so its place is learned. */
  where: string;
  /** Other words it is found by. */
  also?: string;
  run: () => void;
}

const save = (patch: Parameters<typeof saveSettings>[0]) => void saveSettings(patch).catch((e) => toast(errorMessage(e), { tone: 'warn' }));

function scaleBy(step: 1 | -1 | 0): void {
  const now = settings.value?.scale ?? 100;
  save({ scale: step ? nextScale(now, step) : 100 });
}

export function commands(): Command[] {
  const at = (section: Section) => `${t('settings.title')} > ${t(`settings.section.${section}.title`)}`;
  const setting = (section: Section, key: string, also = ''): Command => ({ id: `setting-${key}`, name: t(`settings.${key}`), where: at(section), also, run: () => showSettings(section) });
  return [
    ...apps.value.flatMap((a): Command[] => [
      { id: `open-${a.id}`, name: t('apps.openNamed', { name: a.name }), where: t('nav.apps'), also: t('finder.also.open'), run: () => void openApp(a) },
      { id: `show-${a.id}`, name: t('finder.showApp', { name: a.name }), where: t('nav.apps'), run: () => showApp(a.id) },
    ]),
    { id: 'add', name: t('apps.add'), where: 'Ctrl+N', also: t('finder.also.add'), run: () => showPage('add') },
    { id: 'apps', name: t('nav.apps'), where: 'Ctrl+1', run: () => showPage('apps') },
    { id: 'history', name: t('nav.history'), where: 'Ctrl+2', run: () => showPage('history') },
    { id: 'undo', name: t('keys.undo'), where: 'Ctrl+Z', run: () => void undoLast() },
    { id: 'settings', name: t('settings.title'), where: 'Ctrl+,', also: t('finder.also.settings'), run: () => showSettings() },
    setting('appearance', 'theme', t('finder.also.theme')),
    setting('appearance', 'scale', t('finder.also.scale')),
    setting('appearance', 'ownTitleBar'),
    setting('appearance', 'startMaximized'),
    setting('appearance', 'language', LANGUAGES.map((l) => l.nativeName).join(' ')),
    setting('closing', 'wait'),
    setting('closing', 'polite'),
    setting('closing', 'notify', t('finder.also.notify')),
    setting('watching', 'watchAlways', t('finder.also.watch')),
    setting('about', 'checkUpdates'),
    {
      id: 'update',
      name: t('update.look'),
      where: at('about'),
      also: t('finder.also.update'),
      run: () => {
        showSettings('about');
        void lookForUpdate();
      },
    },
    ...THEMES.map((x): Command => ({ id: `theme-${x.id}`, name: t('finder.useTheme', { name: themeName(x, locale.value) }), where: at('appearance'), also: t(x.dark ? 'finder.also.dark' : 'finder.also.light'), run: () => save({ theme: x.id }) })),
    { id: 'larger', name: t('keys.larger'), where: 'Ctrl++', also: 'zoom', run: () => scaleBy(1) },
    { id: 'smaller', name: t('keys.smaller'), where: 'Ctrl+-', also: 'zoom', run: () => scaleBy(-1) },
    { id: 'fullscreen', name: t('keys.fullscreen'), where: 'F11', run: () => void api.toggleFullscreen() },
    { id: 'keys', name: t('keys.title'), where: 'F1', also: t('finder.also.keys'), run: () => (keysOpen.value = true) },
    { id: 'manual', name: t('menu.manual'), where: 'STFD', also: t('finder.also.manual'), run: () => void api.openUrl(manualUrl()) },
    { id: 'about', name: t('settings.section.about.title'), where: at('about'), also: t('finder.also.about'), run: () => showSettings('about') },
    { id: 'quit', name: t('menu.quit'), where: 'STFD', also: t('finder.also.quit'), run: () => void quit() },
  ];
}

const plain = (s: string) => s.toLocaleLowerCase(locale.value);

/** Commands with every word of the query, those whose name starts with it first. */
export function search(all: Command[], query: string): Command[] {
  const q = plain(query.trim());
  if (!q) return all.filter((c) => !c.id.startsWith('theme-'));
  const words = q.split(/\s+/);
  const rank = (c: Command) => {
    const name = plain(c.name);
    return name.startsWith(q) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2;
  };
  return all.filter((c) => words.every((w) => plain(`${c.name} ${c.also ?? ''}`).includes(w))).sort((a, b) => rank(a) - rank(b));
}

/** The keys that work everywhere. A dialog that is open keeps the ones that would act behind it. */
export function onKey(e: KeyboardEvent): void {
  const ctrl = e.ctrlKey && !e.altKey && !e.metaKey;
  const typing = (e.target as HTMLElement | null)?.matches?.('input, textarea') ?? false;
  const covered = document.querySelector('.scrim') !== null;
  const act = (run: () => void) => {
    e.preventDefault();
    run();
  };
  if (e.key === 'F11') return act(() => void api.toggleFullscreen());
  if (e.key === 'F1') return act(() => (keysOpen.value = true));
  if (!ctrl) return;
  if (e.key === '+' || e.key === '=') return act(() => scaleBy(1));
  if (e.key === '-') return act(() => scaleBy(-1));
  if (e.key === '0') return act(() => scaleBy(0));
  if (e.key.toLowerCase() === 'k') return act(() => ((finderOpen.value = true), (menuOpen.value = false)));
  if (e.key === ',') return act(() => (settingsSection.value === null && !covered ? showSettings() : undefined));
  if (e.key.toLowerCase() === 'z' && !e.shiftKey && !typing) return act(() => void undoLast());
  if (covered) return;
  if (e.key.toLowerCase() === 'n') return act(() => showPage('add'));
  if (e.key === '1') return act(() => showPage('apps'));
  if (e.key === '2') return act(() => showPage('history'));
}

