/**
 * The notice at the bottom: one at a time, a new one takes the place of the last. It goes after five
 * seconds, not while the mouse is on it. An error stays until it is closed, and is also kept in the
 * status bar until then, so a later notice does not hide it for good.
 */
import { signal } from '@preact/signals';

export type ToastTone = 'info' | 'ok' | 'warn';

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  actionLabel?: string | undefined;
  onAction?: (() => void | Promise<void>) | undefined;
}

const STAYS_MS = 5000;

export const current = signal<Toast | null>(null);
export const lastError = signal<string | null>(null);
let next = 1;
let timer: ReturnType<typeof setTimeout> | undefined;

function startTimer(toast: Toast): void {
  clearTimeout(timer);
  if (toast.tone !== 'warn') timer = setTimeout(() => (current.value = null), STAYS_MS);
}

export function dismissToast(): void {
  clearTimeout(timer);
  if (current.value?.tone === 'warn') lastError.value = null;
  current.value = null;
}

export function toast(message: string, opts: Partial<Omit<Toast, 'id' | 'message'>> = {}): void {
  const made: Toast = { id: next++, message, tone: opts.tone ?? 'info', actionLabel: opts.actionLabel, onAction: opts.onAction };
  current.value = made;
  if (made.tone === 'warn') lastError.value = message;
  startTimer(made);
}

/** Shows the last error again (from the status bar). */
export function showLastError(): void {
  if (lastError.value) toast(lastError.value, { tone: 'warn' });
}

export function holdToast(): void {
  clearTimeout(timer);
}

export function releaseToast(): void {
  if (current.value) startTimer(current.value);
}
