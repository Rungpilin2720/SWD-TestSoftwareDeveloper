import { useMemo } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { getBy, useStore } from '@tanstack/react-form'

import { variationColor } from '../lib/constants'
import type { FlagForm } from './use-flag-form'

/**
 * The editor addresses deeply nested, recursive paths such as
 * `targeting[0].root.children[2].children[1]`. TanStack Form types field names
 * with `DeepKeys<T>` / `DeepValue<T, K>`, which TypeScript cannot compute for a
 * recursive type ("excessively deep"). Instead of casting at every call site,
 * the few members the UI really uses are described here by hand (`LooseField`)
 * and `fieldOf` hands out `form.Field` with that loose signature. The rest of
 * the form (values, validation, submit) stays fully typed.
 */
export interface LooseField {
  state: {
    value: unknown
    meta: { isTouched: boolean; errors: unknown[] }
  }
  handleChange: (value: unknown) => void
  handleBlur: () => void
}

export type LooseFieldComponent = ComponentType<{
  name: string
  children: (field: LooseField) => ReactNode
}>

export function fieldOf(form: FlagForm): LooseFieldComponent {
  return form.Field as unknown as LooseFieldComponent
}

export interface ListItem {
  id: string
  kind?: string
}

/**
 * Subscribes to the *identity* of the items of an array field (their ids and
 * kinds), not to their content. The selector returns a string, so the
 * component only re-renders when an item is added, removed or moved, never
 * while the user types inside one of the items. Each item subscribes to its
 * own fields through `form.Field`.
 */
export function useListItems(form: FlagForm, path: string): ListItem[] {
  const key = useStore(form.store, (state) => {
    const list = getBy(state.values, path) as ListItem[] | undefined
    return (list ?? []).map((item) => `${item.id}:${item.kind ?? ''}`).join('|')
  })

  return useMemo(
    () =>
      key === ''
        ? []
        : key.split('|').map((entry) => {
            const [id, kind] = entry.split(':')
            return { id, kind: kind || undefined }
          }),
    [key],
  )
}

/**
 * The array helpers of FormApi are generic over `DeepKeysOfType<T, any[]>`,
 * which TypeScript cannot instantiate for a recursive type ("excessively
 * deep"). Only the four methods we need are described here, by hand.
 */
interface ArrayMutations {
  pushFieldValue: (path: string, item: unknown) => void
  removeFieldValue: (path: string, index: number) => Promise<void>
  moveFieldValues: (path: string, from: number, to: number) => void
  insertFieldValue: (
    path: string,
    index: number,
    item: unknown,
  ) => Promise<void>
}

/** Array mutations for a dynamic path. */
export function listOps<T>(form: FlagForm, path: string) {
  const api = form as unknown as ArrayMutations
  return {
    push: (item: T) => api.pushFieldValue(path, item),
    remove: (index: number) => api.removeFieldValue(path, index),
    move: (from: number, to: number) => api.moveFieldValues(path, from, to),
    insert: (index: number, item: T) => api.insertFieldValue(path, index, item),
  }
}

/** Writes a value for a dynamic path (event handlers only). */
export function setValue(form: FlagForm, path: string, value: unknown) {
  ;(
    form as unknown as { setFieldValue: (p: string, v: unknown) => void }
  ).setFieldValue(path, value)
}

/** Reads a value without subscribing (use in event handlers only). */
export function readValue<T>(form: FlagForm, path: string): T {
  return getBy(form.state.values, path) as T
}

export interface VariationOption {
  value: string
  label: string
  /** Tailwind background class of the variation's colour dot. */
  color: string
}

/**
 * Options for every "pick a variation" select of one flag. Subscribes to ids
 * and names only (as one stable JSON string), so renaming a variation updates
 * the selects while typing a variation *value* does not re-render them.
 */
export function useVariationOptions(
  form: FlagForm,
  flagIndex: number,
): VariationOption[] {
  const key = useStore(form.store, (state) =>
    JSON.stringify(
      (state.values.flags[flagIndex]?.variations ?? []).map((v) => [
        v.id,
        v.name.trim() || '(unnamed)',
      ]),
    ),
  )
  return useMemo(
    () =>
      (JSON.parse(key) as Array<[string, string]>).map(
        ([value, label], index) => ({
          value,
          label,
          color: variationColor(index),
        }),
      ),
    [key],
  )
}
