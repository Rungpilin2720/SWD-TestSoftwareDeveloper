const LABELS: Record<string, string> = {
  name: 'name',
  trackEvents: 'track event',
  version: 'version',
  key: 'key',
  description: 'description',
  type: 'type',
  variations: 'variations',
  targeting: 'rules',
  defaultVariationId: 'default variation',
  variationId: 'variation',
  percentage: 'percentage',
  field: 'attribute',
  value: 'value',
  operator: 'operator',
  combinator: 'AND / OR',
}

/**
 * Turns a Zod issue path into something a person can follow, e.g.
 * `['targeting', 0, 'root', 'children', 1, 'value']`
 *   -> `Rule #1 › item #2 › value`.
 */
export function formatIssuePath(path: ReadonlyArray<PropertyKey>): string {
  const parts: string[] = []
  for (let i = 0; i < path.length; i++) {
    const segment = path[i]
    const next = path[i + 1]
    const hasIndex = typeof next === 'number'

    if (segment === 'flags' && hasIndex) {
      parts.push(`Flag #${next + 1}`)
      i++
    } else if (segment === 'metadata' && hasIndex) {
      parts.push(`Metadata #${next + 1}`)
      i++
    } else if (segment === 'targeting' && hasIndex) {
      parts.push(`Rule #${next + 1}`)
      i++
    } else if (segment === 'variations' && hasIndex) {
      parts.push(`Variation #${next + 1}`)
      i++
    } else if (segment === 'children' && hasIndex) {
      parts.push(`item #${next + 1}`)
      i++
    } else if (segment === 'children') {
      parts.push('group')
    } else if (segment === 'root') {
      continue
    } else if (
      segment === 'name' &&
      (i === 0 || (path[i - 2] === 'flags' && typeof path[i - 1] === 'number'))
    ) {
      parts.push(parts.length === 0 ? 'Flag name' : 'flag name')
    } else {
      const label = LABELS[String(segment)] ?? String(segment)
      parts.push(parts.length === 0 ? capitalize(label) : label)
    }
  }
  return parts.join(' › ')
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
