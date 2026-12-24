import { t } from '../i18n';
import { current, dismissToast, holdToast, releaseToast } from '../state/toasts';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

const TONE_ICON = { info: 'info', ok: 'checkCircle', warn: 'alert' } as const;

/** The notice above the status bar: what was done, and Undo. It takes no focus. */
export function Toasts() {
  const s = current.value;
  return (
    <div class="toasts" role="status" aria-live="polite">
      {s ? (
        <div class="toast" key={s.id} onMouseEnter={holdToast} onMouseLeave={releaseToast}>
          <Icon name={TONE_ICON[s.tone]} class={`tone-${s.tone}`} />
          <p>{s.message}</p>
          {s.actionLabel ? (
            <button
              type="button"
              class="toast-action"
              onClick={() => {
                dismissToast();
                void s.onAction?.();
              }}
            >
              {s.actionLabel}
            </button>
          ) : null}
          <IconButton label={t('common.close')} icon="close" onClick={dismissToast} />
        </div>
      ) : null}
    </div>
  );
}
