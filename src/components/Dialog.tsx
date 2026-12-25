import type { ComponentChildren } from 'preact';
import { useId, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { IconButton } from './IconButton';
import { useModal } from './modal';

export interface DialogProps {
  title: string;
  onClose: () => void;
  children?: ComponentChildren;
  actions?: ComponentChildren;
  size?: 'question' | 'form' | 'list';
  /** Escape and the scrim close the dialog unless busy. */
  busy?: boolean;
  describedBy?: string;
  initialFocus?: string;
}

/** A question or a list on top of the program. */
export function Dialog({ title, onClose, children, actions, size = 'form', busy = false, describedBy, initialFocus }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModal(ref, onClose, { busy, initialFocus });
  return (
    <div class="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={ref} class={`dialog dialog-${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={describedBy}>
        <header class="dialog-head">
          <h2 class="dialog-title" id={titleId}>
            {title}
          </h2>
          <IconButton label={t('common.closeKey')} icon="close" onClick={onClose} disabled={busy} />
        </header>
        <div class="dialog-body">{children}</div>
        {actions ? <footer class="dialog-actions">{actions}</footer> : null}
      </div>
    </div>
  );
}
