import { effectiveValueType, getOperator, splitList } from './operators'
import type { ConditionNode, GroupNode, QueryNode, ValueType } from './types'

function quote(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

function formatValue(raw: string, type: ValueType): string {
  const value = raw.trim()
  if (type === 'string') return quote(raw)
  if (type === 'boolean') return value === 'true' ? 'true' : 'false'
  return value
}

/** Renders one condition, e.g. `group == 'beta'` or `role in ['a', 'b']`. */
export function formatCondition(condition: ConditionNode): string {
  const field = condition.field.trim()
  if (field === '') return ''

  const operator = getOperator(condition.operator)
  if (operator.valueKind === 'none') return `${field} ${operator.token}`

  const type = effectiveValueType(operator, condition.valueType)
  if (operator.valueKind === 'list') {
    const items = splitList(condition.value).map((item) =>
      formatValue(item, type),
    )
    return `${field} ${operator.token} [${items.join(', ')}]`
  }
  if (condition.value.trim() === '') return ''
  return `${field} ${operator.token} ${formatValue(condition.value, type)}`
}

function formatNode(node: QueryNode, isRoot: boolean): string {
  if (node.kind === 'condition') return formatCondition(node)

  const parts = node.children
    .map((child) => formatNode(child, false))
    .filter((part) => part !== '')
  if (parts.length === 0) return ''

  const joined = parts.join(` ${node.combinator} `)
  // Only wrap nested groups that actually combine several parts.
  return !isRoot && parts.length > 1 ? `(${joined})` : joined
}

/** Turns a (possibly deeply nested) group tree into a rule query string. */
export function buildQuery(root: GroupNode): string {
  return formatNode(root, true)
}

export function groupDepth(group: GroupNode): number {
  let deepest = 0
  for (const child of group.children) {
    if (child.kind === 'group')
      deepest = Math.max(deepest, 1 + groupDepth(child))
  }
  return deepest
}
