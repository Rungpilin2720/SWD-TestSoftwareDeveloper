import { z } from 'zod'

import { MAX_GROUP_DEPTH } from '../lib/constants'
import { groupDepth } from '../lib/build-query'
import {
  OPERATOR_KEYS,
  getOperator,
  validateConditionValue,
} from '../lib/operators'
import type {
  EditorValues,
  FlagFormValues,
  GroupNode,
  QueryNode,
} from '../lib/types'

/* ------------------------------------------------------------ query tree */

const conditionSchema = z
  .object({
    id: z.string(),
    kind: z.literal('condition'),
    field: z.string().trim().min(1, 'Attribute is required'),
    operator: z.enum(OPERATOR_KEYS),
    valueType: z.enum(['string', 'number', 'boolean']),
    value: z.string(),
  })
  .superRefine((condition, ctx) => {
    const message = validateConditionValue(
      getOperator(condition.operator),
      condition.valueType,
      condition.value,
    )
    if (message) ctx.addIssue({ code: 'custom', path: ['value'], message })
  })

const combinatorSchema = z.enum(['and', 'or'])

/**
 * The tree is recursive: a group holds conditions and other groups. Zod 4
 * supports this with getters (the lookup is deferred until parse time), and
 * the discriminated union on `kind` keeps error paths precise, e.g.
 * `targeting[0].root.children[1].children[0].value`.
 */
const nestedGroupSchema = z.object({
  id: z.string(),
  kind: z.literal('group'),
  combinator: combinatorSchema,
  get children(): z.ZodArray<z.ZodType<QueryNode, QueryNode>> {
    return z.array(nodeSchema).min(1, 'A group needs at least one item')
  },
})

const nodeSchema: z.ZodType<QueryNode, QueryNode> = z.discriminatedUnion(
  'kind',
  [conditionSchema, nestedGroupSchema],
)

/** The root group of a rule may be empty: a rule without query matches everyone. */
const rootGroupSchema = z
  .object({
    id: z.string(),
    kind: z.literal('group'),
    combinator: combinatorSchema,
    children: z.array(nodeSchema),
  })
  .superRefine((root, ctx) => {
    if (groupDepth(root as GroupNode) > MAX_GROUP_DEPTH) {
      ctx.addIssue({
        code: 'custom',
        message: `Groups can be nested ${MAX_GROUP_DEPTH} levels deep at most`,
      })
    }
  })

/* ----------------------------------------------------------------- flag */

const percentageSchema = z.string().refine((value) => {
  if (value.trim() === '') return true
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 && number <= 100
}, 'Percentage must be a number between 0 and 100')

const ruleSchema = z.object({
  id: z.string(),
  name: z.string().max(100, 'Rule name must be 100 characters or fewer'),
  root: rootGroupSchema,
  variationId: z.string().min(1, 'Select a variation'),
  percentage: percentageSchema,
})

const metadataSchema = z.object({
  id: z.string(),
  // Emptiness is checked in the flag's superRefine: a freshly added blank row
  // is harmless (it is skipped on export), only "value without key" is wrong.
  key: z.string(),
  value: z.string(),
})

const variationSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, 'Variation name is required'),
  value: z.string(),
})

function validateVariationValue(
  type: FlagFormValues['type'],
  value: string,
): string | null {
  switch (type) {
    case 'boolean':
      return value === 'true' || value === 'false'
        ? null
        : 'Value must be true or false'
    case 'number':
      return value.trim() !== '' && Number.isFinite(Number(value))
        ? null
        : 'Value must be a number'
    case 'json':
      try {
        JSON.parse(value)
        return null
      } catch {
        return 'Value must be valid JSON'
      }
    default:
      return null
  }
}

export const flagSchema: z.ZodType<FlagFormValues, FlagFormValues> = z
  .object({
    id: z.string(),
    name: z
      .string()
      .trim()
      .min(1, 'Flag name is required')
      .max(100, 'Flag name must be 100 characters or fewer')
      .regex(
        /^[A-Za-z0-9._-]*$/,
        "Use only letters, numbers, '.', '_' or '-' (no spaces)",
      ),
    description: z
      .string()
      .max(500, 'Description must be 500 characters or fewer'),
    enabled: z.boolean(),
    trackEvents: z.boolean(),
    version: z.string().max(50, 'Version must be 50 characters or fewer'),
    type: z.enum(['boolean', 'string', 'number', 'json']),
    variations: z.array(variationSchema).min(1, 'Add at least one variation'),
    targeting: z.array(ruleSchema),
    defaultVariationId: z.string().min(1, 'Select a default variation'),
    metadata: z.array(metadataSchema),
  })
  .superRefine((flag, ctx) => {
    // Cross-field rules: they need to see the whole document.
    const ids = new Set(flag.variations.map((v) => v.id))
    const seenNames = new Map<string, number>()

    flag.variations.forEach((variation, index) => {
      const name = variation.name.trim()
      if (name !== '') {
        if (seenNames.has(name)) {
          ctx.addIssue({
            code: 'custom',
            path: ['variations', index, 'name'],
            message: `Variation name "${name}" is already used`,
          })
        }
        seenNames.set(name, index)
      }

      const message = validateVariationValue(flag.type, variation.value)
      if (message) {
        ctx.addIssue({
          code: 'custom',
          path: ['variations', index, 'value'],
          message,
        })
      }
    })

    flag.targeting.forEach((rule, index) => {
      if (rule.variationId !== '' && !ids.has(rule.variationId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['targeting', index, 'variationId'],
          message: 'Select a variation',
        })
      }
    })

    const seenKeys = new Set<string>()
    flag.metadata.forEach((item, index) => {
      const key = item.key.trim()
      if (key === '') {
        if (item.value.trim() !== '') {
          ctx.addIssue({
            code: 'custom',
            path: ['metadata', index, 'key'],
            message: 'Key is required',
          })
        }
        return
      }
      if (key === 'description' && flag.description.trim() !== '') {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', index, 'key'],
          message: 'Already set by the Description field',
        })
      } else if (seenKeys.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', index, 'key'],
          message: `Key "${key}" is already used`,
        })
      }
      seenKeys.add(key)
    })

    if (flag.defaultVariationId !== '' && !ids.has(flag.defaultVariationId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['defaultVariationId'],
        message: 'Select a default variation',
      })
    }
  })

/** The whole editor: at least one flag, and flag names are unique. */
export const editorSchema: z.ZodType<EditorValues, EditorValues> = z
  .object({
    flags: z.array(flagSchema).min(1, 'Add at least one flag'),
  })
  .superRefine((editor, ctx) => {
    const seen = new Set<string>()
    editor.flags.forEach((flag, index) => {
      const name = flag.name.trim()
      if (name === '') return
      if (seen.has(name)) {
        ctx.addIssue({
          code: 'custom',
          path: ['flags', index, 'name'],
          message: `Flag name "${name}" is already used`,
        })
      }
      seen.add(name)
    })
  })
