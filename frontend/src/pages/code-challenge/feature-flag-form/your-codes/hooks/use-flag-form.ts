import { useState } from 'react'
import { useForm } from '@tanstack/react-form'

import { createDefaultValues } from '../lib/factories'
import { toDocument } from '../lib/to-output'
import type { FlagDocument } from '../lib/types'
import { editorSchema } from '../schema/flag-schema'

/**
 * TanStack Form accepts anything that implements Standard Schema, i.e. the
 * `~standard` property. Passing only that property (instead of the Zod object)
 * keeps the recursive schema graph out of `form.options`, which the TanStack
 * devtools serialise with JSON.stringify (it would throw on the cycle).
 */
const flagValidator = { '~standard': editorSchema['~standard'] }

interface UseFlagFormOptions {
  onSave: (document: FlagDocument) => void
}

/**
 * Single source of truth for the editor.
 *
 * Validation runs through the Zod schema on every change (live feedback) and
 * again on submit. The schema is the only place that knows the rules, field
 * components only render the messages TanStack Form maps back to them.
 */
export function useFlagForm({ onSave }: UseFlagFormOptions) {
  // Created once. A fresh object (with fresh ids) on every render makes
  // TanStack Form re-sync the store each time, which loops forever.
  const [defaultValues] = useState(createDefaultValues)

  return useForm({
    defaultValues,
    validators: {
      onChange: flagValidator,
      onSubmit: flagValidator,
    },
    onSubmit: ({ value }) => onSave(toDocument(value)),
  })
}

export type FlagForm = ReturnType<typeof useFlagForm>
