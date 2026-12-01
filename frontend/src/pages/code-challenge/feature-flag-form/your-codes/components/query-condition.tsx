import type { ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { getBy, useStore } from '@tanstack/react-form'

import { Button } from '#/components/ui/button'

import { OPERATORS, effectiveValueType, getOperator } from '../lib/operators'
import type { OperatorKey, ValueType } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { setValue } from '../hooks/use-form-list'
import { SelectField, TextField } from './form-fields'

export const ATTRIBUTE_LIST_ID = 'attribute-suggestions'

const OPERATOR_OPTIONS = OPERATORS.map((op) => ({
  value: op.key,
  label: op.label,
}))

const VALUE_TYPE_OPTIONS = [
  { value: 'string', label: 'text' },
  { value: 'number', label: 'number' },
  { value: 'boolean', label: 'true / false' },
]

const BOOLEAN_OPTIONS = [
  { value: 'true', label: 'true' },
  { value: 'false', label: 'false' },
]

interface QueryConditionProps {
  form: FlagForm
  path: string
  handle: ReactNode
  onRemove: () => void
}

/** One row of the rule builder: `attribute  operator  value`. */
export function QueryCondition({
  form,
  path,
  handle,
  onRemove,
}: QueryConditionProps) {
  // Only what decides the *shape* of the row is subscribed here. The text the
  // user types lives in the fields below, so typing never re-renders the row.
  const shape = useStore(
    form.store,
    (state) =>
      `${getBy(state.values, `${path}.operator`)}|${getBy(state.values, `${path}.valueType`)}`,
  )
  const [operatorKey, selectedType] = shape.split('|') as [
    OperatorKey,
    ValueType,
  ]
  const operator = getOperator(operatorKey)
  const valueType = effectiveValueType(operator, selectedType)
  const showType =
    operator.valueKind === 'scalar' || operator.valueKind === 'list'

  function handleValueTypeChange(type: string) {
    // "true" is not a number: start from a valid value for the new type.
    if (type === 'boolean') setValue(form, `${path}.value`, 'true')
    else setValue(form, `${path}.value`, '')
  }

  return (
    <div className="flex items-start gap-2">
      <div className="pt-0.5">{handle}</div>
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
        <TextField
          form={form}
          name={`${path}.field`}
          label="Attribute"
          hideLabel
          placeholder="Attribute (e.g. group)"
          list={ATTRIBUTE_LIST_ID}
          autoComplete="off"
          spellCheck={false}
        />
        <SelectField
          form={form}
          name={`${path}.operator`}
          label="Operator"
          hideLabel
          options={OPERATOR_OPTIONS}
        />
        {operator.valueKind === 'none' ? (
          <p className="col-span-2 flex h-8 items-center text-sm text-muted-foreground">
            No value needed
          </p>
        ) : (
          <div className="col-span-2 flex min-w-0 gap-2">
            {showType && (
              <SelectField
                form={form}
                name={`${path}.valueType`}
                label="Value type"
                hideLabel
                options={VALUE_TYPE_OPTIONS}
                onValueChange={handleValueTypeChange}
                className="w-28 shrink-0"
              />
            )}
            {valueType === 'boolean' && operator.valueKind === 'scalar' ? (
              <SelectField
                form={form}
                name={`${path}.value`}
                label="Value"
                hideLabel
                options={BOOLEAN_OPTIONS}
                className="flex-1"
              />
            ) : (
              <TextField
                form={form}
                name={`${path}.value`}
                label="Value"
                hideLabel
                placeholder={
                  operator.valueKind === 'list'
                    ? 'a, b, c'
                    : valueType === 'number'
                      ? '0'
                      : 'Value'
                }
                inputMode={valueType === 'number' ? 'decimal' : undefined}
                autoComplete="off"
                spellCheck={false}
                className="flex-1"
              />
            )}
          </div>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Remove condition"
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  )
}
