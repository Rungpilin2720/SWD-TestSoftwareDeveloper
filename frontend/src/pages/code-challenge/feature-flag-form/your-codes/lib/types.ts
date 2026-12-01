/**
 * Form-state types.
 *
 * These describe what the *editor* edits (UI friendly: ids for stable React
 * keys / drag & drop, everything typed in as strings). The JSON that is shown
 * in the preview is derived from them by `toOutput` (see ./to-output.ts).
 */

export type FlagType = 'boolean' | 'string' | 'number' | 'json'
export type ValueType = 'string' | 'number' | 'boolean'
export type Combinator = 'and' | 'or'

export type OperatorKey =
  | 'eq'
  | 'ne'
  | 'lt'
  | 'le'
  | 'gt'
  | 'ge'
  | 'co'
  | 'sw'
  | 'ew'
  | 'in'
  | 'pr'

export interface ConditionNode {
  id: string
  kind: 'condition'
  field: string
  operator: OperatorKey
  valueType: ValueType
  value: string
}

export interface GroupNode {
  id: string
  kind: 'group'
  combinator: Combinator
  children: QueryNode[]
}

export type QueryNode = ConditionNode | GroupNode

export interface VariationItem {
  id: string
  name: string
  /** Always kept as the raw text the user typed, parsed according to FlagType. */
  value: string
}

export interface TargetingRule {
  id: string
  name: string
  /** Root group of the (recursive) query. */
  root: GroupNode
  /** References a variation by id so renaming a variation never breaks a rule. */
  variationId: string
  /** '' means "not set". */
  percentage: string
}

export interface MetadataItem {
  id: string
  key: string
  value: string
}

/** One feature flag. */
export interface FlagFormValues {
  id: string
  name: string
  description: string
  enabled: boolean
  /** GoFeatureFlag tracks events by default; only `false` is exported. */
  trackEvents: boolean
  version: string
  type: FlagType
  variations: VariationItem[]
  targeting: TargetingRule[]
  defaultVariationId: string
  metadata: MetadataItem[]
}

/** The whole editor: one or more flags (the "Add another flag" button). */
export interface EditorValues {
  flags: FlagFormValues[]
}

/** Shape of the generated JSON (see `expected.json` in the assignment). */
export interface FlagOutput {
  variations: Record<string, unknown>
  targeting?: Array<{
    name?: string
    query?: string
    percentage?: number
    variation: string
  }>
  defaultRule: { variation: string }
  trackEvents?: false
  disable?: true
  version?: string
  metadata?: Record<string, string>
}

export interface FlagDocument {
  flags: Record<string, FlagOutput>
}
