import { ClientOnly } from '@tanstack/react-router'

import { Skeleton } from '#/components/ui/skeleton'

import { FlagEditor } from './components/flag-editor'

function EditorSkeleton() {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Skeleton className="h-96" />
      <Skeleton className="h-96" />
    </div>
  )
}

function YourCode() {
  return (
    <section>
      <h1 className="sr-only">Feature Flag Editor</h1>
      {/* Ids are generated with crypto.randomUUID() and Monaco needs the DOM,
          so the editor renders on the client only (no hydration mismatch). */}
      <ClientOnly fallback={<EditorSkeleton />}>
        <FlagEditor />
      </ClientOnly>
    </section>
  )
}

export default YourCode
