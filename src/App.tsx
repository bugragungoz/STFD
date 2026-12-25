import { useEffect } from 'preact/hooks';
import { t } from './i18n';
import { startPolling } from './state/apps';
import { onKey } from './state/commands';
import { loadHistory } from './state/history';
import { loadSettings, settings } from './state/settings';
import { finderOpen, keysOpen, page, settingsSection } from './state/ui';
import { startUpdates } from './state/updates';
import { followWindow, windowState } from './state/window';
import { ConfirmHost } from './components/ConfirmHost';
import { Finder } from './components/Finder';
import { KeysDialog } from './components/KeysDialog';
import { SettingsWindow } from './components/SettingsWindow';
import { StatusBar } from './components/StatusBar';
import { TitleBar } from './components/TitleBar';
import { Toasts } from './components/Toasts';
import { AddApp } from './pages/AddApp';
import { AppDetail } from './pages/AppDetail';
import { Apps } from './pages/Apps';
import { History } from './pages/History';

export function App() {
  useEffect(() => {
    void loadSettings().then(startUpdates);
    void loadHistory();
    startPolling();
    followWindow();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // The settings are on the window before the page runs; in a browser they come a moment later.
  if (!settings.value) return null;
  const current = page.value;
  const section = settingsSection.value;
  return (
    <div class={`app ${windowState.value.focused ? '' : 'is-blurred'}`}>
      <a class="skip-link" href="#main">
        {t('nav.skip')}
      </a>
      <TitleBar />
      <main id="main" class="main" tabIndex={-1}>
        {current === 'apps' ? <Apps /> : null}
        {current === 'app' ? <AppDetail /> : null}
        {current === 'add' ? <AddApp /> : null}
        {current === 'history' ? <History /> : null}
      </main>
      <StatusBar />
      {section ? <SettingsWindow section={section} /> : null}
      {keysOpen.value ? <KeysDialog /> : null}
      {finderOpen.value ? <Finder /> : null}
      <ConfirmHost />
      <Toasts />
    </div>
  );
}
