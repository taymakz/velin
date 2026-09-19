"use client"

import type { Transition } from "motion/react"
import { createContext, type RefObject, useContext } from "react"
import type { ArcDatum, Focus, SunburstEnterTiming } from "./sunburst"
import type { SunburstNode } from "./sunburst-data"

export const sunburstCssVars = {
  background: "var(--chart-background)",
  foreground: "var(--chart-foreground)",
  foregroundMuted: "var(--chart-foreground-muted)",
  label: "var(--chart-label)",
  ring: "var(--chart-background)",
  slice1: "var(--chart-1)",
  slice2: "var(--chart-2)",
  slice3: "var(--chart-3)",
  slice4: "var(--chart-4)",
  slice5: "var(--chart-5)",
}

export const defaultSunburstColors = [
  sunburstCssVars.slice1,
  sunburstCssVars.slice2,
  sunburstCssVars.slice3,
  sunburstCssVars.slice4,
  sunburstCssVars.slice5,
]

const OPACITY_STEP = 0.15
const OPACITY_FLOOR = 0.45

/** Relative depth within the current focus view (1 = innermost visible ring). */
export function opacityForRelativeDepth(relativeDepth: number): number {
  if (relativeDepth <= 1) {
    return 1
  }
  return Math.max(OPACITY_FLOOR, 1 - (relativeDepth - 1) * OPACITY_STEP)
}

export interface SunburstHoverContextValue {
  hoveredArcIndex: number | null
  setHoveredArcIndex: (index: number | null) => void
  hoveredArc: ArcDatum | null
  setHoveredArc: (arc: ArcDatum | null) => void
}

export interface SunburstStableContextValue {
  data: SunburstNode
  arcs: ArcDatum[]
  focusById: Map<string, Focus>
  rootId: string
  maxDepth: number
  radius: number
  size: number

  focus: Focus
  prevFocus: Focus
  focusId: string
  zoomTo: (nextId: string) => void

  zoomT: number
  enterTiming: SunburstEnterTiming
  skipEnterAnimation: boolean
  growAmountForArc: (arcId: string) => number

  getColor: (categoryIndex: number, nodeColor?: string) => string
  getFill: (
    arcIndex: number,
    fillOverride?: string,
    colorOverride?: string
  ) => string
  getFillOpacity: (relativeDepth: number, override?: number) => number

  isRelated: (arc: ArcDatum) => boolean
  isDescendant: (arc: ArcDatum, ancestorId: string) => boolean

  enterTransition?: Transition
  enterStaggerScale: number
  playKey: number
  hoverPop: number
  maxExpandedThickness: number

  containerRef: RefObject<HTMLDivElement | null>
}

export type SunburstContextValue = SunburstStableContextValue &
  SunburstHoverContextValue

const SunburstStableContext = createContext<SunburstStableContextValue | null>(
  null
)
const SunburstHoverContext = createContext<SunburstHoverContextValue | null>(
  null
)

export function useSunburstStable() {
  const ctx = useContext(SunburstStableContext)
  if (!ctx) {
    throw new Error("useSunburstStable must be used within SunburstChart")
  }
  return ctx
}

export function useSunburstHover() {
  const ctx = useContext(SunburstHoverContext)
  if (!ctx) {
    throw new Error("useSunburstHover must be used within SunburstChart")
  }
  return ctx
}
