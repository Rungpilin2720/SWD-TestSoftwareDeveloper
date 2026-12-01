import type { FlagForm } from '../hooks/use-flag-form'
import { useVariationOptions } from '../hooks/use-form-list'
import { useFlagScope } from './flag-scope'
import { SectionCard } from './section-card'
import { SelectField } from './form-fields'

export function DefaultRuleSection({ form }: { form: FlagForm }) {
  const { index, path } = useFlagScope()
  const options = useVariationOptions(form, index)

  return (
    <SectionCard
      title="Default"
      description="Served when no targeting rule matches."
    >
      <div className="rounded-lg border-2 border-emerald-600/60 p-3">
        <SelectField
          form={form}
          name={path('defaultVariationId')}
          label="Serve"
          options={options}
          placeholder="Select a variation"
        />
      </div>
    </SectionCard>
  )
}
