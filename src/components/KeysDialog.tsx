import { t } from '../i18n';
import { keysOpen } from '../state/ui';
import { Dialog } from './Dialog';

/** The keys, and which of them About lists too (at most nine). */
const KEYS: { key: string; what: string; short?: boolean }[] = [
  { key: 'Ctrl+K', what: 'finder', short: true },
  { key: 'Ctrl+N', what: 'add', short: true },
  { key: 'Ctrl+1', what: 'apps' },
  { key: 'Ctrl+2', what: 'history' },
  { key: 'Ctrl+Z', what: 'undo', short: true },
  { key: 'Ctrl+,', what: 'settings', short: true },
  { key: 'Ctrl++', what: 'larger' },
  { key: 'Ctrl+-', what: 'smaller' },
  { key: 'Ctrl+0', what: 'usual' },
  { key: 'F11', what: 'fullscreen', short: true },
  { key: 'F1', what: 'keys', short: true },
  { key: 'Esc', what: 'close' },
];

export function Keys({ short = false }: { short?: boolean }) {
  return (
    <div class="keys">
      {KEYS.filter((k) => !short || k.short).map((k) => (
        <>
          <b>{k.key}</b>
          <span>{t(`keys.${k.what}`)}</span>
        </>
      ))}
    </div>
  );
}

export function KeysDialog() {
  return (
    <Dialog title={t('keys.title')} onClose={() => (keysOpen.value = false)}>
      <Keys />
    </Dialog>
  );
}
