import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES, themeById, themeName, themeSource } from './themes';

const css = fs.readFileSync('src/styles/themes.css', 'utf8');

function block(id: string): Record<string, string> {
  const body = css.split(`[data-theme="${id}"] {`)[1]?.split('}')[0] ?? '';
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!]));
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe('themes', () => {
  it('has the same names and values in the CSS and the JSON', () => {
    expect(THEMES).toHaveLength(33);
    const names = Object.keys(THEMES[0]!.colors);
    expect(names).toHaveLength(31);
    for (const theme of THEMES) {
      const vars = block(theme.id);
      expect(Object.keys(theme.colors), theme.id).toEqual(names);
      for (const name of names) expect(vars[name], `${theme.id} --${name}`).toBe(theme.colors[name]);
    }
  });

  it('keeps text readable: 4.5 : 1 on every ground, 3 : 1 for the outline of a control', () => {
    for (const { id, colors: c } of THEMES) {
      for (const ground of ['bg', 'surface']) {
        for (const text of ['ink', 'muted', 'accent-ink', 'warn', 'ok', 'info']) {
          expect(contrast(c[text]!, c[ground]!), `${id}: ${text} on ${ground}`).toBeGreaterThanOrEqual(4.45);
        }
        expect(contrast(c['border-control']!, c[ground]!), `${id}: border-control on ${ground}`).toBeGreaterThanOrEqual(2.95);
      }
      expect(contrast(c['on-accent']!, c.accent!), `${id}: on-accent`).toBeGreaterThanOrEqual(4.45);
    }
  });

  it('shows the first theme for one it does not have', () => {
    expect(themeById('no-such-theme').id).toBe('bugra');
    expect(themeById(undefined).id).toBe('bugra');
  });

  it('has a name in both languages and says whose a theme is', () => {
    for (const theme of THEMES) expect(themeName(theme, 'en')).not.toMatch(/[ıçşğöü]/i);
    expect(themeName(themeById('ozalit'), 'tr')).toBe('Ozalit');
    expect(themeSource(themeById('bugra'))).toBeNull();
    expect(themeSource(themeById('nord'))).toContain('shiki');
    expect(themeSource(themeById('flexoki'))).toContain('Steph Ango');
  });
});
