import type { ReactNode } from 'react'
import { useStore } from '@tanstack/react-form'

import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { NativeSelect } from '#/components/ui/native-select'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { cn } from '#/lib/utils'

import type { FlagForm } from '../hooks/use-flag-form'
import { fieldOf } from '../hooks/use-form-list'

/**
 * Thin, typed-by-hand wrappers connecting TanStack Form fields to UI
 * controls. They own the "when do we show an error" rule so that every field
 * behaves the same way:
 *   - after the user touched the field, or
 *   - after the first submit attempt.
 */

interface FieldMessageProps {
  id: string
  errors: unknown[]
  show: boolean
}

function errorMessage(error: unknown): string {
  if (typeof error === 'string') return error
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message)
  }
  return 'Invalid value'
}

function FieldMessage({ id, errors, show }: FieldMessageProps) {
  if (!show || errors.length === 0) return null
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {errorMessage(errors[0])}
    </p>
  )
}

interface BaseFieldProps {
  form: FlagForm
  /** Field path, e.g. `name` or `targeting[0].root.children[1].value`. */
  name: string
  label?: string
  hint?: ReactNode
  className?: string
  /** Visually hide the label (it is still read by screen readers). */
  hideLabel?: boolean
}

interface FieldShellProps {
  inputId: string
  label?: string
  hideLabel?: boolean
  hint?: ReactNode
  className?: string
  errors: unknown[]
  showError: boolean
  children: ReactNode
}

function FieldShell({
  inputId,
  label,
  hideLabel,
  hint,
  className,
  errors,
  showError,
  children,
}: FieldShellProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      {label && (
        <Label htmlFor={inputId} className={cn(hideLabel && 'sr-only')}>
          {label}
        </Label>
      )}
      {children}
      {hint && !(showError && errors.length > 0) && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      <FieldMessage id={`${inputId}-error`} errors={errors} show={showError} />
    </div>
  )
}

export function TextField({
  form,
  name,
  label,
  hint,
  className,
  hideLabel,
  ...inputProps
}: BaseFieldProps &
  Omit<React.ComponentProps<'input'>, 'form' | 'name' | 'value' | 'onChange'>) {
  const Field = fieldOf(form)
  const attempts = useStore(form.store, (s) => s.submissionAttempts)

  return (
    <Field name={name}>
      {(field) => {
        const meta = field.state.meta
        const showError = meta.isTouched || attempts > 0
        const invalid = showError && meta.errors.length > 0
        const inputId = `field-${name}`
        return (
          <FieldShell
            inputId={inputId}
            label={label}
            hideLabel={hideLabel}
            hint={hint}
            className={className}
            errors={meta.errors}
            showError={showError}
          >
            <Input
              id={inputId}
              value={field.state.value as string}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${inputId}-error` : undefined}
              {...inputProps}
            />
          </FieldShell>
        )
      }}
    </Field>
  )
}

export function TextAreaField({
  form,
  name,
  label,
  hint,
  className,
  hideLabel,
  ...props
}: BaseFieldProps &
  Omit<
    React.ComponentProps<'textarea'>,
    'form' | 'name' | 'value' | 'onChange'
  >) {
  const Field = fieldOf(form)
  const attempts = useStore(form.store, (s) => s.submissionAttempts)

  return (
    <Field name={name}>
      {(field) => {
        const meta = field.state.meta
        const showError = meta.isTouched || attempts > 0
        const invalid = showError && meta.errors.length > 0
        const inputId = `field-${name}`
        return (
          <FieldShell
            inputId={inputId}
            label={label}
            hideLabel={hideLabel}
            hint={hint}
            className={className}
            errors={meta.errors}
            showError={showError}
          >
            <Textarea
              id={inputId}
              value={field.state.value as string}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${inputId}-error` : undefined}
              {...props}
            />
          </FieldShell>
        )
      }}
    </Field>
  )
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  /** Tailwind background class: shows a colour dot next to the selected option. */
  color?: string
}

export function SelectField({
  form,
  name,
  label,
  hint,
  className,
  hideLabel,
  options,
  placeholder,
  onValueChange,
}: BaseFieldProps & {
  options: SelectOption[]
  placeholder?: string
  /** Called after the value was written, for side effects (e.g. reset values). */
  onValueChange?: (value: string) => void
}) {
  const Field = fieldOf(form)
  const attempts = useStore(form.store, (s) => s.submissionAttempts)

  return (
    <Field name={name}>
      {(field) => {
        const meta = field.state.meta
        const showError = meta.isTouched || attempts > 0
        const invalid = showError && meta.errors.length > 0
        const inputId = `field-${name}`
        const current = field.state.value as string
        // A reference to a deleted option must look like "nothing selected".
        const selected = options.find((o) => o.value === current)
        const value = selected ? current : ''
        return (
          <FieldShell
            inputId={inputId}
            label={label}
            hideLabel={hideLabel}
            hint={hint}
            className={className}
            errors={meta.errors}
            showError={showError}
          >
            <div className="relative">
              {selected?.color && (
                <span
                  aria-hidden
                  className={cn(
                    'pointer-events-none absolute top-1/2 left-2.5 z-10 size-2.5 -translate-y-1/2 rounded-full',
                    selected.color,
                  )}
                />
              )}
              <NativeSelect
                id={inputId}
                className={selected?.color ? 'pl-7' : undefined}
                value={value}
                onChange={(e) => {
                  field.handleChange(e.target.value)
                  onValueChange?.(e.target.value)
                }}
                onBlur={field.handleBlur}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${inputId}-error` : undefined}
              >
                {(placeholder !== undefined || value === '') && (
                  <option value="" disabled>
                    {placeholder ?? 'Select...'}
                  </option>
                )}
                {options.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                  >
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </FieldShell>
        )
      }}
    </Field>
  )
}

export function SwitchField({
  form,
  name,
  label,
  hint,
  invert = false,
  className,
}: Pick<BaseFieldProps, 'form' | 'name' | 'hint' | 'className'> & {
  label: string
  /** Show the stored boolean inverted (e.g. stored `enabled`, shown as "Disable"). */
  invert?: boolean
}) {
  const Field = fieldOf(form)
  return (
    <Field name={name}>
      {(field) => {
        const checked = field.state.value as boolean
        const inputId = `field-${name}`
        return (
          <div
            className={cn(
              'flex items-center justify-between gap-4 rounded-lg px-1 py-2',
              className,
            )}
          >
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={inputId}>{label}</Label>
              {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            </div>
            <Switch
              id={inputId}
              checked={invert ? !checked : checked}
              onCheckedChange={(value) =>
                field.handleChange(invert ? !value : value)
              }
            />
          </div>
        )
      }}
    </Field>
  )
}
