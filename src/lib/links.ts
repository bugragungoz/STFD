/** The pages on the web that the app links to; it may open nothing else (capabilities/default.json). */
import { locale } from '../i18n';

export const OWNER_URL = 'https://github.com/bugragungoz';
export const REPO_URL = `${OWNER_URL}/STFD`;
export const RELEASES_URL = `${REPO_URL}/releases`;

export function manualUrl(): string {
  return `${REPO_URL}/blob/main/docs/${locale.value === 'tr' ? 'MANUAL.tr.md' : 'MANUAL.md'}`;
}
