// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { OPEN_EDITOR_SEARCH_EVENT } from '../lib/constants'
import { SiteHeader } from './site-header'

afterEach(cleanup)

describe('SiteHeader', () => {
  it('asks the editor to open its search when the Search button is clicked', () => {
    render(<SiteHeader />)
    const listener = vi.fn()
    window.addEventListener(OPEN_EDITOR_SEARCH_EVENT, listener)

    fireEvent.click(screen.getByRole('button', { name: 'Search the editor' }))

    expect(listener).toHaveBeenCalledTimes(1)
    window.removeEventListener(OPEN_EDITOR_SEARCH_EVENT, listener)
  })

  it('shows the navigation and the coming soon notice, without an announcement bar', () => {
    render(<SiteHeader />)

    expect(screen.queryByRole('region', { name: 'Announcement' })).toBeNull()
    expect(screen.queryByText(/give it a star on/)).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy()
    expect(screen.getByText(/Coming soon: GO Feature Flag Studio/)).toBeTruthy()
  })

  it('dismisses the notice', () => {
    render(<SiteHeader />)

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }))
    expect(screen.queryByText(/Coming soon: GO Feature Flag Studio/)).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy()
  })
})
