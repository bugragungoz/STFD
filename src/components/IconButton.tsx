import type { JSX } from 'preact';
import { Icon } from './Icon';

export interface IconButtonProps extends Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'label' | 'type'> {
  type?: 'button' | 'submit';
  label: string;
  icon: string;
  disabled?: boolean;
}

/** Always labelled; the label is also the tooltip. */
export function IconButton({ label, icon, type = 'button', class: cls, ...rest }: IconButtonProps) {
  return (
    <button type={type} class={['icon-btn', cls].filter(Boolean).join(' ')} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
