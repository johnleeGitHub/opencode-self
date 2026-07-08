import { describe, expect, test } from "bun:test"
import { createSignal } from "solid-js"
import { testRender } from "@opentui/solid"
import { createAutoCollapseEffect, deriveExpanded } from "../../src/util/derive-expanded"

describe("deriveExpanded", () => {
  test("running with no override → expanded", () => {
    expect(deriveExpanded(null, "running")).toBe(true)
  })
  test("completed with no override → collapsed", () => {
    expect(deriveExpanded(null, "completed")).toBe(false)
  })
  test("completed with override=true → expanded (user pinned)", () => {
    expect(deriveExpanded(true, "completed")).toBe(true)
  })
  test("running with override=false → collapsed (user pinned)", () => {
    expect(deriveExpanded(false, "running")).toBe(false)
  })
})

describe("createAutoCollapseEffect", () => {
  test("resets override to null when status becomes completed", async () => {
    const [status, setStatus] = createSignal("running")
    const [override, setOverride] = createSignal<boolean | null>(null)
    const app = await testRender(
      () => {
        createAutoCollapseEffect(status, setOverride)
        return <text>{status()}</text>
      },
      { width: 20, height: 3 },
    )
    try {
      await app.renderOnce()
      setOverride(true)
      expect(deriveExpanded(override(), status())).toBe(true)
      setStatus("completed")
      await app.renderOnce()
      expect(override()).toBe(null)
      expect(deriveExpanded(override(), status())).toBe(false)
    } finally {
      app.renderer.destroy()
    }
  })

  test("does not reset override when status changes to non-completed", async () => {
    const [status, setStatus] = createSignal("running")
    const [override, setOverride] = createSignal<boolean | null>(null)
    const app = await testRender(
      () => {
        createAutoCollapseEffect(status, setOverride)
        return <text>{status()}</text>
      },
      { width: 20, height: 3 },
    )
    try {
      await app.renderOnce()
      setOverride(false)
      setStatus("error")
      await app.renderOnce()
      expect(override()).toBe(false)
    } finally {
      app.renderer.destroy()
    }
  })
})
