/**
 * What can be taken back: changes to an app and a cleared history. They happen at once, without a
 * question; Ctrl+Z takes them back one by one, also after their notice is gone.
 */
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { toast } from './toasts';

interface Step {
  /** What was done, for the notice: "Removed Print Spooler". */
  what: string;
  back: () => Promise<void>;
}

const MOST = 50;
let steps: Step[] = [];

async function takeBack(step: Step): Promise<void> {
  steps = steps.filter((s) => s !== step);
  try {
    await step.back();
    toast(t('undo.done', { what: step.what }));
  } catch (e) {
    toast(errorMessage(e), { tone: 'warn' });
  }
}

/** Remembers a change. With `say`, a notice offers to take it back. */
export function undoable(what: string, back: () => Promise<void>, say = true): void {
  const step = { what, back };
  steps = [...steps, step].slice(-MOST);
  if (say) toast(what, { actionLabel: t('undo.undo'), onAction: () => (steps.includes(step) ? takeBack(step) : undefined) });
}

export async function undoLast(): Promise<void> {
  const step = steps[steps.length - 1];
  if (step) await takeBack(step);
  else toast(t('undo.nothing'));
}
