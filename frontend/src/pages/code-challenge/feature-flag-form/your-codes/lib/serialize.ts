import { stringify } from 'yaml'

import type { FlagDocument } from './types'

export type OutputFormat = 'json' | 'yaml'

export const OUTPUT_FORMATS: Array<{ value: OutputFormat; label: string }> = [
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
]

export function serialize(
  document: FlagDocument,
  format: OutputFormat,
): string {
  return format === 'yaml'
    ? // version 1.1 quotes on / off / yes / no, which a 1.1 parser would read as booleans
      stringify(document, { indent: 2, lineWidth: 0, version: '1.1' })
    : JSON.stringify(document, null, 2)
}
