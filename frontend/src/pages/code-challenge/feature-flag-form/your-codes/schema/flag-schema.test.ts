import { describe, expect, it } from 'vitest'

import {
  createCondition,
  createDefaultFlag,
  createEmptyFlag,
  createGroup,
  createMetadata,
  createRule,
} from '../lib/factories'
import type { EditorValues, FlagFormValues } from '../lib/types'
import { editorSchema, flagSchema } from './flag-schema'

/** Returns "path: message" for every issue, for compact assertions. */
function issues(values: FlagFormValues): string[] {
  const result = flagSchema.safeParse(values)
  if (result.success) return []
  return result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
}

describe('flagSchema', () => {
  it('accepts the default form', () => {
    expect(issues(createDefaultFlag())).toEqual([])
  })

  it('requires a flag name', () => {
    const values = createDefaultFlag()
    values.name = '   '
    expect(issues(values)).toContain('name: Flag name is required')
  })

  it('rejects names with spaces', () => {
    const values = createDefaultFlag()
    values.name = 'my flag'
    expect(issues(values)[0]).toMatch(/^name: Use only letters/)
  })

  it('requires unique, non-empty variation names', () => {
    const values = createDefaultFlag()
    values.variations[1].name = 'on'
    expect(issues(values)).toContain(
      'variations.1.name: Variation name "on" is already used',
    )
    values.variations[1].name = ''
    expect(issues(values)).toContain(
      'variations.1.name: Variation name is required',
    )
  })

  it('validates variation values against the flag type', () => {
    const values = createDefaultFlag()
    values.type = 'number'
    expect(issues(values)).toEqual([
      'variations.0.value: Value must be a number',
      'variations.1.value: Value must be a number',
    ])
    values.type = 'json'
    values.variations[0].value = '{bad'
    expect(issues(values)).toContain(
      'variations.0.value: Value must be valid JSON',
    )
  })

  it('requires rules to point at an existing variation', () => {
    const values = createDefaultFlag()
    values.targeting[0].variationId = 'missing'
    values.defaultVariationId = 'missing'
    expect(issues(values)).toEqual([
      'targeting.0.variationId: Select a variation',
      'defaultVariationId: Select a default variation',
    ])
  })

  it('validates percentage range', () => {
    const values = createDefaultFlag()
    values.targeting[0].percentage = '101'
    expect(issues(values)[0]).toMatch(/^targeting\.0\.percentage: /)
    values.targeting[0].percentage = ''
    expect(issues(values)).toEqual([])
  })

  it('reports errors deep inside nested groups with a precise path', () => {
    const values = createDefaultFlag()
    values.targeting[0].root = createGroup({
      children: [
        createCondition({ field: 'a', value: 'x' }),
        createGroup({
          combinator: 'or',
          children: [
            createCondition({ field: 'role', value: 'admin' }),
            createGroup({
              children: [createCondition({ field: '', value: '' })],
            }),
          ],
        }),
      ],
    })
    expect(issues(values)).toEqual([
      'targeting.0.root.children.1.children.1.children.0.field: Attribute is required',
      'targeting.0.root.children.1.children.1.children.0.value: Value is required',
    ])
  })

  it('does not allow empty nested groups but allows an empty root', () => {
    const values = createDefaultFlag()
    values.targeting[0].root = createGroup()
    expect(issues(values)).toEqual([])

    values.targeting[0].root = createGroup({ children: [createGroup()] })
    expect(issues(values)).toEqual([
      'targeting.0.root.children.0.children: A group needs at least one item',
    ])
  })

  it('validates operator specific values', () => {
    const values = createDefaultFlag()
    values.targeting[0].root = createGroup({
      children: [
        createCondition({ field: 'age', operator: 'gt', value: 'abc' }),
        createCondition({ field: 'role', operator: 'in', value: ' , ' }),
        createCondition({ field: 'email', operator: 'pr', value: '' }),
      ],
    })
    expect(issues(values)).toEqual([
      'targeting.0.root.children.0.value: Value must be a number',
      'targeting.0.root.children.1.value: Enter at least one value (separate values with commas)',
    ])
  })

  it('limits nesting depth', () => {
    const values = createDefaultFlag()
    let node = createGroup({
      children: [createCondition({ field: 'a', value: 'b' })],
    })
    for (let i = 0; i < 5; i++) node = createGroup({ children: [node] })
    values.targeting = [
      createRule({ root: node, variationId: values.variations[0].id }),
    ]
    expect(issues(values)[0]).toMatch(
      /^targeting\.0\.root: Groups can be nested/,
    )
  })

  it('requires at least one variation', () => {
    const values = createDefaultFlag()
    values.variations = []
    values.targeting = []
    expect(issues(values)).toContain('variations: Add at least one variation')
  })

  it('validates metadata keys', () => {
    const values = createDefaultFlag()
    values.metadata = [
      createMetadata({ key: '', value: 'x' }),
      createMetadata({ key: 'team', value: 'a' }),
      createMetadata({ key: 'team', value: 'b' }),
    ]
    expect(issues(values)).toEqual([
      'metadata.0.key: Key is required',
      'metadata.2.key: Key "team" is already used',
    ])
  })

  it('accepts a blank metadata row that was just added', () => {
    const values = createDefaultFlag()
    values.metadata = [createMetadata()]
    expect(issues(values)).toEqual([])
  })

  it('does not let metadata override the description', () => {
    const values = createDefaultFlag()
    values.description = 'Beta rollout'
    values.metadata = [createMetadata({ key: 'description', value: 'x' })]
    expect(issues(values)).toEqual([
      'metadata.0.key: Already set by the Description field',
    ])
  })
})

describe('editorSchema', () => {
  const editor = (...flags: FlagFormValues[]): EditorValues => ({ flags })

  it('accepts several valid flags', () => {
    const second = createEmptyFlag('another-flag')
    expect(
      editorSchema.safeParse(editor(createDefaultFlag(), second)).success,
    ).toBe(true)
  })

  it('requires at least one flag', () => {
    const result = editorSchema.safeParse(editor())
    expect(result.success).toBe(false)
  })

  it('requires unique flag names', () => {
    const result = editorSchema.safeParse(
      editor(createDefaultFlag(), createEmptyFlag('my-new-feature')),
    )
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(
        result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      ).toEqual(['flags.1.name: Flag name "my-new-feature" is already used'])
    }
  })

  it('prefixes nested errors with the flag index', () => {
    const second = createEmptyFlag('')
    const result = editorSchema.safeParse(editor(createDefaultFlag(), second))
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['flags', 1, 'name'])
    }
  })
})
