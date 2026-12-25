import { api } from '../api';
import type { App } from '../api/types';
import { AppIcon } from '../components/AppIcon';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { EmptyState, Note, PageHeader } from '../components/Misc';
import { PhaseBadge } from '../components/PhaseBadge';
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { formatWait } from '../lib/format';
import { manualUrl } from '../lib/links';
import { apps, snapshot, statusOf } from '../state/apps';
import { openApp } from '../state/launch';
import { saveSettings, settings } from '../state/settings';
import { toast } from '../state/toasts';
import { showApp, showPage } from '../state/ui';

function AppCard({ app }: { app: App }) {
  const status = statusOf(app.id);
  const phase = status?.phase;
  const wait = app.waitSeconds ?? settings.value?.waitSeconds ?? 30;
  const parts = [t('apps.services', { count: app.services.length }), t('apps.wait', { time: formatWait(wait) })];
  const running = status?.running.length ?? 0;
  if (!phase && running > 0) parts.push(t('apps.leftovers', { count: running }));
  return (
    <li class="app-card">
      <button type="button" class="app-card-main" onClick={() => showApp(app.id)}>
        <AppIcon path={app.program} name={app.name} size={44} />
        <span class="app-card-text">
          <strong class="app-card-name wrap">{app.name}</strong>
          <span class="muted wrap">{parts.join(' · ')}</span>
        </span>
        <PhaseBadge phase={phase} />
        <Icon name="chevronRight" class="muted" />
      </button>
      <div class="app-card-action">
        {!phase || phase.kind === 'closing' ? (
          <Button icon="play" onClick={() => void openApp(app)} aria-label={t('apps.openNamed', { name: app.name })}>
            {t('apps.open')}
          </Button>
        ) : null}
      </div>
    </li>
  );
}

/** Three things worth knowing at the first start; "Got it" puts them away for good. */
function Tips() {
  const done = () => void saveSettings({ tipsSeen: true }).catch((e) => toast(errorMessage(e), { tone: 'warn' }));
  return (
    <aside class="tips" aria-labelledby="tips-title">
      <div>
        <h2 id="tips-title">{t('tips.title')}</h2>
        <ul>
          <li>{t('tips.shortcut')}</li>
          <li>{t('tips.permission')}</li>
          <li>{t('tips.search')}</li>
        </ul>
      </div>
      <Button onClick={done}>{t('tips.done')}</Button>
    </aside>
  );
}

export function Apps() {
  const snap = snapshot.value;
  const list = apps.value;
  return (
    <section class="view">
      <div class="view-body">
        <PageHeader title={t('apps.title')} subtitle={t('apps.subtitle')} />
        {snap && !snap.supported ? <Note tone="warn" icon="alert" title={t('apps.unsupported.title')}>{t('apps.unsupported.body')}</Note> : null}
        {!snap ? null : list.length === 0 ? (
          <EmptyState icon="mark" title={t('apps.empty.title')} body={t('apps.empty.body')}>
            <Button variant="primary" icon="plus" onClick={() => showPage('add')}>
              {t('apps.addFirst')}
            </Button>
            <Button icon="external" onClick={() => void api.openUrl(manualUrl())}>
              {t('menu.manual')}
            </Button>
          </EmptyState>
        ) : (
          <ul class="app-list" aria-label={t('apps.title')}>
            {list.map((a) => (
              <AppCard key={a.id} app={a} />
            ))}
          </ul>
        )}
        {snap && settings.value && !settings.value.tipsSeen ? <Tips /> : null}
      </div>
    </section>
  );
}
