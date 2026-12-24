/** Turns an error from the Rust side into a sentence for the person. */
import { toAppError } from '../api/invoke';
import { t } from '../i18n';

const KNOWN = new Set(['unsupported', 'invalid', 'not_found', 'folder_problem', 'save_failed', 'services_failed', 'settings_not_saved', 'history_failed', 'shortcut_failed']);
/** What can go wrong with an update (crates/stfd-core/src/update.rs, src-tauri/src/update.rs). */
const UPDATE = new Set(['update_offline', 'update_busy', 'update_missing', 'update_slow', 'update_disk', 'update_insecure', 'update_failed', 'update_answer', 'update_no_curl', 'update_damaged', 'update_replace', 'update_start', 'update_still_open', 'update_cancelled', 'update_not_installed', 'update_waits']);

export function errorMessage(e: unknown): string {
  const err = toAppError(e);
  const code = KNOWN.has(err.code) || UPDATE.has(err.code) ? err.code : 'internal';
  return t(`errors.${code}`, { detail: err.detail || (UPDATE.has(err.code) ? '' : err.message) });
}
