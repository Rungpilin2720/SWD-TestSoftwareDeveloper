import { cloneRuleWithNewIds, createRule } from '../lib/factories'
import type { TargetingRule } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { listOps, readValue, useListItems } from '../hooks/use-form-list'
import { AddButton } from './add-button'
import { useFlagScope } from './flag-scope'
import { SectionCard } from './section-card'
import { SortableItem, SortableList } from './sortable'
import { TargetingRuleCard } from './targeting-rule-card'

export function TargetingSection({ form }: { form: FlagForm }) {
  const { path } = useFlagScope()
  const items = useListItems(form, path('targeting'))
  const ops = listOps<TargetingRule>(form, path('targeting'))

  function addRule() {
    const first = readValue<Array<{ id: string }>>(form, path('variations')).at(
      0,
    )
    ops.push(createRule({ variationId: first?.id ?? '' }))
  }

  function duplicateRule(index: number) {
    const rule = readValue<TargetingRule>(form, path(`targeting[${index}]`))
    void ops.insert(index + 1, cloneRuleWithNewIds(rule))
  }

  return (
    <SectionCard
      title="Target specific users"
      description="Rules are evaluated from top to bottom, the first match wins. Drag to reorder."
    >
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No targeting rules yet: everyone gets the default rule.
        </p>
      ) : (
        <SortableList ids={items.map((i) => i.id)} onMove={ops.move}>
          <div className="flex flex-col gap-4">
            {items.map((item, index) => (
              <SortableItem key={item.id} id={item.id}>
                {(handle) => (
                  <TargetingRuleCard
                    form={form}
                    index={index}
                    handle={handle}
                    onDuplicate={() => duplicateRule(index)}
                    onRemove={() => void ops.remove(index)}
                  />
                )}
              </SortableItem>
            ))}
          </div>
        </SortableList>
      )}
      <div className="mt-3">
        <AddButton label="Add rule" onClick={addRule}>
          Add Rule
        </AddButton>
      </div>
    </SectionCard>
  )
}
