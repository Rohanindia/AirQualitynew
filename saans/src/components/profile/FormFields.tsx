import type { ReactNode } from 'react';
import type { SelectOption } from '@/lib/profileOptions';

const CONTROL_CLASS =
  'w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)]';

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (value: T) => void;
}

/** Labelled `<select>` bound to a typed option list. */
export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: SelectFieldProps<T>) {
  return (
    <Field id={id} label={label}>
      <select
        id={id}
        value={value}
        onChange={e => onChange(e.target.value as T)}
        className={CONTROL_CLASS}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (raw: string) => void;
}

/** Labelled numeric input; parsing/clamping is left to the caller. */
export function NumberField({ id, label, value, min, max, step = 1, onChange }: NumberFieldProps) {
  return (
    <Field id={id} label={label}>
      <input
        id={id}
        type="number"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(e.target.value)}
        className={CONTROL_CLASS}
      />
    </Field>
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Checkbox with a clickable label and optional hint text. */
export function CheckboxField({ id, label, hint, checked, onChange }: CheckboxFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        aria-describedby={hintId}
        onChange={e => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[var(--color-primary)]"
      />
      <div className="text-sm">
        <label htmlFor={id} className="cursor-pointer font-medium">
          {label}
        </label>
        {hint && (
          <p id={hintId} className="text-xs text-[var(--color-muted)]">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/** Groups related fields under a visible legend. */
export function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-5 sm:grid-cols-2">
      <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}
