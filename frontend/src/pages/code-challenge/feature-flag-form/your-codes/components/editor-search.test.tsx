// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { OPEN_EDITOR_SEARCH_EVENT } from '../lib/constants'
import { FlagEditor } from './flag-editor'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value }: { value: string }) => (
    <textarea data-testid="monaco" readOnly value={value} />
  ),
}))

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

// jsdom does not implement layout-driven scrolling.
Element.prototype.scrollIntoView = vi.fn()

afterEach(cleanup)

function openSearch() {
  act(() => {
    window.dispatchEvent(new Event(OPEN_EDITOR_SEARCH_EVENT))
  })
  return screen.getByRole('combobox', { name: 'Search the editor' })
}

describe('EditorSearch', () => {
  it('opens from the header event and shows a hint until something is typed', () => {
    render(<FlagEditor />)
    openSearch()

    expect(screen.getByText(/Type to search \d+ fields/)).toBeTruthy()
  })

  it('opens with Ctrl+K and closes with Escape', () => {
    render(<FlagEditor />)
    expect(
      screen.queryByRole('combobox', { name: 'Search the editor' }),
    ).toBeNull()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(
      screen.getByRole('combobox', { name: 'Search the editor' }),
    ).toBeTruthy()

    fireEvent.keyDown(
      screen.getByRole('combobox', { name: 'Search the editor' }),
      {
        key: 'Escape',
      },
    )
    expect(
      screen.queryByRole('combobox', { name: 'Search the editor' }),
    ).toBeNull()
  })

  it('finds text in the editor and reports when nothing matches', () => {
    render(<FlagEditor />)
    const input = openSearch()

    fireEvent.change(input, { target: { value: 'beta' } })
    expect(screen.getByRole('listbox')).toBeTruthy()
    expect(screen.getByText('1 result')).toBeTruthy()

    fireEvent.change(input, { target: { value: 'zzz-no-match' } })
    expect(screen.getByText(/No results for/)).toBeTruthy()
  })

  it('moves the cursor to the picked field after the dialog closes', async () => {
    render(<FlagEditor />)
    const input = openSearch()
    fireEvent.change(input, { target: { value: 'beta' } })

    const listbox = screen.getByRole('listbox')
    fireEvent.click(within(listbox).getByRole('option'))

    const target = document.getElementById(
      'field-flags[0].targeting[0].root.children[0].value',
    ) as HTMLInputElement
    expect(target).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(target))
  })

  it('selects a result with the keyboard (arrows and Enter)', async () => {
    render(<FlagEditor />)
    const input = openSearch()
    fireEvent.change(input, { target: { value: 'my-new-feature' } })

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'Enter' })

    const target = document.getElementById(
      'field-flags[0].name',
    ) as HTMLInputElement
    await waitFor(() => expect(document.activeElement).toBe(target))
  })

  it('reflects edits made in the editor while the dialog is open', () => {
    render(<FlagEditor />)
    const input = openSearch()

    const nameField = document.getElementById(
      'field-flags[0].name',
    ) as HTMLInputElement
    fireEvent.change(nameField, { target: { value: 'brand-new-name' } })
    // The dialog was opened before the edit; the index is rebuilt from the form.
    fireEvent.change(input, { target: { value: 'brand-new' } })

    expect(screen.getByRole('option', { name: /brand-new-name/ })).toBeTruthy()
  })
})
