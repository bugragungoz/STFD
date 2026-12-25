import { useRef } from 'preact/hooks';
import { api } from '../api';
import { t } from '../i18n';
import { formatCountdown } from '../lib/format';
import { now, snapshot } from '../state/apps';
import { settings } from '../state/settings';
import { menuOpen, page, settingsSection, showPage, showSettings } from '../state/ui';
import { windowState } from '../state/window';
import { AppMenu } from './AppMenu';
import { Button } from './Button';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Mark } from './Misc';

const VIEWS = [
  { page: 'apps', icon: 'apps' },
  { page: 'history', icon: 'history' },
] as const;

/** What STFD does now, in a word; the status bar says it in full. */
function status(): { tone: string; word: string } {
  const phases = (snapshot.value?.status ?? []).flatMap((s) => (s.phase ? [s.phase] : []));
  const closing = phases.find((p) => p.kind === 'closing');
  if (closing) return { tone: 'is-info', word: t('title.closing', { time: formatCountdown(closing.at - now.value) }) };
  if (phases.some((p) => p.kind === 'cleaning')) return { tone: 'is-info', word: t('title.cleaning') };
  if (phases.length) return { tone: 'is-ok', word: t('title.following') };
  if (settings.value?.watchAlways) return { tone: 'is-ok', word: t('title.watching') };
  return { tone: '', word: t('title.idle') };
}

function WindowButtons() {
  const { maximized, fullscreen } = windowState.value;
  const large = maximized || fullscreen;
  const middle = large ? t('window.restore') : t('window.maximize');
  return (
    <div class="window-buttons">
      <button type="button" aria-label={t('window.minimize')} title={t('window.minimize')} onClick={() => void api.minimizeWindow()}>
        <Icon name="minimize" />
      </button>
      <button type="button" aria-label={middle} title={middle} onClick={() => void api.toggleMaximized()}>
        <Icon name={large ? 'restore' : 'maximize'} />
      </button>
      <button type="button" class="is-close" aria-label={t('window.close')} title={t('window.close')} onClick={() => void api.closeWindow()}>
        <Icon name="close" />
      </button>
    </div>
  );
}

/**
 * The toolbar, which is also the title bar: who, what to do, the views, a gap, the state, tools and
 * the window's buttons. Empty places move the window, a double click there maximizes it.
 */
export function TitleBar() {
  const own = settings.value?.ownTitleBar ?? true;
  const appButton = useRef<HTMLButtonElement>(null);
  const { tone, word } = status();
  const view = page.value === 'history' ? 'history' : 'apps';

  const onMouseDown = (e: MouseEvent) => {
    if (!own || e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    // The second press of a double click: Windows would take a press alone for the start of a move.
    if (e.detail === 2) void api.toggleMaximized();
    else if (e.detail === 1 && !windowState.value.fullscreen) void api.dragWindow();
  };

  return (
    <header class={`titlebar ${own ? '' : 'has-system-bar'}`} onMouseDown={onMouseDown}>
      <button ref={appButton} type="button" class="titlebar-app" aria-haspopup="menu" aria-expanded={menuOpen.value} title={t('menu.label')} onClick={() => (menuOpen.value = !menuOpen.value)}>
        <Mark />
        STFD
        <Icon name="chevron" size={14} class="chevron" />
      </button>
      {menuOpen.value ? <AppMenu opener={appButton} /> : null}
      <Button icon="plus" title={t('title.addHint')} aria-label={t('apps.add')} onClick={() => showPage('add')}>
        <span class="when-wide">{t('apps.add')}</span>
      </Button>
      <span class="titlebar-sep" />
      <nav class="seg" aria-label={t('nav.label')}>
        {VIEWS.map((v, i) => (
          <button key={v.page} type="button" aria-pressed={view === v.page} aria-label={t(`nav.${v.page}`)} title={`${t(`nav.${v.page}`)} (Ctrl+${i + 1})`} onClick={() => showPage(v.page)}>
            <Icon name={v.icon} class="when-narrow" />
            <span class="when-wide">{t(`nav.${v.page}`)}</span>
          </button>
        ))}
      </nav>
      <span class="titlebar-gap" />
      <span class="titlebar-status" title={word}>
        <span class={`dot ${tone}`} />
        <span>{word}</span>
      </span>
      <span class="titlebar-sep" />
      <IconButton icon="settings" label={t('settings.openKey')} aria-expanded={settingsSection.value !== null} onClick={() => showSettings()} />
      {own ? <WindowButtons /> : null}
    </header>
  );
}
