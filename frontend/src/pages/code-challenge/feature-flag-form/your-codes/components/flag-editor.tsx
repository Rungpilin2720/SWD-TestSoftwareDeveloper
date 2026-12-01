import { useState } from 'react'
import { CircleCheck, RotateCcw, Save } from 'lucide-react'

import { Button } from '#/components/ui/button'

import { ATTRIBUTE_SUGGESTIONS } from '../lib/constants'
import { createEmptyFlag, createEmptyValues } from '../lib/factories'
import { toDocument } from '../lib/to-output'
import type { FlagFormValues } from '../lib/types'
import { useFlagForm } from '../hooks/use-flag-form'
import { listOps, useListItems } from '../hooks/use-form-list'
import { AddButton } from './add-button'
import { EditorSearch } from './editor-search'
import { FlagCard } from './flag-card'
import { JsonPreview } from './json-preview'
import { ATTRIBUTE_LIST_ID } from './query-condition'

export function FlagEditor() {
  // JSON of the last successful save; the banner hides itself once the form
  // no longer matches it, so it never claims something that is not true.
  const [savedJson, setSavedJson] = useState<string | null>(null)

  const form = useFlagForm({
    onSave: (document) => setSavedJson(JSON.stringify(document)),
  })
  const flags = useListItems(form, 'flags')
  const flagOps = listOps<FlagFormValues>(form, 'flags')

  function addFlag() {
    flagOps.push(createEmptyFlag(`my-new-flag-${flags.length + 1}`))
  }

  function clearForm() {
    form.reset(createEmptyValues())
    setSavedJson(null)
  }

  return (
    <>
      <EditorSearch form={form} />
      <form
        noValidate
        className="grid items-start gap-5 xl:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <datalist id={ATTRIBUTE_LIST_ID}>
          {ATTRIBUTE_SUGGESTIONS.map((attribute) => (
            <option key={attribute} value={attribute} />
          ))}
        </datalist>

        <div className="flex min-w-0 flex-col gap-5">
          {flags.map((flag, index) => (
            <FlagCard
              key={flag.id}
              form={form}
              index={index}
              onRemove={
                flags.length > 1 ? () => void flagOps.remove(index) : undefined
              }
            />
          ))}
          <div>
            <AddButton label="Add another flag" onClick={addFlag}>
              Add another flag
            </AddButton>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4">
          <JsonPreview form={form} />

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">
              <Save /> Save
            </Button>
            <Button type="button" variant="outline" onClick={clearForm}>
              <RotateCcw /> Start from scratch
            </Button>
            <form.Subscribe
              selector={(state) => JSON.stringify(toDocument(state.values))}
            >
              {(currentJson) =>
                savedJson !== null && savedJson === currentJson ? (
                  <p
                    role="status"
                    className="inline-flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400"
                  >
                    <CircleCheck className="size-4" /> Saved: the flags are
                    valid.
                  </p>
                ) : null
              }
            </form.Subscribe>
            <form.Subscribe selector={(state) => state.submissionAttempts}>
              {(attempts) => (
                <form.Subscribe selector={(state) => state.isValid}>
                  {(isValid) =>
                    attempts > 0 && !isValid ? (
                      <p role="alert" className="text-sm text-destructive">
                        Please fix the highlighted fields.
                      </p>
                    ) : null
                  }
                </form.Subscribe>
              )}
            </form.Subscribe>
          </div>
        </div>
      </form>
    </>
  )
}
