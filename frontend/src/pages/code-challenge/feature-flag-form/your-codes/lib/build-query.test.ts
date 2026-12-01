import { describe, expect, it } from 'vitest'

import { buildQuery, groupDepth } from './build-query'
import { createCondition, createGroup } from './factories'

const cond = createCondition

describe('buildQuery', () => {
  it('returns an empty string for an empty group', () => {
    expect(buildQuery(createGroup())).toBe('')
  })

  it('renders a single condition', () => {
    const root = createGroup({
      children: [cond({ field: 'group', value: 'beta' })],
    })
    expect(buildQuery(root)).toBe("group == 'beta'")
  })

  it('joins siblings with the combinator', () => {
    const root = createGroup({
      combinator: 'or',
      children: [
        cond({ field: 'role', value: 'admin' }),
        cond({ field: 'role', operator: 'ne', value: 'guest' }),
      ],
    })
    expect(buildQuery(root)).toBe("role == 'admin' or role != 'guest'")
  })

  it('wraps nested groups in parentheses', () => {
    const root = createGroup({
      combinator: 'and',
      children: [
        cond({ field: 'country', value: 'TH' }),
        createGroup({
          combinator: 'or',
          children: [
            cond({ field: 'role', value: 'admin' }),
            cond({ field: 'group', value: 'beta' }),
          ],
        }),
      ],
    })
    expect(buildQuery(root)).toBe(
      "country == 'TH' and (role == 'admin' or group == 'beta')",
    )
  })

  it('supports several levels of nesting', () => {
    const root = createGroup({
      children: [
        createGroup({
          combinator: 'or',
          children: [
            cond({ field: 'a', value: '1', valueType: 'number' }),
            createGroup({
              children: [
                cond({ field: 'b', value: 'x' }),
                cond({ field: 'c', value: 'y' }),
              ],
            }),
          ],
        }),
      ],
    })
    expect(buildQuery(root)).toBe("(a == 1 or (b == 'x' and c == 'y'))")
    expect(groupDepth(root)).toBe(2)
  })

  it('does not wrap a nested group with a single item', () => {
    const root = createGroup({
      children: [
        cond({ field: 'x', value: '1', valueType: 'number' }),
        createGroup({ children: [cond({ field: 'y', value: 'z' })] }),
      ],
    })
    expect(buildQuery(root)).toBe("x == 1 and y == 'z'")
  })

  it('formats values by operator and type', () => {
    const q = (c: Parameters<typeof cond>[0]) =>
      buildQuery(createGroup({ children: [cond(c)] }))

    expect(q({ field: 'age', operator: 'ge', value: '18' })).toBe('age >= 18')
    expect(q({ field: 'on', valueType: 'boolean', value: 'true' })).toBe(
      'on == true',
    )
    expect(q({ field: 'email', operator: 'ew', value: '@a.com' })).toBe(
      "email ew '@a.com'",
    )
    expect(q({ field: 'role', operator: 'in', value: 'a, b ,c' })).toBe(
      "role in ['a', 'b', 'c']",
    )
    expect(
      q({ field: 'n', operator: 'in', valueType: 'number', value: '1,2' }),
    ).toBe('n in [1, 2]')
    expect(q({ field: 'email', operator: 'pr' })).toBe('email pr')
  })

  it('escapes quotes and backslashes in strings', () => {
    const root = createGroup({
      children: [cond({ field: 'name', value: "O'Neil\\" })],
    })
    expect(buildQuery(root)).toBe("name == 'O\\'Neil\\\\'")
  })

  it('skips incomplete conditions', () => {
    const root = createGroup({
      children: [cond({ field: '' }), cond({ field: 'a', value: '' })],
    })
    expect(buildQuery(root)).toBe('')
  })
})
