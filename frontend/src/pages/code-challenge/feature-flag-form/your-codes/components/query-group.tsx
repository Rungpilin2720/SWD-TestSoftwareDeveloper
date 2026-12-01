import type { ReactNode } from 'react'
import { FolderPlus, ListPlus, Trash2 } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'

import { MAX_GROUP_DEPTH } from '../lib/constants'
import { createCondition, createGroup } from '../lib/factories'
import type { Combinator, QueryNode } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { fieldOf, listOps, useListItems } from '../hooks/use-form-list'
import { QueryCondition } from './query-condition'
import { SortableItem, SortableList } from './sortable'

// One accent colour per nesting level so deep trees stay readable.
const DEPTH_ACCENTS = [
  'border-l-blue-500',
  'border-l-emerald-500',
  'border-l-amber-500',
  'border-l-purple-500',
  'border-l-rose-500',
]

const COMBINATORS: Array<{ value: Combinator; label: string; hint: string }> = [
  { value: 'and', label: 'ALL', hint: 'Every item must match (AND)' },
  { value: 'or', label: 'ANY', hint: 'At least one item must match (OR)' },
]

interface QueryGroupProps {
  form: FlagForm
  /** Path of this group, e.g. `targeting[0].root` or `...children[2]`. */
  path: string
  /** 0 for the root group of a rule. */
  depth: number
  /** Drag handle (nested groups only). */
  handle?: ReactNode
  /** Remove button handler (nested groups only). */
  onRemove?: () => void
}

/**
 * Recursive component: a group renders its children, and a child can itself be
 * a group. Each level only subscribes to the identity of its own children, so
 * editing a condition re-renders that one row.
 */
export function QueryGroup({
  form,
  path,
  depth,
  handle,
  onRemove,
}: QueryGroupProps) {
  const Field = fieldOf(form)
  const childrenPath = `${path}.children`
  const items = useListItems(form, childrenPath)
  const ops = listOps<QueryNode>(form, childrenPath)
  const isRoot = depth === 0
  const canNest = depth < MAX_GROUP_DEPTH

  return (
    <div
      className={cn(
        'rounded-lg border border-border border-l-4 bg-background/60 p-3',
        DEPTH_ACCENTS[depth % DEPTH_ACCENTS.length],
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {handle}
        <span className="text-sm text-muted-foreground">Match</span>
        <Field name={`${path}.combinator`}>
          {(field) => (
            <div
              role="radiogroup"
              aria-label="How the items of this group are combined"
              className="inline-flex rounded-lg border border-border p-0.5"
            >
              {COMBINATORS.map((option) => {
                const active = field.state.value === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    title={option.hint}
                    onClick={() => field.handleChange(option.value)}
                    className={cn(
                      'rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          )}
        </Field>
        <span className="text-sm text-muted-foreground">of the following</span>

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => ops.push(createCondition())}
          >
            <ListPlus /> Condition
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={!canNest}
            title={
              canNest
                ? 'Add a nested group'
                : `Groups can be nested ${MAX_GROUP_DEPTH} levels deep`
            }
            onClick={() =>
              ops.push(createGroup({ children: [createCondition()] }))
            }
          >
            <FolderPlus /> Group
          </Button>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove group"
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <p
          className={cn(
            'rounded-md border border-dashed px-3 py-2 text-sm',
            isRoot
              ? 'border-border text-muted-foreground'
              : 'border-destructive/50 text-destructive',
          )}
        >
          {isRoot
            ? 'No conditions: this rule applies to everyone. Add a condition to narrow it down.'
            : 'This group is empty. Add a condition or group, or remove it.'}
        </p>
      ) : (
        <SortableList ids={items.map((i) => i.id)} onMove={ops.move}>
          <div className="flex flex-col gap-3">
            {items.map((item, index) => {
              const itemPath = `${childrenPath}[${index}]`
              return (
                <SortableItem key={item.id} id={item.id}>
                  {(itemHandle) =>
                    item.kind === 'group' ? (
                      <QueryGroup
                        form={form}
                        path={itemPath}
                        depth={depth + 1}
                        handle={itemHandle}
                        onRemove={() => void ops.remove(index)}
                      />
                    ) : (
                      <QueryCondition
                        form={form}
                        path={itemPath}
                        handle={itemHandle}
                        onRemove={() => void ops.remove(index)}
                      />
                    )
                  }
                </SortableItem>
              )
            })}
          </div>
        </SortableList>
      )}
    </div>
  )
}
