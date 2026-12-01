import { describe, expect, it } from 'vitest'

import {
  createDefaultFlag,
  createDefaultValues,
  createEmptyFlag,
  createMetadata,
} from './factories'
import { serialize } from './serialize'
import { toDocument, toFlagOutput } from './to-output'

describe('toDocument', () => {
  it('matches the expected.json of the assignment for the default form', () => {
    expect(toDocument(createDefaultValues())).toEqual({
      flags: {
        'my-new-feature': {
          variations: { on: true, off: false },
          targeting: [
            { query: "group == 'beta'", percentage: 50, variation: 'on' },
          ],
          defaultRule: { variation: 'off' },
        },
      },
    })
  })

  it('omits empty optional parts', () => {
    const values = createEmptyFlag('flag')
    expect(toDocument({ flags: [values] })).toEqual({
      flags: {
        flag: {
          variations: { on: true, off: false },
          defaultRule: { variation: 'off' },
        },
      },
    })
  })

  it('maps enabled / description to disable / metadata', () => {
    const values = createDefaultFlag()
    values.enabled = false
    values.description = '  Beta rollout  '
    const flag = toFlagOutput(values)
    expect(flag.disable).toBe(true)
    expect(flag.metadata).toEqual({ description: 'Beta rollout' })
  })

  it('references variations by name even after they are renamed', () => {
    const values = createDefaultFlag()
    values.variations[0].name = 'enabled'
    const flag = toFlagOutput(values)
    expect(flag.targeting?.[0].variation).toBe('enabled')
    expect(Object.keys(flag.variations)).toEqual(['enabled', 'off'])
  })

  it('parses variation values by flag type', () => {
    const values = createEmptyFlag('f')
    values.type = 'json'
    values.variations[0].value = '{"a":1}'
    values.variations[1].value = '[1,2]'
    expect(toFlagOutput(values).variations).toEqual({
      on: { a: 1 },
      off: [1, 2],
    })

    values.type = 'number'
    values.variations[0].value = '12.5'
    values.variations[1].value = 'oops'
    expect(toFlagOutput(values).variations).toEqual({
      on: 12.5,
      off: 'oops', // lenient: the schema reports the error, the preview keeps working
    })
  })

  it('does not throw for an empty flag name', () => {
    expect(
      Object.keys(toDocument({ flags: [createEmptyFlag()] }).flags),
    ).toEqual(['untitled-flag'])
  })

  it('exports trackEvents / version only when they differ from the defaults', () => {
    const values = createDefaultFlag()
    expect(toFlagOutput(values)).not.toHaveProperty('trackEvents')
    expect(toFlagOutput(values)).not.toHaveProperty('version')

    values.trackEvents = false
    values.version = ' 1.2.0 '
    expect(toFlagOutput(values)).toMatchObject({
      trackEvents: false,
      version: '1.2.0',
    })
  })

  it('merges the description and custom metadata', () => {
    const values = createDefaultFlag()
    values.description = 'Beta rollout'
    values.metadata = [
      createMetadata({ key: 'team', value: 'growth' }),
      createMetadata({ key: '  ', value: 'ignored' }),
    ]
    expect(toFlagOutput(values).metadata).toEqual({
      description: 'Beta rollout',
      team: 'growth',
    })
  })

  it('exports several flags in one document', () => {
    const document = toDocument({
      flags: [createDefaultFlag(), createEmptyFlag('second-flag')],
    })
    expect(Object.keys(document.flags)).toEqual([
      'my-new-feature',
      'second-flag',
    ])
  })
})

describe('serialize', () => {
  it('writes the same document as JSON or YAML', () => {
    const document = toDocument(createDefaultValues())
    expect(JSON.parse(serialize(document, 'json'))).toEqual(document)
    expect(serialize(document, 'yaml')).toBe(
      [
        'flags:',
        '  my-new-feature:',
        '    variations:',
        '      "on": true',
        '      "off": false',
        '    defaultRule:',
        '      variation: "off"',
        '    targeting:',
        "      - query: group == 'beta'",
        '        percentage: 50',
        '        variation: "on"',
        '',
      ].join('\n'),
    )
  })
})
