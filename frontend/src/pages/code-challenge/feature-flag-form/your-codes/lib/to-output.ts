import { buildQuery } from './build-query'
import type {
  EditorValues,
  FlagDocument,
  FlagFormValues,
  FlagOutput,
  FlagType,
} from './types'

export const UNNAMED_FLAG = 'untitled-flag'

/**
 * Lenient on purpose: the preview must keep updating while the form is still
 * invalid, so unparsable input is passed through as the raw text instead of
 * throwing. Strict checking is the job of the Zod schema.
 */
export function parseVariationValue(raw: string, type: FlagType): unknown {
  switch (type) {
    case 'boolean':
      return raw.trim() === 'true'
    case 'number': {
      const parsed = Number(raw)
      return raw.trim() !== '' && Number.isFinite(parsed) ? parsed : raw
    }
    case 'json':
      try {
        return JSON.parse(raw)
      } catch {
        return raw
      }
    default:
      return raw
  }
}

export function flagKey(flag: FlagFormValues): string {
  return flag.name.trim() || UNNAMED_FLAG
}

/** The body of one flag (what goes under its name). */
export function toFlagOutput(values: FlagFormValues): FlagOutput {
  const nameById = new Map(values.variations.map((v) => [v.id, v.name]))
  const variationName = (id: string) => nameById.get(id) ?? ''

  const flag: FlagOutput = {
    variations: Object.fromEntries(
      values.variations.map((v) => [
        v.name,
        parseVariationValue(v.value, values.type),
      ]),
    ),
    defaultRule: { variation: variationName(values.defaultVariationId) },
  }

  if (values.targeting.length > 0) {
    flag.targeting = values.targeting.map((rule) => {
      const query = buildQuery(rule.root)
      const percentage = rule.percentage.trim()
      return {
        ...(rule.name.trim() !== '' && { name: rule.name.trim() }),
        ...(query !== '' && { query }),
        ...(percentage !== '' &&
          Number.isFinite(Number(percentage)) && {
            percentage: Number(percentage),
          }),
        variation: variationName(rule.variationId),
      }
    })
  }

  // GoFeatureFlag defaults: tracking on, flag enabled. Only deviations are exported.
  if (!values.trackEvents) flag.trackEvents = false
  if (!values.enabled) flag.disable = true
  if (values.version.trim() !== '') flag.version = values.version.trim()

  const metadata: Record<string, string> = {}
  if (values.description.trim() !== '') {
    metadata.description = values.description.trim()
  }
  for (const item of values.metadata) {
    if (item.key.trim() !== '') metadata[item.key.trim()] = item.value
  }
  if (Object.keys(metadata).length > 0) flag.metadata = metadata

  return flag
}

/** The exported document: `{ flags: { [name]: flag } }`. */
export function toDocument(values: EditorValues): FlagDocument {
  return {
    flags: Object.fromEntries(
      values.flags.map((flag) => [flagKey(flag), toFlagOutput(flag)]),
    ),
  }
}
