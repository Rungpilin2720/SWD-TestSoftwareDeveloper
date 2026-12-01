import type { FlagType } from './types'

/** How deep groups may be nested inside a rule (root group = depth 0). */
export const MAX_GROUP_DEPTH = 4

/**
 * Window event the header dispatches to open the editor search. The header
 * does not own the form, so it asks the editor (which does) to open instead.
 */
export const OPEN_EDITOR_SEARCH_EVENT = 'feature-flag-editor:open-search'

export const FLAG_TYPES: Array<{ value: FlagType; label: string }> = [
  { value: 'boolean', label: 'Boolean' },
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'json', label: 'JSON' },
]

/**
 * Attributes offered as suggestions in the rule builder. Any attribute can be
 * typed, these are just shortcuts. `group` and `role` cover the
 * "Group & Role management" part of the assignment.
 */
export const ATTRIBUTE_SUGGESTIONS = [
  'group',
  'role',
  'key',
  'email',
  'country',
  'plan',
  'age',
  'anonymous',
] as const

/** Dot colours that tell variations apart (same idea as the GoFeatureFlag editor). */
const VARIATION_COLORS = [
  'bg-emerald-500',
  'bg-orange-500',
  'bg-sky-500',
  'bg-fuchsia-500',
  'bg-yellow-500',
  'bg-rose-500',
  'bg-teal-500',
  'bg-indigo-500',
] as const

export function variationColor(index: number): string {
  return VARIATION_COLORS[index % VARIATION_COLORS.length]
}
