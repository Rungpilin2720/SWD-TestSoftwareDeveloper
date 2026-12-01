import type { OperatorKey, ValueType } from './types'

/**
 * What kind of value an operator needs:
 *  - none:   no value (e.g. "is present")
 *  - scalar: one value; the user picks its type (string / number / boolean)
 *  - number: one numeric value
 *  - text:   one string value
 *  - list:   comma separated values; the user picks the item type
 */
export type ValueKind = 'none' | 'scalar' | 'number' | 'text' | 'list'

export interface OperatorDef {
  key: OperatorKey
  label: string
  /** Token written in the generated query. */
  token: string
  valueKind: ValueKind
}

/**
 * Operator registry. Adding a new operator means adding one entry here (and
 * one case to `formatCondition` if it needs a special layout), no component
 * has to change.
 */
export const OPERATORS: OperatorDef[] = [
  { key: 'eq', label: 'equals', token: '==', valueKind: 'scalar' },
  { key: 'ne', label: 'does not equal', token: '!=', valueKind: 'scalar' },
  { key: 'lt', label: 'less than', token: '<', valueKind: 'number' },
  { key: 'le', label: 'less than or equal', token: '<=', valueKind: 'number' },
  { key: 'gt', label: 'greater than', token: '>', valueKind: 'number' },
  {
    key: 'ge',
    label: 'greater than or equal',
    token: '>=',
    valueKind: 'number',
  },
  { key: 'co', label: 'contains', token: 'co', valueKind: 'text' },
  { key: 'sw', label: 'starts with', token: 'sw', valueKind: 'text' },
  { key: 'ew', label: 'ends with', token: 'ew', valueKind: 'text' },
  { key: 'in', label: 'is one of', token: 'in', valueKind: 'list' },
  { key: 'pr', label: 'is present', token: 'pr', valueKind: 'none' },
]

const OPERATOR_BY_KEY = new Map(OPERATORS.map((op) => [op.key, op]))

export const OPERATOR_KEYS = OPERATORS.map((op) => op.key) as [
  OperatorKey,
  ...OperatorKey[],
]

export function getOperator(key: OperatorKey): OperatorDef {
  const operator = OPERATOR_BY_KEY.get(key)
  if (!operator) throw new Error(`Unknown operator: ${key}`)
  return operator
}

/** The value type that is effectively used for a condition. */
export function effectiveValueType(
  operator: OperatorDef,
  selected: ValueType,
): ValueType {
  if (operator.valueKind === 'number') return 'number'
  if (operator.valueKind === 'text') return 'string'
  return selected
}

export function splitList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
}

function isFiniteNumber(text: string): boolean {
  return text.trim() !== '' && Number.isFinite(Number(text))
}

/** Returns an error message, or null if the value is fine for the operator. */
export function validateConditionValue(
  operator: OperatorDef,
  valueType: ValueType,
  value: string,
): string | null {
  if (operator.valueKind === 'none') return null

  const type = effectiveValueType(operator, valueType)
  const items =
    operator.valueKind === 'list' ? splitList(value) : [value.trim()]

  if (items.length === 0 || items[0] === '') {
    return operator.valueKind === 'list'
      ? 'Enter at least one value (separate values with commas)'
      : 'Value is required'
  }
  if (type === 'number' && !items.every(isFiniteNumber)) {
    return operator.valueKind === 'list'
      ? 'Every value must be a number'
      : 'Value must be a number'
  }
  if (
    type === 'boolean' &&
    !items.every((v) => v === 'true' || v === 'false')
  ) {
    return 'Value must be true or false'
  }
  return null
}
