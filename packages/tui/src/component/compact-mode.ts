const COMPACT_BREAKPOINT = 120

export function useCompactMode(terminalWidth: number): boolean {
  return terminalWidth < COMPACT_BREAKPOINT
}

export function compactComponent(show: boolean, full: string, compact: string): string {
  return show ? compact : full
}