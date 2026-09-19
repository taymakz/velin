"use client"

import * as React from "react"

/**
 * Catches render throws from one dashboard section (a suspense query that
 * failed on its first load) so a broken endpoint degrades to its inline
 * error line instead of taking the whole page to the segment error screen.
 * Deliberately does NOT wrap children in Suspense: the (app) layout's single
 * boundary owns all loading; this only isolates errors.
 */
export class SectionErrorBoundary extends React.Component<
  {
    children: React.ReactNode
    fallback: React.ReactNode
  },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error(error)
  }

  render() {
    if (this.state.error) return this.props.fallback
    return this.props.children
  }
}
