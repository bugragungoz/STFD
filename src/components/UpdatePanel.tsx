import { api } from '../api';
import type { NewVersion, ReleaseNote } from '../api/types';
import { t } from '../i18n';
import { formatMegabytes, formatTime } from '../lib/format';
import { RELEASES_URL } from '../lib/links';
import { downloadUpdate, installUpdate, lookForUpdate, update } from '../state/updates';
import { followedNames } from '../state/window';
import { Button } from './Button';
import { Meter } from './Misc';

/** The lines of what is new, with their bullets in lists. */
function News({ notes }: { notes: ReleaseNote[] }) {
  const blocks: (ReleaseNote | ReleaseNote[])[] = [];
  for (const n of notes) {
    const last = blocks[blocks.length - 1];
    if (n.kind !== 'item') blocks.push(n);
    else if (Array.isArray(last)) last.push(n);
    else blocks.push([n]);
  }
  return (
    <div class="news can-select" tabIndex={0} role="region" aria-label={t('update.news')}>
      {blocks.map((b, i) =>
        Array.isArray(b) ? (
          <ul key={i}>
            {b.map((n) => (
              <li key={n.text}>{n.text}</li>
            ))}
          </ul>
        ) : b.kind === 'heading' ? (
          <b key={i}>{b.text}</b>
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}

const pageButton = (found: NewVersion) => (
  <Button icon="external" title={found.page} onClick={() => void api.openUrl(found.page)}>
    {t('update.page')}
  </Button>
);

/** The part of About about a new version: always in one state. Fetching and installing take a click. */
export function UpdatePanel() {
  const u = update.value;
  const look = (label: string) => (
    <Button icon="update" onClick={() => void lookForUpdate()}>
      {label}
    </Button>
  );
  switch (u.is) {
    case 'unknown':
    case 'asking':
    case 'newest':
      return (
        <div class="update">
          <div class="row">
            <Button icon="update" disabled={u.is === 'asking'} onClick={() => void lookForUpdate()}>
              {t('update.look')}
            </Button>
            <span class="note" role="status">
              {u.is === 'newest' ? t('update.newest', { time: formatTime(u.at) }) : u.is === 'asking' ? t('update.asking') : ''}
            </span>
          </div>
        </div>
      );
    case 'available':
      return (
        <div class="update is-card">
          <p>{t('update.available', { version: u.found.version, date: u.found.date })}</p>
          {u.found.notes.length ? <News notes={u.found.notes} /> : null}
          {u.found.size === null ? <p class="note">{t('update.noFile')}</p> : null}
          <div class="row">
            {u.found.size === null ? null : (
              <Button variant="primary" icon="update" onClick={() => void downloadUpdate()}>
                {t('update.download')}
              </Button>
            )}
            {pageButton(u.found)}
          </div>
        </div>
      );
    case 'loading':
      return (
        <div class="update is-card">
          <p class="num">{t('update.loading', { version: u.found.version, done: formatMegabytes(u.bytes), all: formatMegabytes(u.found.size ?? 0) })}</p>
          <Meter label={t('update.download')} value={u.found.size ? u.bytes / u.found.size : 0} />
          <div class="row">
            <Button onClick={() => void api.cancelUpdate()}>{t('common.cancel')}</Button>
          </div>
        </div>
      );
    case 'ready': {
      const names = followedNames();
      return (
        <div class="update is-card">
          <div>
            <p>{t('update.ready', { version: u.found.version })}</p>
            <p class="note">{names.length ? t('update.waits', { names: names.join(', ') }) : t(`update.then.${u.found.kind}`)}</p>
          </div>
          <div class="row">
            <Button variant="primary" icon="update" disabled={names.length > 0} title={names.length ? t('update.waits', { names: names.join(', ') }) : undefined} onClick={() => void installUpdate()}>
              {t('update.install')}
            </Button>
            {pageButton(u.found)}
          </div>
        </div>
      );
    }
    case 'failed':
      return (
        <div class="update is-card">
          <p class="tone-warn" role="alert">
            {t('update.failed', { why: u.message })}
          </p>
          <div class="row">
            {u.found ? (
              <Button icon="update" onClick={() => void downloadUpdate()}>
                {t('update.again')}
              </Button>
            ) : (
              look(t('update.again'))
            )}
            <Button icon="external" title={RELEASES_URL} onClick={() => void api.openUrl(RELEASES_URL)}>
              {t('update.all')}
            </Button>
          </div>
        </div>
      );
  }
}
