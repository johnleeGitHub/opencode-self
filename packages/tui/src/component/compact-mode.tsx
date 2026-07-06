import { createMemo } from "solid-js"
import { useTerminalDimensions } from "@opentui/solid"

const COMPACT_THRESHOLD = 120

export type CompactLayout = "normal" | "compact"

export function useCompactMode(): { layout: () => CompactLayout; width: () => number; compact: () => boolean } {
  const dimensions = useTerminalDimensions()
  const width = createMemo(() => dimensions().width)
  const compact = createMemo(() => width() < COMPACT_THRESHOLD)
  const layout = createMemo<CompactLayout>(() => (compact() ? "compact" : "normal"))

  return { layout, width, compact }
}