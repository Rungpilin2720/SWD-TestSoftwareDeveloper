// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { FlagEditor } from './flag-editor'

// Monaco needs a real browser; a textarea keeps the same contract (value in).
vi.mock('@monaco-editor/react', () => ({
  default: ({ value }: { value: string }) => (
    <textarea data-testid="monaco" readOnly value={value} />
  ),
}))

// jsdom has no ResizeObserver (Radix Switch measures itself with one).
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

afterEach(cleanup)

/** Renders the editor with the JSON preview (the default output is YAML). */
function renderEditor() {
  render(<FlagEditor />)
  fireEvent.change(screen.getByLabelText('Output format'), {
    target: { value: 'json' },
  })
}

const preview = () =>
  JSON.parse(screen.getByTestId<HTMLTextAreaElement>('monaco').value)

/** Variations also have "Value" fields, so rule builder queries are scoped. */
const rules = () =>
  within(
    screen
      .getByRole('heading', { name: 'Target specific users' })
      .closest('section') as HTMLElement,
  )

function type(element: HTMLElement, value: string) {
  fireEvent.change(element, { target: { value } })
}

describe('FlagEditor', () => {
  it('starts with the expected.json example', () => {
    renderEditor()
    expect(preview()).toEqual({
      flags: {
        'my-new-feature': {
          variations: { on: true, off: false },
          defaultRule: { variation: 'off' },
          targeting: [
            { query: "group == 'beta'", percentage: 50, variation: 'on' },
          ],
        },
      },
    })
  })

  it('updates the preview live when the flag name changes', () => {
    renderEditor()
    type(screen.getByLabelText('Flag name'), 'checkout-v2')
    expect(Object.keys(preview().flags)).toEqual(['checkout-v2'])
  })

  it('builds nested groups dynamically', () => {
    renderEditor()

    fireEvent.click(rules().getByRole('button', { name: 'Group' }))
    // [0] the existing condition, [1] the one inside the new group
    type(rules().getAllByLabelText('Attribute')[1], 'role')
    type(rules().getAllByLabelText('Value')[1], 'admin')

    expect(preview().flags['my-new-feature'].targeting[0].query).toBe(
      "group == 'beta' and role == 'admin'",
    )

    // a second condition inside the nested group, combined with OR
    fireEvent.click(rules().getAllByRole('button', { name: 'Condition' })[1])
    type(rules().getAllByLabelText('Attribute')[2], 'country')
    type(rules().getAllByLabelText('Value')[2], 'TH')
    fireEvent.click(rules().getAllByRole('radio', { name: 'ANY' })[1])

    expect(preview().flags['my-new-feature'].targeting[0].query).toBe(
      "group == 'beta' and (role == 'admin' or country == 'TH')",
    )
  })

  it('adds and removes rules and variations', () => {
    renderEditor()

    fireEvent.click(screen.getByRole('button', { name: /add rule/i }))
    expect(preview().flags['my-new-feature'].targeting).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Remove rule 2' }))
    expect(preview().flags['my-new-feature'].targeting).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /add variation/i }))
    expect(Object.keys(preview().flags['my-new-feature'].variations)).toEqual([
      'on',
      'off',
      'variation-3',
    ])
  })

  it('shows a Zod error for an empty flag name and lists it in the preview', () => {
    renderEditor()
    const name = screen.getByLabelText('Flag name')

    type(name, '')
    fireEvent.blur(name)

    expect(screen.getByRole('alert').textContent).toBe('Flag name is required')
    const issues = screen.getByRole('status', { name: 'Validation issues' })
    expect(within(issues).getByText(/Flag name is required/)).toBeTruthy()
  })

  it('only shows errors for fields the user touched', () => {
    renderEditor()
    expect(screen.queryAllByRole('alert')).toHaveLength(0)

    type(screen.getByLabelText('Flag name'), '')
    // one error for the edited field; untouched fields stay calm
    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('reports the exact location of an error inside a nested group', () => {
    renderEditor()
    type(rules().getAllByLabelText('Value')[0], '')

    const issues = screen.getByRole('status', { name: 'Validation issues' })
    expect(issues.textContent).toContain(
      'Rule #1 › item #1 › value: Value is required',
    )
  })

  it('exports disable: true when the Disable switch is on', () => {
    renderEditor()
    fireEvent.click(screen.getByRole('switch', { name: 'Disable' }))
    expect(preview().flags['my-new-feature'].disable).toBe(true)
  })

  it('exports trackEvents and version from the flag section', () => {
    renderEditor()
    fireEvent.click(screen.getByRole('switch', { name: 'Track event' }))
    type(screen.getByLabelText('Version'), '2.0.0')

    expect(preview().flags['my-new-feature']).toMatchObject({
      trackEvents: false,
      version: '2.0.0',
    })
  })

  it('adds and removes metadata key / value pairs', () => {
    renderEditor()
    fireEvent.click(screen.getByRole('button', { name: /add metadata/i }))
    type(screen.getByLabelText('Metadata key'), 'team')
    type(screen.getByLabelText('Metadata value'), 'growth')
    expect(preview().flags['my-new-feature'].metadata).toEqual({
      team: 'growth',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Remove metadata 1' }))
    expect(preview().flags['my-new-feature']).not.toHaveProperty('metadata')
  })

  it('supports several flags with "Add another flag"', () => {
    renderEditor()
    expect(screen.queryByRole('button', { name: /remove flag/i })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /add another flag/i }))
    expect(Object.keys(preview().flags)).toEqual([
      'my-new-feature',
      'my-new-flag-2',
    ])

    // each flag edits its own fields
    const second = within(screen.getByRole('article', { name: 'Flag 2' }))
    type(second.getByLabelText('Flag name'), 'second')
    expect(Object.keys(preview().flags)).toEqual(['my-new-feature', 'second'])

    fireEvent.click(screen.getByRole('button', { name: 'Remove flag 1' }))
    expect(Object.keys(preview().flags)).toEqual(['second'])
    expect(screen.queryByRole('button', { name: /remove flag/i })).toBeNull()
  })

  it('rejects duplicate flag names across flags', () => {
    renderEditor()
    fireEvent.click(screen.getByRole('button', { name: /add another flag/i }))
    const second = within(screen.getByRole('article', { name: 'Flag 2' }))
    type(second.getByLabelText('Flag name'), 'my-new-feature')

    const issues = screen.getByRole('status', { name: 'Validation issues' })
    expect(issues.textContent).toContain('already used')
  })

  it('switches the preview between JSON and YAML', () => {
    renderEditor()
    fireEvent.change(screen.getByLabelText('Output format'), {
      target: { value: 'yaml' },
    })
    const text = screen.getByTestId<HTMLTextAreaElement>('monaco').value
    expect(text.startsWith('flags:\n  my-new-feature:')).toBe(true)
    expect(text).toContain("query: group == 'beta'")
  })
})
