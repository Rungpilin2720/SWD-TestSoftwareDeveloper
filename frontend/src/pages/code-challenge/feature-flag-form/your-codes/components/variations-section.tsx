import { Trash2 } from 'lucide-react'
import { useStore } from '@tanstack/react-form'

import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

import { variationColor } from '../lib/constants'
import { createVariation, defaultVariationValue } from '../lib/factories'
import type { FlagType, VariationItem } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import {
  listOps,
  readValue,
  setValue,
  useListItems,
} from '../hooks/use-form-list'
import { AddButton } from './add-button'
import { useFlagScope } from './flag-scope'
import { SectionCard } from './section-card'
import { SelectField, TextAreaField, TextField } from './form-fields'
import { SortableItem, SortableList } from './sortable'

const BOOLEAN_OPTIONS = [
  { value: 'true', label: 'true' },
  { value: 'false', label: 'false' },
]

function VariationValueField({ form, path }: { form: FlagForm; path: string }) {
  const { index } = useFlagScope()
  const type = useStore(form.store, (s) => s.values.flags[index]?.type)
  const name = `${path}.value`

  if (type === 'boolean') {
    return (
      <SelectField
        form={form}
        name={name}
        label="Flag Value"
        options={BOOLEAN_OPTIONS}
      />
    )
  }
  if (type === 'json') {
    return (
      <TextAreaField
        form={form}
        name={name}
        label="Flag Value"
        rows={2}
        spellCheck={false}
        placeholder='{ "key": "value" }'
        className="font-mono"
      />
    )
  }
  return (
    <TextField
      form={form}
      name={name}
      label="Flag Value"
      placeholder={type === 'number' ? '0' : 'value'}
      inputMode={type === 'number' ? 'decimal' : undefined}
      spellCheck={false}
    />
  )
}

export function VariationsSection({ form }: { form: FlagForm }) {
  const { path } = useFlagScope()
  const items = useListItems(form, path('variations'))
  const ops = listOps<VariationItem>(form, path('variations'))

  function addVariation() {
    const type = readValue<FlagType>(form, path('type'))
    const index = items.length
    ops.push(
      createVariation({
        name: `variation-${index + 1}`,
        value: defaultVariationValue(type, index),
      }),
    )
  }

  function removeVariation(index: number) {
    const id = items[index].id
    // Rules pointing at the removed variation are reset instead of dangling.
    readValue<Array<{ variationId: string }>>(form, path('targeting')).forEach(
      (rule, ruleIndex) => {
        if (rule.variationId === id) {
          setValue(form, path(`targeting[${ruleIndex}].variationId`), '')
        }
      },
    )
    if (readValue<string>(form, path('defaultVariationId')) === id) {
      setValue(form, path('defaultVariationId'), '')
    }
    void ops.remove(index)
  }

  return (
    <SectionCard
      title="Variations"
      description="The values this flag can return. Drag to reorder."
    >
      <SortableList ids={items.map((i) => i.id)} onMove={ops.move}>
        <div className="flex flex-col gap-3">
          {items.map((item, index) => (
            <SortableItem key={item.id} id={item.id}>
              {(handle) => (
                <div className="flex items-start gap-2 rounded-lg border border-border bg-background p-2">
                  <div className="pt-0.5">{handle}</div>
                  <span
                    aria-hidden
                    className={cn(
                      'mt-3 size-2.5 shrink-0 rounded-full',
                      variationColor(index),
                    )}
                  />
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <TextField
                      form={form}
                      name={path(`variations[${index}].name`)}
                      label="Name"
                      placeholder="Name (e.g. on)"
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <VariationValueField
                      form={form}
                      path={path(`variations[${index}]`)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove variation ${index + 1}`}
                    disabled={items.length <= 1}
                    onClick={() => removeVariation(index)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
            </SortableItem>
          ))}
        </div>
      </SortableList>
      <div className="mt-3">
        <AddButton label="Add variation" onClick={addVariation} />
      </div>
    </SectionCard>
  )
}
