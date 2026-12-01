import { Plus } from 'lucide-react'

import { Button } from '#/components/ui/button'

interface AddButtonProps {
  label: string
  onClick: () => void
  /** Optional visible text next to the round icon. */
  children?: string
}

/** Round "+" button used by every add action, as in the GoFeatureFlag editor. */
export function AddButton({ label, onClick, children }: AddButtonProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="icon-sm"
        aria-label={label}
        title={label}
        onClick={onClick}
        className="rounded-full bg-emerald-600 text-white hover:bg-emerald-500"
      >
        <Plus />
      </Button>
      {children && (
        <span className="text-sm text-muted-foreground">{children}</span>
      )}
    </div>
  )
}
