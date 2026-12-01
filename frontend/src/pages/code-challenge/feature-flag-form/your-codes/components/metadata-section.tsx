import { Trash2 } from 'lucide-react'

import { Button } from '#/components/ui/button'

import { createMetadata } from '../lib/factories'
import type { MetadataItem } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { listOps, useListItems } from '../hooks/use-form-list'
import { AddButton } from './add-button'
import { useFlagScope } from './flag-scope'
import { SectionCard } from './section-card'
import { TextField } from './form-fields'
import { SortableItem, SortableList } from './sortable'

/** Free-form key / value pairs exported under `metadata`. */
export function MetadataSection({ form }: { form: FlagForm }) {
  const { path } = useFlagScope()
  const listPath = path('metadata')
  const items = useListItems(form, listPath)
  const ops = listOps<MetadataItem>(form, listPath)

  return (
    <SectionCard
      title="Metadata"
      description="Add extra information to your flag."
    >
      {items.length === 0 ? (
        <span className="sr-only">No metadata yet.</span>
      ) : (
        <SortableList ids={items.map((i) => i.id)} onMove={ops.move}>
          <div className="flex flex-col gap-3">
            {items.map((item, index) => (
              <SortableItem key={item.id} id={item.id}>
                {(handle) => (
                  <div className="flex items-start gap-2">
                    <div className="pt-0.5">{handle}</div>
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                      <TextField
                        form={form}
                        name={`${listPath}[${index}].key`}
                        label="Metadata key"
                        hideLabel
                        placeholder="Key (e.g. team)"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <TextField
                        form={form}
                        name={`${listPath}[${index}].value`}
                        label="Metadata value"
                        hideLabel
                        placeholder="Value"
                        autoComplete="off"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove metadata ${index + 1}`}
                      onClick={() => void ops.remove(index)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </SortableItem>
            ))}
          </div>
        </SortableList>
      )}
      <div className="mt-3">
        <AddButton
          label="Add metadata"
          onClick={() => ops.push(createMetadata())}
        >
          Add new metadata to your flag
        </AddButton>
      </div>
    </SectionCard>
  )
}
