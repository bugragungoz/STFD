import type { ComponentChildren, JSX } from 'preact';
import { Icon } from './Icon';

type Variant = 'outline' | 'primary' | 'quiet' | 'danger';

export interface ButtonProps extends Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, 'icon' | 'type'> {
  variant?: Variant;
  icon?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  children?: ComponentChildren;
}

/** One filled (`primary`) button on a screen. `danger` is an addition: it cannot be undone. */
export function Button({ variant = 'outline', icon, type = 'button', class: cls, children, ...rest }: ButtonProps) {
  return (
    <button type={type} class={['btn', variant !== 'outline' && `btn-${variant}`, cls].filter(Boolean).join(' ')} {...rest}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}
