import { locale, t } from '../i18n';
import { THEMES, themeName, type Theme } from '../lib/themes';
import { moveRadio } from './Misc';

/** A small STFD window in the theme's own colors. */
function Preview({ colors: c }: { colors: Theme['colors'] }) {
  return (
    <svg viewBox="0 0 120 58" aria-hidden="true">
      <rect width="120" height="58" fill={c.bg} />
      <rect x="5" y="4" width="16" height="5" rx="2.5" fill={c.accent} />
      <rect x="25" y="4" width="24" height="5" rx="2.5" fill={c.selected} />
      {[13, 28, 43].map((y, i) => (
        <g key={y}>
          <rect x="5.5" y={y + 0.5} width="109" height="11" rx="3" fill={c.surface} stroke={c['line-strong']} />
          <rect x="9" y={y + 3} width="6" height="6" rx="1.5" fill={c['accent-ink']} />
          <rect x="19" y={y + 3} width={[38, 30, 44][i]} height="2.5" rx="1" fill={c.ink} />
          <rect x="19" y={y + 7} width={[24, 34, 20][i]} height="2" rx="1" fill={c.muted} />
          <rect x="96" y={y + 4} width="14" height="4" rx="2" fill={[c.ok, c.info, c.selected][i]} />
        </g>
      ))}
    </svg>
  );
}

/** Every theme, dark and light together, the default first. A click changes it at once. */
export function ThemePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div class="themes" role="radiogroup" aria-label={t('settings.theme')} onKeyDown={(e) => moveRadio(e, (i) => onChange(THEMES[i]!.id))}>
      {THEMES.map((theme) => (
        <button key={theme.id} type="button" role="radio" aria-checked={theme.id === value} tabIndex={theme.id === value ? 0 : -1} onClick={() => onChange(theme.id)}>
          <Preview colors={theme.colors} />
          {themeName(theme, locale.value)}
        </button>
      ))}
    </div>
  );
}
