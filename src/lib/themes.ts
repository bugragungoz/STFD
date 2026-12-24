/**
 * The themes: src/styles/themes.css (colors by `data-theme`) and themes.json (names, and the colors
 * the picker draws its small windows with), both as published on the owner's "Temalar" page. The
 * names there are Turkish; English ones and the credits of themes that are not the owner's are here.
 */
import list from '../styles/themes.json';

export interface Theme {
  id: string;
  name: string;
  /** "kendi": the owner's own; "hazır": a known editor theme; "tasarım": with a shape of its own. */
  from: string;
  dark: boolean;
  colors: Record<string, string>;
}

export const THEMES = list as Theme[];

const ENGLISH: Record<string, string> = {
  'bugra-light': 'Bugra light',
  'gruvbox-light': 'Gruvbox light',
  'everforest-light': 'Everforest light',
  'solarized-light': 'Solarized light',
  'solarized-dark': 'Solarized dark',
  'tonal-mor': 'Tonal purple',
  'tonal-mor-acik': 'Tonal purple light',
  'tonal-yesil': 'Tonal green',
  seftali: 'Peach',
  tunc: 'Bronze',
  murekkep: 'Ink',
  ozalit: 'Blueprint',
};

/** Where the colors of a theme come from, when it is somebody else's work. */
const SOURCES: Record<string, string> = {
  'tonal-mor': 'Google Material 3, Apache-2.0',
  'tonal-mor-acik': 'Google Material 3, Apache-2.0',
  'tonal-yesil': 'Google material-color-utilities, Apache-2.0',
  seftali: 'opencode, MIT, (c) 2025 opencode',
  tunc: 'Hermes Agent, MIT, Nous Research',
  'synthwave-84': "SynthWave '84, MIT, (c) 2019 Robb Owen",
  'solarized-dark': 'Solarized by Ethan Schoonover, MIT, (c) Microsoft (VS Code)',
  flexoki: 'Flexoki by Steph Ango, MIT',
};
const EDITOR_THEMES = 'github.com/shikijs/textmate-grammars-themes';

/** The theme with this id, or the first one, as in the Rust side. */
export function themeById(id: string | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}

export function themeName(theme: Theme, language: string): string {
  return language === 'tr' ? theme.name : (ENGLISH[theme.id] ?? theme.name);
}

export function themeSource(theme: Theme): string | null {
  return SOURCES[theme.id] ?? (theme.from === 'hazır' ? EDITOR_THEMES : null);
}
