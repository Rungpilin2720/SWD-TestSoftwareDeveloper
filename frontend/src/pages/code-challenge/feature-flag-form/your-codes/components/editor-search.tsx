import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useStore } from '@tanstack/react-form'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { Search } from 'lucide-react'

import { Input } from '#/components/ui/input'
import { cn } from '#/lib/utils'

import type { FlagForm } from '../hooks/use-flag-form'
import { OPEN_EDITOR_SEARCH_EVENT } from '../lib/constants'
import type { SearchEntry } from '../lib/search-index'
import { buildSearchIndex, searchEntries } from '../lib/search-index'

interface EditorSearchProps {
  form: FlagForm
}

/**
 * Search dialog for the editor. Opens from the header's Search button (via
 * `OPEN_EDITOR_SEARCH_EVENT`) or with Ctrl/Cmd+K. Picking a result closes the
 * dialog and focuses the field that holds the text.
 */
export function EditorSearch({ form }: EditorSearchProps) {
  const [open, setOpen] = useState(false)
  // Set when a result is picked. Radix would return focus to the element that
  // opened the dialog, so the target is focused in `onCloseAutoFocus` instead.
  const pendingField = useRef<string | null>(null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    function onOpenRequest() {
      setOpen(true)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(OPEN_EDITOR_SEARCH_EVENT, onOpenRequest)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener(OPEN_EDITOR_SEARCH_EVENT, onOpenRequest)
    }
  }, [])

  function handleSelect(entry: SearchEntry) {
    pendingField.current = entry.name
    setOpen(false)
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <DialogPrimitive.Content
          onCloseAutoFocus={(event) => {
            const name = pendingField.current
            if (name === null) return
            event.preventDefault()
            pendingField.current = null
            focusField(name)
          }}
          className="fixed top-[12vh] left-1/2 z-50 flex max-h-[70vh] w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            Search the editor
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Find a flag, variation, rule or metadata entry by its text.
          </DialogPrimitive.Description>
          <SearchPanel form={form} onSelect={handleSelect} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/** Moves the cursor to the field and brings it into view. */
function focusField(name: string) {
  const input = document.getElementById(`field-${name}`)
  if (!(input instanceof HTMLElement)) return
  input.focus({ preventScroll: true })
  input.scrollIntoView({ block: 'center' })
}

const LISTBOX_ID = 'editor-search-results'
const optionId = (index: number) => `editor-search-option-${index}`

interface SearchPanelProps {
  form: FlagForm
  onSelect: (entry: SearchEntry) => void
}

/** Only mounted while the dialog is open, so it is the one that re-renders on edits. */
function SearchPanel({ form, onSelect }: SearchPanelProps) {
  const values = useStore(form.store, (state) => state.values)
  const index = useMemo(() => buildSearchIndex(values), [values])

  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const results = useMemo(() => searchEntries(index, query), [index, query])
  const current = Math.min(active, Math.max(results.length - 1, 0))

  useEffect(() => {
    document
      .getElementById(optionId(current))
      ?.scrollIntoView({ block: 'nearest' })
  }, [current])

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((current + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current - 1 + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      onSelect(results[current])
    }
  }

  const hasQuery = query.trim() !== ''

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Input
          autoFocus
          role="combobox"
          aria-label="Search the editor"
          aria-expanded={results.length > 0}
          aria-controls={LISTBOX_ID}
          aria-activedescendant={
            results.length > 0 ? optionId(current) : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder="Search flags, variations, rules, metadata…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={handleKeyDown}
          className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {!hasQuery ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            Type to search {index.length} fields in the editor.
          </p>
        ) : results.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No results for “{query.trim()}”.
          </p>
        ) : (
          <ul id={LISTBOX_ID} role="listbox" className="flex flex-col gap-0.5">
            {results.map((entry, position) => (
              <li
                key={entry.name}
                id={optionId(position)}
                role="option"
                aria-selected={position === current}
                onMouseMove={() => setActive(position)}
                onClick={() => onSelect(entry)}
                className={cn(
                  'flex cursor-pointer flex-col gap-0.5 rounded-md px-3 py-2',
                  position === current && 'bg-accent text-accent-foreground',
                )}
              >
                <span className="truncate text-xs text-muted-foreground">
                  {entry.location}
                </span>
                <span className="truncate text-sm">{entry.value}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span>
          {hasQuery && results.length > 0
            ? `${results.length} result${results.length === 1 ? '' : 's'}`
            : ' '}
        </span>
        <span>↑ ↓ move · Enter open · Esc close</span>
      </div>
    </>
  )
}
