import { describe, expect, it } from 'vitest'

import { formatIssuePath } from './format-issues'

describe('formatIssuePath', () => {
  it('names top level fields', () => {
    expect(formatIssuePath(['name'])).toBe('Flag name')
    expect(formatIssuePath(['flags', 1, 'name'])).toBe('Flag #2 › flag name')
    expect(formatIssuePath(['flags', 0, 'metadata', 2, 'key'])).toBe(
      'Flag #1 › Metadata #3 › key',
    )
    expect(formatIssuePath(['defaultVariationId'])).toBe('Default variation')
  })

  it('numbers variations and rules from 1', () => {
    expect(formatIssuePath(['variations', 1, 'name'])).toBe(
      'Variation #2 › name',
    )
    expect(formatIssuePath(['targeting', 0, 'percentage'])).toBe(
      'Rule #1 › percentage',
    )
  })

  it('follows nested groups', () => {
    expect(
      formatIssuePath([
        'targeting',
        2,
        'root',
        'children',
        1,
        'children',
        0,
        'value',
      ]),
    ).toBe('Rule #3 › item #2 › item #1 › value')
    expect(
      formatIssuePath(['targeting', 0, 'root', 'children', 0, 'children']),
    ).toBe('Rule #1 › item #1 › group')
  })
})
