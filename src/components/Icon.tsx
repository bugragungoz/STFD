import type { JSX } from 'preact';
import { UI_ICONS } from './icons';

/** A decorative icon, 17 px like in every program of the owner. A path written `fill:...` is filled. */
export function Icon({ name, size = 17, class: cls }: { name: string; size?: number; class?: string }): JSX.Element {
  const paths = UI_ICONS[name] ?? UI_ICONS.info!;
  return (
    <svg class={cls ? `icon ${cls}` : 'icon'} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {paths.map((d) => (d.startsWith('fill:') ? <path d={d.slice(5)} key={d} fill="currentColor" stroke="none" /> : <path d={d} key={d} />))}
    </svg>
  );
}
