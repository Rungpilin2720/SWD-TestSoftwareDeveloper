import type {
  ConditionNode,
  EditorValues,
  FlagFormValues,
  FlagType,
  GroupNode,
  MetadataItem,
  QueryNode,
  TargetingRule,
  VariationItem,
} from './types'

export function newId(): string {
  return crypto.randomUUID()
}

export function createCondition(
  overrides: Partial<ConditionNode> = {},
): ConditionNode {
  return {
    id: newId(),
    kind: 'condition',
    field: '',
    operator: 'eq',
    valueType: 'string',
    value: '',
    ...overrides,
  }
}

export function createGroup(overrides: Partial<GroupNode> = {}): GroupNode {
  return {
    id: newId(),
    kind: 'group',
    combinator: 'and',
    children: [],
    ...overrides,
  }
}

export function createVariation(
  overrides: Partial<VariationItem> = {},
): VariationItem {
  return { id: newId(), name: '', value: '', ...overrides }
}

export function createRule(
  overrides: Partial<TargetingRule> = {},
): TargetingRule {
  return {
    id: newId(),
    name: '',
    root: createGroup({ children: [createCondition()] }),
    variationId: '',
    percentage: '',
    ...overrides,
  }
}

/** Default value used when the flag type changes (or a variation is added). */
export function defaultVariationValue(type: FlagType, index: number): string {
  switch (type) {
    case 'boolean':
      return index === 0 ? 'true' : 'false'
    case 'number':
      return String(index)
    case 'json':
      return '{}'
    default:
      return ''
  }
}

/** Deep copy of a node/rule where every id is replaced (used to duplicate). */
export function cloneNodeWithNewIds<T extends QueryNode>(node: T): T {
  if (node.kind === 'group') {
    return {
      ...node,
      id: newId(),
      children: node.children.map((child) => cloneNodeWithNewIds(child)),
    }
  }
  return { ...node, id: newId() }
}

export function cloneRuleWithNewIds(rule: TargetingRule): TargetingRule {
  return { ...rule, id: newId(), root: cloneNodeWithNewIds(rule.root) }
}

export function createMetadata(
  overrides: Partial<MetadataItem> = {},
): MetadataItem {
  return { id: newId(), key: '', value: '', ...overrides }
}

/** Starting flag: reproduces the `expected.json` example of the assignment. */
export function createDefaultFlag(): FlagFormValues {
  const on = createVariation({ name: 'on', value: 'true' })
  const off = createVariation({ name: 'off', value: 'false' })

  return {
    id: newId(),
    name: 'my-new-feature',
    description: '',
    enabled: true,
    trackEvents: true,
    version: '',
    type: 'boolean',
    variations: [on, off],
    targeting: [
      createRule({
        root: createGroup({
          children: [
            createCondition({ field: 'group', operator: 'eq', value: 'beta' }),
          ],
        }),
        variationId: on.id,
        percentage: '50',
      }),
    ],
    defaultVariationId: off.id,
    metadata: [],
  }
}

/** A blank flag with the usual on / off pair, used by "Add another flag". */
export function createEmptyFlag(name = ''): FlagFormValues {
  const variations = [
    createVariation({ name: 'on', value: 'true' }),
    createVariation({ name: 'off', value: 'false' }),
  ]
  return {
    id: newId(),
    name,
    description: '',
    enabled: true,
    trackEvents: true,
    version: '',
    type: 'boolean',
    variations,
    targeting: [],
    defaultVariationId: variations[1].id,
    metadata: [],
  }
}

export function createDefaultValues(): EditorValues {
  return { flags: [createDefaultFlag()] }
}

export function createEmptyValues(): EditorValues {
  return { flags: [createEmptyFlag()] }
}
