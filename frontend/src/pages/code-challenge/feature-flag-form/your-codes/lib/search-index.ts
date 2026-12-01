import type { EditorValues, QueryNode } from './types'

/** How many results the search dialog shows at once. */
export const MAX_SEARCH_RESULTS = 50

/**
 * One searchable piece of text in the editor.
 *
 * `name` is the field path the input was registered with, so the matching
 * input is `#field-${name}` in the DOM (see `form-fields.tsx`).
 */
export interface SearchEntry {
  name: string
  /** Where the text lives, e.g. `Flag 1 › Variations › Name`. */
  location: string
  value: string
}

function collectConditions(
  node: QueryNode,
  path: string,
  location: string,
  out: SearchEntry[],
) {
  if (node.kind === 'condition') {
    out.push({
      name: `${path}.field`,
      location: `${location} › Attribute`,
      value: node.field,
    })
    out.push({
      name: `${path}.value`,
      location: `${location} › Value`,
      value: node.value,
    })
    return
  }
  node.children.forEach((child, index) =>
    collectConditions(child, `${path}.children[${index}]`, location, out),
  )
}

/**
 * Flattens the editor values into the list of texts a user can search for:
 * flag name and description, variation names and values, rule names, the
 * percentage, every condition of every rule, and metadata keys and values.
 *
 * Dropdowns (variation picker, operators, value types, booleans) are not
 * indexed; they hold ids or fixed option labels, not text the user typed.
 */
export function buildSearchIndex(values: EditorValues): SearchEntry[] {
  const out: SearchEntry[] = []

  values.flags.forEach((flag, flagIndex) => {
    const base = `flags[${flagIndex}]`
    const flagLabel = `Flag ${flagIndex + 1}`

    out.push({
      name: `${base}.name`,
      location: `${flagLabel} › Flag name`,
      value: flag.name,
    })
    out.push({
      name: `${base}.description`,
      location: `${flagLabel} › Description`,
      value: flag.description,
    })

    flag.variations.forEach((variation, index) => {
      const location = `${flagLabel} › Variations`
      out.push({
        name: `${base}.variations[${index}].name`,
        location: `${location} › Name`,
        value: variation.name,
      })
      // Boolean values are a fixed select, nothing for the user to search.
      if (flag.type !== 'boolean') {
        out.push({
          name: `${base}.variations[${index}].value`,
          location: `${location} › Value`,
          value: variation.value,
        })
      }
    })

    flag.targeting.forEach((rule, index) => {
      const location = `${flagLabel} › Rule ${index + 1}`
      const rulePath = `${base}.targeting[${index}]`
      out.push({
        name: `${rulePath}.name`,
        location: `${location} › Rule name`,
        value: rule.name,
      })
      out.push({
        name: `${rulePath}.percentage`,
        location: `${location} › Percentage`,
        value: rule.percentage,
      })
      collectConditions(rule.root, `${rulePath}.root`, `${location} › If`, out)
    })

    flag.metadata.forEach((item, index) => {
      const location = `${flagLabel} › Metadata`
      out.push({
        name: `${base}.metadata[${index}].key`,
        location: `${location} › Key`,
        value: item.key,
      })
      out.push({
        name: `${base}.metadata[${index}].value`,
        location: `${location} › Value`,
        value: item.value,
      })
    })
  })

  // Empty fields cannot match a non-empty query; dropping them keeps the index small.
  return out.filter((entry) => entry.value.trim() !== '')
}

/**
 * Case-insensitive "contains" search over the indexed values. An empty (or
 * blank) query matches nothing, so the dialog can show its hint instead.
 */
export function searchEntries(
  entries: SearchEntry[],
  query: string,
  limit = MAX_SEARCH_RESULTS,
): SearchEntry[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  const matches: SearchEntry[] = []
  for (const entry of entries) {
    if (entry.value.toLowerCase().includes(needle)) {
      matches.push(entry)
      if (matches.length === limit) break
    }
  }
  return matches
}
