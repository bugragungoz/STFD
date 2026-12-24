import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { t } from '../i18n';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/** An empty view: what it is for in one sentence, and at most one filled button and a second way. */
export function EmptyState({ icon, title, body, children }: { icon: string; title: string; body: string; children?: ComponentChildren }) {
  return (
    <div class="empty">
      <Icon name={icon} size={36} />
      <h2>{title}</h2>
      <p>{body}</p>
      {children ? <div class="row">{children}</div> : null}
    </div>
  );
}

/** STFD's mark: a program with the two things that come and go with it. */
export function Mark({ size = 20 }: { size?: number }) {
  return <Icon name="mark" size={size} class="mark" />;
}

/** A path shown whole (added): it breaks after a backslash when it does not fit on one line. */
export function FilePath({ path }: { path: string }) {
  return (
    <span class="muted mono small wrap can-select">
      {path.split(/(?<=\\)/).map((part) => (
        <>
          {part}
          <wbr />
        </>
      ))}
    </span>
  );
}

export function Note({ icon = 'info', tone, title, children }: { icon?: string; tone?: 'warn'; title: string; children?: ComponentChildren }) {
  return (
    <div class={`box-note ${tone ? `is-${tone}` : ''}`}>
      <Icon name={icon} class={tone ? `tone-${tone}` : 'muted'} />
      <p class="box-note-text">
        <strong>{title}</strong>
        {children}
      </p>
    </div>
  );
}

export function SearchBox({ value, onInput, placeholder }: { value: string; onInput: (v: string) => void; placeholder: string }) {
  return (
    <label class="search-box">
      <Icon name="search" />
      <input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)} />
      {value ? <IconButton label={t('common.clearSearch')} icon="close" onClick={() => onInput('')} /> : null}
    </label>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ComponentChildren }) {
  return (
    <header class="page-header">
      <div class="page-heading">
        <h1 class="view-title">{title}</h1>
        {subtitle ? <p class="muted">{subtitle}</p> : null}
      </div>
      {children ? <div class="page-actions">{children}</div> : null}
    </header>
  );
}

export function TextField({ label, value, onInput, hint, mono, id }: { label: string; value: string; onInput: (v: string) => void; hint?: string; mono?: boolean; id: string }) {
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id}
        class={`input ${mono ? 'mono' : ''}`}
        value={value}
        spellcheck={false}
        autocomplete="off"
        onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? (
        <p class="note" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** A thin bar for how far something has come; the text beside it carries the value. */
export function Meter({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div class="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div class="meter-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** One of a few short options. The arrow keys move the choice, Tab leaves the group. */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="seg" role="radiogroup" aria-label={label} onKeyDown={(e) => moveRadio(e, (i) => onChange(options[i]!.value))}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Arrow keys in a radio group: focus and choice move together. */
export function moveRadio(e: KeyboardEvent, choose: (index: number) => void): void {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  const radios = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')];
  const at = radios.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const to = (at + step + radios.length) % radios.length;
  radios[to]!.focus();
  choose(to);
}

/** Holds a part of a page at its largest height so far: what is below does not jump when it shrinks. */
export function Steady({ children }: { children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    const inner = box.firstElementChild as HTMLElement;
    let width = 0;
    const grow = new ResizeObserver(() => {
      // Another width wraps the text another way: start over.
      if (inner.offsetWidth !== width) box.style.minHeight = '';
      width = inner.offsetWidth;
      box.style.minHeight = `${Math.max(inner.offsetHeight, parseFloat(box.style.minHeight) || 0)}px`;
    });
    grow.observe(inner);
    return () => grow.disconnect();
  }, []);
  return (
    <div ref={ref}>
      <div>{children}</div>
    </div>
  );
}
