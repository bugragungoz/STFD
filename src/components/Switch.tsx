import { useId } from 'preact/hooks';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  /** What happens when it is off, or what it changes. */
  hint?: string;
}

/** A setting that is on or off and acts at once. */
export function Switch({ checked, onChange, label, disabled, hint }: SwitchProps) {
  const id = useId();
  return (
    <div class="switch-row">
      <button type="button" role="switch" class="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={hint ? `${id}-h` : undefined} disabled={disabled} onClick={() => onChange(!checked)} />
      <div class="switch-text" onClick={() => !disabled && onChange(!checked)}>
        <span id={`${id}-l`}>{label}</span>
        {hint ? (
          <span class="note" id={`${id}-h`}>
            {hint}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  disabled?: boolean;
}

/** Checkbox (added): native input, 3:1 outline, accent fill with a check when on. */
export function Checkbox({ checked, indeterminate, onChange, label, hideLabel, disabled }: CheckboxProps) {
  return (
    <label class="checkbox" onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        ref={(el) => {
          if (el) el.indeterminate = !!indeterminate;
        }}
        onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
        aria-label={hideLabel ? label : undefined}
      />
      {hideLabel ? null : <span>{label}</span>}
    </label>
  );
}
