import { useRef } from 'preact/hooks';
import { api } from '../api';
import type { Settings } from '../api/types';
import { LANGUAGES, locale, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { formatNumber, formatWait } from '../lib/format';
import { manualUrl, OWNER_URL, REPO_URL } from '../lib/links';
import { themeById, themeName, themeSource } from '../lib/themes';
import { saveSettings, SCALES, settings } from '../state/settings';
import { toast } from '../state/toasts';
import { type Section, settingsSection } from '../state/ui';
import { Button } from './Button';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Keys } from './KeysDialog';
import { Mark, Segmented } from './Misc';
import { useModal } from './modal';
import { Switch } from './Switch';
import { ThemePicker } from './ThemePicker';
import { UpdatePanel } from './UpdatePanel';

export const SECTIONS: { id: Section; icon: string }[] = [
  { id: 'appearance', icon: 'appearance' },
  { id: 'closing', icon: 'timer' },
  { id: 'watching', icon: 'eye' },
  { id: 'about', icon: 'mark' },
];
const WAITS = [0, 10, 30, 60, 120, 300];
const POLITE = [5, 10, 20, 30];

type Set = (patch: Partial<Settings>) => void;

function Seconds({ label, hint, value, options, onChange }: { label: string; hint: string; value: number; options: number[]; onChange: (v: number) => void }) {
  return (
    <div class="setting">
      <span>{label}</span>
      <Segmented<`${number}`> label={label} value={`${value}`} options={options.map((w) => ({ value: `${w}` as `${number}`, label: formatWait(w) }))} onChange={(v) => onChange(Number(v))} />
      <span class="note">{hint}</span>
    </div>
  );
}

function Appearance({ s, set }: { s: Settings; set: Set }) {
  return (
    <>
      <h4 class="group">{t('settings.theme')}</h4>
      <ThemePicker value={themeById(s.theme).id} onChange={(theme) => set({ theme })} />
      <h4 class="group">{t('settings.scale')}</h4>
      <Segmented<`${number}`> label={t('settings.scale')} value={`${s.scale}`} options={SCALES.map((p) => ({ value: `${p}` as `${number}`, label: `${formatNumber(p)} %` }))} onChange={(v) => set({ scale: Number(v) })} />
      <h4 class="group">{t('settings.window')}</h4>
      <Switch checked={s.ownTitleBar} onChange={(ownTitleBar) => set({ ownTitleBar })} label={t('settings.ownTitleBar')} hint={t('settings.ownTitleBarHint')} />
      <Switch checked={s.startMaximized} onChange={(startMaximized) => set({ startMaximized })} label={t('settings.startMaximized')} hint={t('settings.startMaximizedHint')} />
      <h4 class="group">{t('settings.language')}</h4>
      <Segmented label={t('settings.language')} value={s.language} options={[{ value: 'system', label: t('settings.system') }, ...LANGUAGES.map((l) => ({ value: l.code, label: l.nativeName }))]} onChange={(language) => set({ language })} />
    </>
  );
}

function Closing({ s, set }: { s: Settings; set: Set }) {
  return (
    <>
      <Seconds label={t('settings.wait')} hint={t('settings.waitHint')} value={s.waitSeconds} options={WAITS} onChange={(waitSeconds) => set({ waitSeconds })} />
      <Seconds label={t('settings.polite')} hint={t('settings.politeHint')} value={s.politeSeconds} options={POLITE} onChange={(politeSeconds) => set({ politeSeconds })} />
      <Switch checked={s.notify} onChange={(notify) => set({ notify })} label={t('settings.notify')} hint={t('settings.notifyHint')} />
    </>
  );
}

function Link({ url, children }: { url: string; children: string }) {
  return (
    <Button title={url} onClick={() => void api.openUrl(url)}>
      {children}
    </Button>
  );
}

function About({ s, set }: { s: Settings; set: Set }) {
  const theme = themeById(s.theme);
  const source = themeSource(theme);
  return (
    <>
      <div class="about-id">
        <div class="tile">
          <Mark size={32} />
        </div>
        <div>
          <h4>
            STFD<span>Shut The Fluff Down</span>
          </h4>
          <p>{t('about.version', { version: __APP_VERSION__ })}</p>
        </div>
      </div>
      <UpdatePanel />
      <Switch checked={s.checkUpdates} onChange={(checkUpdates) => set({ checkUpdates })} label={t('settings.checkUpdates')} hint={t('settings.checkUpdatesHint')} />
      <p class="about-text">{t('about.what')}</p>
      <p class="about-text">
        <span class="muted">{t('about.madeBy')}</span> <b>bugra</b>
      </p>
      <div class="row">
        <Link url={OWNER_URL}>github.com/bugragungoz</Link>
        <Link url={REPO_URL}>{t('about.project')}</Link>
        <Link url={manualUrl()}>{t('menu.manual')}</Link>
      </div>
      <h4 class="group">{t('keys.short')}</h4>
      <Keys short />
      <p class="note about-text">
        {t('about.built')}
        {source ? ` ${t('about.theme', { name: themeName(theme, locale.value), source })}` : ''}
      </p>
    </>
  );
}

/** Settings on top of the program: sections at the left, each change acts and is kept at once. */
export function SettingsWindow({ section }: { section: Section }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = () => (settingsSection.value = null);
  useModal(ref, close, { initialFocus: '[aria-current]' });
  const s = settings.value;
  if (!s) return null;
  const set: Set = (patch) => void saveSettings(patch).catch((e) => toast(errorMessage(e), { tone: 'warn' }));
  return (
    <div class="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} class="settings" role="dialog" aria-modal="true" aria-label={t('settings.title')}>
        <nav class="settings-nav" aria-label={t('settings.sections')}>
          <h2>{t('settings.title')}</h2>
          {SECTIONS.map((x) => (
            <button key={x.id} type="button" aria-current={section === x.id ? 'page' : undefined} aria-label={t(`settings.section.${x.id}.title`)} title={t(`settings.section.${x.id}.title`)} onClick={() => (settingsSection.value = x.id)}>
              <Icon name={x.icon} />
              <span>{t(`settings.section.${x.id}.title`)}</span>
            </button>
          ))}
          <small>STFD {__APP_VERSION__}</small>
        </nav>
        <div class="settings-body">
          <div class="settings-head">
            <div>
              <h3>{t(`settings.section.${section}.title`)}</h3>
              <p class="note">{t(`settings.section.${section}.body`)}</p>
            </div>
            <IconButton label={t('common.closeKey')} icon="close" onClick={close} />
          </div>
          {/* The key makes a new box for each section: it starts at the top. */}
          <div class="settings-scroll" key={section}>
            {section === 'appearance' ? <Appearance s={s} set={set} /> : null}
            {section === 'closing' ? <Closing s={s} set={set} /> : null}
            {section === 'watching' ? <Switch checked={s.watchAlways} onChange={(watchAlways) => set({ watchAlways })} label={t('settings.watchAlways')} hint={t('settings.watchHint')} /> : null}
            {section === 'about' ? <About s={s} set={set} /> : null}
          </div>
          <div class="settings-foot">
            <span class="note">{t('settings.saved')}</span>
            <Button variant="primary" onClick={close}>
              {t('settings.done')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
