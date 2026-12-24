import { api } from '../api';
import { t } from '../i18n';
import { formatMegabytes } from '../lib/format';
import { REPO_URL } from '../lib/links';
import { snapshot, stateError } from '../state/apps';
import { lastError, showLastError } from '../state/toasts';
import { showSettings } from '../state/ui';
import { newer, update } from '../state/updates';
import { followedNames } from '../state/window';
import { Icon } from './Icon';

/** The quiet news: what STFD follows, a download, the version and whether there is a newer one. */
export function StatusBar() {
  const names = followedNames();
  const error = stateError.value ?? lastError.value;
  const u = update.value;
  const found = newer.value;
  const version = `v${__APP_VERSION__}`;
  return (
    <footer class="statusbar">
      {error ? (
        <button type="button" class="status-item is-error" onClick={showLastError} title={error}>
          <span class="dot is-warn" />
          <span class="truncate">{error}</span>
        </button>
      ) : (
        <span class="status-item">
          <span class={`dot ${names.length ? 'is-ok' : ''}`} />
          <span class="truncate">{!snapshot.value ? t('status.starting') : names.length ? t('status.following', { names: names.join(', ') }) : t('status.idle')}</span>
        </span>
      )}
      {api.simulated && !location.search.includes('picture') ? (
        <span class="status-item is-extra" title={t('status.demoHint')}>
          {t('status.demo')}
        </span>
      ) : null}
      {u.is === 'loading' ? <span class="status-item mono">{t('update.progress', { done: formatMegabytes(u.bytes), all: formatMegabytes(u.found.size ?? 0) })}</span> : null}
      <span class="statusbar-gap" />
      {found ? (
        <button type="button" class="status-item mono is-news" onClick={() => showSettings('about')}>
          {t('status.newer', { version, newer: found.version })}
        </button>
      ) : (
        <span class="status-item mono">{version}</span>
      )}
      <button type="button" class="status-item is-extra" onClick={() => void api.openUrl(REPO_URL)} aria-label={t('status.github')} title={t('status.github')}>
        <Icon name="github" size={14} />
      </button>
    </footer>
  );
}
