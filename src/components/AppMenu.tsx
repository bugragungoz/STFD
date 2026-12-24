import type { RefObject } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { api } from '../api';
import { t } from '../i18n';
import { finderOpen, keysOpen, menuOpen, showSettings } from '../state/ui';
import { quit, windowState } from '../state/window';
import { manualUrl } from '../lib/links';

/** The menu on the logo: what is needed seldom. What the title bar has is not repeated here. */
export function AppMenu({ opener }: { opener: RefObject<HTMLButtonElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = () => (menuOpen.value = false);
  useLayoutEffect(() => {
    const items = () => [...ref.current!.querySelectorAll<HTMLElement>('button')];
    items()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      const all = items();
      const at = all.indexOf(document.activeElement as HTMLElement);
      const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
      if (e.key === 'Escape' || e.key === 'Tab') close();
      else if (to !== undefined) all[(to + all.length) % all.length]?.focus();
      else return;
      if (e.key !== 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    const onDown = (e: MouseEvent) => {
      const at = e.target as Node;
      if (!ref.current?.contains(at) && !opener.current?.contains(at)) close();
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('mousedown', onDown);
      opener.current?.focus();
    };
  }, []);

  const row = (label: string, key: string | null, run: () => void) => (
    <button
      type="button"
      role="menuitem"
      class="menu-row"
      onClick={() => {
        close();
        run();
      }}
    >
      <span>{label}</span>
      {key ? <kbd>{key}</kbd> : null}
    </button>
  );
  return (
    <div ref={ref} class="menu app-menu" role="menu" aria-label={t('menu.label')} onMouseDown={(e) => e.stopPropagation()}>
      {row(windowState.value.fullscreen ? t('menu.leaveFullscreen') : t('menu.fullscreen'), 'F11', () => void api.toggleFullscreen())}
      <hr />
      {row(t('finder.title'), 'Ctrl+K', () => (finderOpen.value = true))}
      {row(t('keys.title'), 'F1', () => (keysOpen.value = true))}
      {row(t('menu.manual'), null, () => void api.openUrl(manualUrl()))}
      <hr />
      {row(t('settings.title'), 'Ctrl+,', () => showSettings())}
      {row(t('menu.quit'), null, () => void quit())}
    </div>
  );
}
