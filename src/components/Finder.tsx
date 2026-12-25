import { useMemo, useRef, useState } from 'preact/hooks';
import { locale, t } from '../i18n';
import { commands, search } from '../state/commands';
import { finderOpen } from '../state/ui';
import { SearchBox } from './Misc';
import { useModal } from './modal';

/** Every command and setting by name: the first result is chosen, Enter runs it. */
export function Finder() {
  const ref = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const close = () => (finderOpen.value = false);
  useModal(ref, close, { initialFocus: 'input' });
  const all = useMemo(commands, [locale.value]);
  const found = search(all, query);
  const chosen = Math.min(at, found.length - 1);

  const run = (i: number) => {
    const command = found[i];
    if (!command) return;
    close();
    command.run();
  };
  const move = (to: number) => {
    const i = (to + found.length) % Math.max(1, found.length);
    setAt(i);
    ref.current?.querySelectorAll('[role=option]')[i]?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') move(chosen + 1);
    else if (e.key === 'ArrowUp') move(chosen - 1);
    else if (e.key === 'Enter') run(chosen);
    else return;
    e.preventDefault();
  };
  return (
    <div class="scrim finder-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} class="menu finder" role="dialog" aria-modal="true" aria-label={t('finder.title')} onKeyDown={onKeyDown}>
        <SearchBox
          value={query}
          placeholder={t('finder.placeholder')}
          onInput={(v) => {
            setQuery(v);
            setAt(0);
          }}
        />
        <div class="finder-list" role="listbox" aria-label={t('finder.title')}>
          {found.map((c, i) => (
            <button key={c.id} type="button" role="option" tabIndex={-1} aria-selected={i === chosen} class={`menu-row ${i === chosen ? 'is-on' : ''}`} onMouseMove={() => setAt(i)} onClick={() => run(i)}>
              <span class="wrap">{c.name}</span>
              <kbd>{c.where}</kbd>
            </button>
          ))}
          {found.length ? null : <p class="menu-row muted">{t('finder.nothing')}</p>}
        </div>
      </div>
    </div>
  );
}
