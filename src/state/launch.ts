/** Opening an app the way its shortcut does. */
import { api } from '../api';
import type { App } from '../api/types';
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { toast } from './toasts';

export async function openApp(app: App): Promise<void> {
  try {
    await api.openApp(app.id);
    toast(t('apps.opening', { name: app.name }), { tone: 'ok' });
  } catch (e) {
    toast(errorMessage(e), { tone: 'warn' });
  }
}
