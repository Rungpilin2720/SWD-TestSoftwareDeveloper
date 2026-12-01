import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'

interface FlagScope {
  /** Position of the flag in `flags`. */
  index: number
  /** Path prefix of the flag, e.g. `flags[0]`. */
  base: string
  /** `path('variations')` -> `flags[0].variations` */
  path: (sub: string) => string
}

const FlagScopeContext = createContext<FlagScope | null>(null)

/**
 * Every section of the editor edits "its" flag. Instead of passing the index
 * through every prop, the card provides it and sections build their field
 * paths with `path(...)`.
 */
export function FlagScopeProvider({
  index,
  children,
}: {
  index: number
  children: ReactNode
}) {
  const value = useMemo<FlagScope>(() => {
    const base = `flags[${index}]`
    return { index, base, path: (sub) => `${base}.${sub}` }
  }, [index])
  return <FlagScopeContext value={value}>{children}</FlagScopeContext>
}

export function useFlagScope(): FlagScope {
  const scope = useContext(FlagScopeContext)
  if (!scope) throw new Error('useFlagScope must be used inside a flag card')
  return scope
}
