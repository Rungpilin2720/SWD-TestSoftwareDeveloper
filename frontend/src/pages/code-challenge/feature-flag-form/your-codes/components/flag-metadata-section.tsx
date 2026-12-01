import { FLAG_TYPES } from '../lib/constants'
import { defaultVariationValue } from '../lib/factories'
import type { FlagType } from '../lib/types'
import type { FlagForm } from '../hooks/use-flag-form'
import { setValue, useListItems } from '../hooks/use-form-list'
import { useFlagScope } from './flag-scope'
import { SectionCard } from './section-card'
import {
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
} from './form-fields'

/** Name, state, type, version and description of the flag. */
export function FlagMetadataSection({ form }: { form: FlagForm }) {
  const { path } = useFlagScope()
  const variations = useListItems(form, path('variations'))

  // Changing the flag type makes the existing values meaningless
  // (e.g. "true" is not a number), so they are reset to a sane default.
  function handleTypeChange(type: string) {
    variations.forEach((_, index) => {
      setValue(
        form,
        path(`variations[${index}].value`),
        defaultVariationValue(type as FlagType, index),
      )
    })
  }

  return (
    <SectionCard title="Flag">
      <div className="flex flex-col gap-4">
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          <TextField
            form={form}
            name={path('name')}
            label="Flag name"
            placeholder="my-new-feature"
            autoComplete="off"
            spellCheck={false}
            hint="The key used in the output."
          />
          <SwitchField
            form={form}
            name={path('enabled')}
            label="Disable"
            invert
            className="md:mt-1"
          />
          <SwitchField
            form={form}
            name={path('trackEvents')}
            label="Track event"
            className="md:mt-1"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <SelectField
            form={form}
            name={path('type')}
            label="Value type"
            options={FLAG_TYPES}
            onValueChange={handleTypeChange}
          />
          <TextField
            form={form}
            name={path('version')}
            label="Version"
            placeholder="Optional, e.g. 1.0.0"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <TextAreaField
          form={form}
          name={path('description')}
          label="Description"
          placeholder="What does this flag control?"
          rows={2}
        />
      </div>
    </SectionCard>
  )
}
