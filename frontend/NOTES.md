# Technical notes

Feature Flag Editor, built on the TanStack Start template. Everything lives in
`src/pages/code-challenge/feature-flag-form/your-codes/`.

```
pnpm install
pnpm dev        # http://localhost:3000  ->  Feature Flag Editor
pnpm test       # 38 tests: query builder, output, Zod schema, editor behaviour
pnpm lint
```

## What it does

- **Flag**: name, description, enabled switch, value type (boolean / string / number / JSON).
- **Variations**: add / remove / reorder (drag & drop). Values are validated by flag type.
- **Targeting rules**: add / remove / duplicate / **reorder with drag & drop**.
  Each rule has a **recursive query builder**: a group (`ALL` = AND, `ANY` = OR)
  holds conditions *and other groups*, up to 4 levels deep. Conditions and groups can
  be reordered inside their group. A rule serves a variation, optionally for a percentage.
- **Default rule**: the variation served when no rule matches.
- **Live preview**: Monaco shows the JSON as you type, with a validity badge, a
  list of issues (`Rule #1 › item #2 › value: Value is required`), Copy and Download.

Default state reproduces the `expected.json` of the assignment exactly.

## Decisions

### Form state is not the output
The form edits a UI-friendly model (`lib/types.ts`): ids on everything (stable React keys,
drag & drop), values kept as the text the user typed, variations referenced **by id**.
`toOutput()` turns it into the JSON. Consequences:

- Renaming a variation never breaks the rules that use it.
- The preview can always be rendered, even while the form is invalid (`toOutput` is
  deliberately lenient, the schema is the strict one).
- Output format changes touch one file.

### Query strings
`build-query.ts` writes queries in the style of the assignment's example
(`group == 'beta'`), which is valid GoFeatureFlag rule syntax. Nested groups are wrapped in
parentheses only when they combine several parts. The available operators
(`== != < <= > >= co sw ew in pr`) are a registry in `lib/operators.ts`: a new operator
is one entry, no component changes (this is the "scalability" point).

### Zod
One schema (`schema/flag-schema.ts`) is the single place that knows the rules:

- the group tree is **recursive** (Zod 4 getter recursion + a discriminated union on `kind`,
  so error paths stay precise, e.g. `targeting[0].root.children[1].children[0].value`);
- cross-field rules in a `superRefine`: unique variation names, rules / default must point
  at an existing variation, variation values must match the flag type, depth limit;
- it runs on every change (live feedback) and again on submit.

Field components do not contain validation, they only render the message TanStack Form
maps back to them. Errors are shown once a field was touched or after the first submit.

### Re-renders
With deeply nested forms the risk is re-rendering the whole tree on every keystroke:

- Every input is its own `form.Field` and subscribes only to its own value.
- Containers (rule list, a group's children, variation list) subscribe to the **identity**
  of their items (`useListItems`: a string of ids, compared by value) not to their content.
  Typing in a condition re-renders that field (and the preview), not the siblings.
- Rows subscribe only to what changes their *shape* (operator / value type).
- The preview is a `form.Subscribe` subtree; Monaco gets a deferred value.

### Drag & drop
`@dnd-kit` (the only extra dependency). `components/sortable.tsx` knows nothing about the
domain: it takes ids and an `onMove(from, to)`, and the form's `moveFieldValues` does the
rest. It is used for rules, variations and the items of every group. Keyboard works
too (focus a handle, Space, arrows, Space).

### Typing recursive paths
TanStack Form types field names as `DeepKeys<T>`, which TypeScript cannot compute for a
recursive type. Instead of casting everywhere, the few members the UI uses are described
by hand in one place (`hooks/use-form-list.ts`: `LooseField`, `listOps`, `setValue`).
Values, validation and submit stay fully typed.

### The editor renders client-side only
Ids come from `crypto.randomUUID()` and Monaco needs the DOM, so `<ClientOnly>` is used
with a skeleton fallback. That avoids hydration mismatches.

### Standard Schema wrapper
`useFlagForm` passes `{ '~standard': flagSchema['~standard'] }` to the form instead of the
Zod object. The TanStack devtools `JSON.stringify` the form options and would throw on the
recursive schema graph.

## Changes outside `your-codes/`

- `src/styles.css`: the template defined colour tokens only for dark mode and mapped them
  in `:root` (Tailwind v4 only generates `bg-card`, `border-border`, ... for tokens inside
  `@theme`). Added light-mode tokens and `--radius`, moved the mapping into `@theme inline`.
- `src/components/ui/`: `label`, `textarea`, `native-select`, `switch` (in the style of
  the existing shadcn components). The shadcn CLI could not be used with the installed pnpm.
- `vitest.config.ts`: separate from `vite.config.ts` so component tests run in jsdom
  without the TanStack Start plugin.
- Removed an unused import in `app-sidebar.tsx` (it broke `tsc`).

## Known limits / next steps

- Export only (no import of an existing JSON back into the form).
- Percentage is a single number per rule as in the assignment's `expected.json`;
  GoFeatureFlag's multi-variation percentage maps and progressive rollouts are not modelled.
- Items can be reordered inside their group, not moved between groups.
