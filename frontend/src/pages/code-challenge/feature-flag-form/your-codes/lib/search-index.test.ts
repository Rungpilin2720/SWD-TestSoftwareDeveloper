import { describe, expect, it } from 'vitest'

import {
  createCondition,
  createDefaultValues,
  createGroup,
  createMetadata,
  createRule,
  createVariation,
} from './factories'
import { buildSearchIndex, searchEntries } from './search-index'

describe('buildSearchIndex', () => {
  it('indexes the flag name, description, variations and rules of the default flag', () => {
    const entries = buildSearchIndex(createDefaultValues())
    const names = entries.map((entry) => entry.name)

    expect(names).toContain('flags[0].name')
    expect(names).toContain('flags[0].variations[0].name')
    expect(names).toContain('flags[0].targeting[0].root.children[0].value')
  })

  it('points each entry at the field path it was registered with', () => {
    const values = createDefaultValues()
    values.flags[0].name = 'checkout-v2'

    const entry = buildSearchIndex(values).find(
      (e) => e.value === 'checkout-v2',
    )

    expect(entry).toEqual({
      name: 'flags[0].name',
      location: 'Flag 1 › Flag name',
      value: 'checkout-v2',
    })
  })

  it('numbers the flags and rules in the location', () => {
    const values = createDefaultValues()
    values.flags.push({
      ...values.flags[0],
      name: 'second-flag',
      metadata: [createMetadata({ key: 'owner', value: 'payments' })],
    })

    const entries = buildSearchIndex(values)

    expect(entries.find((e) => e.value === 'second-flag')?.location).toBe(
      'Flag 2 › Flag name',
    )
    expect(entries.find((e) => e.value === 'payments')).toEqual({
      name: 'flags[1].metadata[0].value',
      location: 'Flag 2 › Metadata › Value',
      value: 'payments',
    })
  })

  it('indexes nested condition values inside groups', () => {
    const values = createDefaultValues()
    values.flags[0].targeting = [
      createRule({
        variationId: values.flags[0].variations[0].id,
        root: createGroup({
          children: [
            createCondition({ field: 'role', value: 'admin' }),
            createGroup({
              combinator: 'or',
              children: [createCondition({ field: 'country', value: 'TH' })],
            }),
          ],
        }),
      }),
    ]

    const entries = buildSearchIndex(values)

    expect(entries.find((e) => e.value === 'TH')).toEqual({
      name: 'flags[0].targeting[0].root.children[1].children[0].value',
      location: 'Flag 1 › Rule 1 › If › Value',
      value: 'TH',
    })
  })

  it('skips boolean variation values because they are a fixed select', () => {
    const values = createDefaultValues()
    values.flags[0].type = 'boolean'
    values.flags[0].variations = [
      createVariation({ name: 'on', value: 'true' }),
    ]

    const names = buildSearchIndex(values).map((entry) => entry.name)

    expect(names).toContain('flags[0].variations[0].name')
    expect(names).not.toContain('flags[0].variations[0].value')
  })

  it('leaves out empty fields', () => {
    const entries = buildSearchIndex(createDefaultValues())

    expect(entries.every((entry) => entry.value.trim() !== '')).toBe(true)
  })
})

describe('searchEntries', () => {
  const entries = buildSearchIndex({
    flags: [
      {
        ...createDefaultValues().flags[0],
        name: 'New-Checkout',
        description: 'Shows the checkout redesign',
      },
    ],
  })

  it('matches case-insensitively on any part of the value', () => {
    expect(searchEntries(entries, 'checkout').map((e) => e.name)).toEqual([
      'flags[0].name',
      'flags[0].description',
    ])
    expect(searchEntries(entries, 'NEW-CHE')[0]?.value).toBe('New-Checkout')
  })

  it('ignores surrounding whitespace in the query', () => {
    expect(searchEntries(entries, '   redesign  ')).toHaveLength(1)
  })

  it('returns nothing for an empty or blank query', () => {
    expect(searchEntries(entries, '')).toEqual([])
    expect(searchEntries(entries, '   ')).toEqual([])
  })

  it('returns nothing when no value matches', () => {
    expect(searchEntries(entries, 'does-not-exist')).toEqual([])
  })

  it('stops at the limit', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      name: `f${i}`,
      location: 'x',
      value: `match ${i}`,
    }))
    expect(searchEntries(many, 'match', 3)).toHaveLength(3)
  })
})
