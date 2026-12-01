import { useState } from 'react'

import { OPEN_EDITOR_SEARCH_EVENT } from '../lib/constants'
import {
  ChevronDown,
  Flag,
  FlaskConical,
  Github,
  Heart,
  Search,
  Star,
  X,
} from 'lucide-react'

const SITE = 'https://gofeatureflag.org'
const REPO = 'https://github.com/thomaspoignant/go-feature-flag'

const MENU = [
  { label: 'SDKs', href: `${SITE}/docs/sdk`, dropdown: true },
  { label: 'Product', href: `${SITE}/docs`, dropdown: true },
  { label: 'Resources', href: `${SITE}/blog`, dropdown: true },
  { label: 'Developers', href: `${SITE}/docs/developer`, dropdown: true },
  { label: 'Pricing', href: `${SITE}/pricing`, dropdown: false },
] as const

/** The editor owns the form, so the search dialog lives there. */
function openEditorSearch() {
  window.dispatchEvent(new Event(OPEN_EDITOR_SEARCH_EVENT))
}

const linkClass =
  'inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-foreground/90 transition-colors hover:text-primary'

function DismissButton({
  label,
  onClick,
  className = '',
}: {
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:opacity-100 ${className}`}
    >
      <X className="size-4" aria-hidden />
    </button>
  )
}

/**
 * Site chrome modelled on gofeatureflag.org/editor: main navigation and the
 * "coming soon" notice, which can be dismissed.
 */
export function SiteHeader() {
  const [showNotice, setShowNotice] = useState(true)

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-x-1 gap-y-2 px-4 py-3"
        >
          <a
            href={SITE}
            target="_blank"
            rel="noreferrer"
            className="mr-3 inline-flex items-center gap-2 font-bold"
          >
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Flag className="size-5" aria-hidden />
            </span>
            <span className="text-sm">GO Feature Flag</span>
          </a>

          <div className="hidden items-center gap-0.5 lg:flex">
            {MENU.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                {item.label}
                {item.dropdown ? (
                  <ChevronDown className="size-3.5" aria-hidden />
                ) : null}
              </a>
            ))}
            <a
              href="https://github.com/sponsors/thomaspoignant"
              target="_blank"
              rel="noreferrer"
              className={linkClass}
            >
              Sponsor us
              <Heart
                className="size-3.5 fill-red-500 text-red-500"
                aria-hidden
              />
            </a>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className={`${linkClass} hidden sm:inline-flex`}
              aria-label="GO Feature Flag on GitHub, 2.1k stars"
            >
              <Github className="size-4" aria-hidden />
              <Star
                className="size-3.5 fill-amber-400 text-amber-400"
                aria-hidden
              />
              <span>2.1k</span>
            </a>

            <button
              type="button"
              onClick={openEditorSearch}
              aria-label="Search the editor"
              className="hidden min-w-44 items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground md:inline-flex"
            >
              <Search className="size-4" aria-hidden />
              <span className="flex-1 text-left">Search</span>
              <kbd className="rounded border border-border px-1.5 text-xs">
                ⌘
              </kbd>
              <kbd className="rounded border border-border px-1.5 text-xs">
                K
              </kbd>
            </button>

            <span className="inline-flex items-center gap-1 px-2 text-sm font-medium">
              v1.59.1
              <ChevronDown className="size-3.5" aria-hidden />
            </span>
          </div>
        </nav>
      </div>

      {showNotice ? (
        <aside
          role="note"
          className="flex items-start gap-3 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-950 dark:text-cyan-50"
        >
          <FlaskConical
            className="mt-0.5 size-4 shrink-0 text-cyan-600 dark:text-cyan-300"
            aria-hidden
          />
          <p className="flex-1">
            <strong>Coming soon: GO Feature Flag Studio.</strong> This editor
            helps you write one flag file. Studio is the next step: a
            full-featured flag management platform for GO Feature Flag, where
            you create, edit and manage all your flags from a UI instead of
            editing files by hand. It&apos;s a work in progress, built in the
            open.{' '}
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-cyan-700 hover:underline dark:text-cyan-300"
            >
              Follow the project on GitHub →
            </a>
          </p>
          <DismissButton
            label="Dismiss notice"
            onClick={() => setShowNotice(false)}
          />
        </aside>
      ) : null}
    </div>
  )
}
