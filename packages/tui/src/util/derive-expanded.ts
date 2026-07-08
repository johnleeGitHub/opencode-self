import { createEffect, on } from "solid-js"

export function deriveExpanded(override: boolean | null, status: string): boolean {
  return override ?? (status !== "completed")
}

export function createAutoCollapseEffect(status: () => string, setOverride: (value: boolean | null) => void): void {
  createEffect(
    on(
      status,
      (current) => {
        if (current === "completed") setOverride(null)
      },
      { defer: true },
    ),
  )
}
