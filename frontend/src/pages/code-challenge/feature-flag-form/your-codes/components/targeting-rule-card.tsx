import type { ReactNode } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { getBy, useStore } from '@tanstack/react-form'

import { Button } from '#/components/ui/button'

import { buildQuery } from '../lib/build-query'
import type { GroupNode } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { useVariationOptions } from '../hooks/use-form-list'
import { useFlagScope } from './flag-scope'
import { SelectField, TextField } from './form-fields'
import { QueryGroup } from './query-group'

interface TargetingRuleCardProps {
  form: FlagForm
  index: number
  handle: ReactNode
  onDuplicate: () => void
  onRemove: () => void
}

/** Shows the query that will be exported, updating as the tree changes. */
function QueryPreview({ form, path }: { form: FlagForm; path: string }) {
  const query = useStore(form.store, (state) =>
    buildQuery(getBy(state.values, path) as GroupNode),
  )
  return (
    <p className="text-xs text-muted-foreground">
      Query:{' '}
      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
        {query || '(matches everyone)'}
      </code>
    </p>
  )
}

export function TargetingRuleCard({
  form,
  index,
  handle,
  onDuplicate,
  onRemove,
}: TargetingRuleCardProps) {
  const scope = useFlagScope()
  const path = scope.path(`targeting[${index}]`)
  const options = useVariationOptions(form, scope.index)

  return (
    <article className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <header className="mb-3 flex items-center gap-2">
        {handle}
        <span className="shrink-0 rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
          Rule {index + 1}
        </span>
        <TextField
          form={form}
          name={`${path}.name`}
          label="Rule name"
          hideLabel
          placeholder="Rule name (optional)"
          autoComplete="off"
          className="flex-1"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Duplicate rule ${index + 1}`}
          title="Duplicate rule"
          onClick={onDuplicate}
        >
          <Copy />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove rule ${index + 1}`}
          title="Remove rule"
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </header>

      <div className="flex flex-col gap-3">
        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            If
          </p>
          <QueryGroup form={form} path={`${path}.root`} depth={0} />
        </div>

        <QueryPreview form={form} path={`${path}.root`} />

        <div>
          <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Then serve
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              form={form}
              name={`${path}.variationId`}
              label="Variation"
              options={options}
              placeholder="Select a variation"
            />
            <TextField
              form={form}
              name={`${path}.percentage`}
              label="Percentage"
              type="number"
              min={0}
              max={100}
              step="any"
              placeholder="100"
              hint="Optional. Share of matching users (0-100)."
            />
          </div>
        </div>
      </div>
    </article>
  )
}
