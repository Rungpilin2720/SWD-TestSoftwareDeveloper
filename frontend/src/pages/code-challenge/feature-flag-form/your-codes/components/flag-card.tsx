import { Trash2 } from 'lucide-react'

import { Button } from '#/components/ui/button'

import type { FlagForm } from '../hooks/use-flag-form'
import { DefaultRuleSection } from './default-rule-section'
import { FlagMetadataSection } from './flag-metadata-section'
import { FlagScopeProvider } from './flag-scope'
import { MetadataSection } from './metadata-section'
import { TargetingSection } from './targeting-section'
import { VariationsSection } from './variations-section'

interface FlagCardProps {
  form: FlagForm
  index: number
  /** Only offered when there is more than one flag. */
  onRemove?: () => void
}

/**
 * One flag, laid out like the GoFeatureFlag editor: a single card with the
 * sections Flag, Variations, Target specific users, Default and Metadata.
 */
export function FlagCard({ form, index, onRemove }: FlagCardProps) {
  return (
    <FlagScopeProvider index={index}>
      <article
        aria-label={`Flag ${index + 1}`}
        className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        {onRemove && (
          <div className="-mb-2 flex items-center justify-between">
            <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
              Flag {index + 1}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove flag ${index + 1}`}
              onClick={onRemove}
            >
              <Trash2 /> Remove flag
            </Button>
          </div>
        )}
        <FlagMetadataSection form={form} />
        <VariationsSection form={form} />
        <TargetingSection form={form} />
        <DefaultRuleSection form={form} />
        <MetadataSection form={form} />
      </article>
    </FlagScopeProvider>
  )
}
