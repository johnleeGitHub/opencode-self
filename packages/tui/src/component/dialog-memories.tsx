import { TextAttributes } from "@opentui/core"
import { createMemo, createResource, For } from "solid-js"
import { useTheme } from "../context/theme"
import { useDialog } from "../ui/dialog"
import { useSDK } from "../context/sdk"
import { useBindings } from "../keymap"
import { Spinner } from "./spinner"

type MemoryEntry = {
  id: string
  content: string
  type?: string
  tags?: string
  session_id?: string
  score: number
  time_created: number
}

export function DialogMemories() {
  const { theme } = useTheme()
  const dialog = useDialog()
  const sdk = useSDK()

  dialog.setSize("large")

  const [memories] = createResource(async () => {
    const url = new URL("/experimental/memory/search?q=*&limit=50", sdk.url)
    const res = await sdk.fetch(url.toString(), {
      headers: { "Content-Type": "application/json" },
    })
    if (!res.ok) return [] as MemoryEntry[]
    return (await res.json()) as MemoryEntry[]
  })

  const entries = createMemo(() => {
    const data = memories()
    if (!data) return []
    return data.map((m) => ({
      content: m.content.length > 80 ? m.content.slice(0, 77) + "..." : m.content,
      type: m.type ?? "general",
      time: new Date(m.time_created).toLocaleDateString(),
    }))
  })

  useBindings(() => ({
    bindings: [{ key: "escape", desc: "Close", group: "Dialog", cmd: () => dialog.clear() }],
  }))

  return (
    <box paddingLeft={2} paddingRight={2} gap={1} paddingBottom={1}>
      <box flexDirection="row" justifyContent="space-between">
        <text fg={theme.text} attributes={TextAttributes.BOLD}>
          Memories
        </text>
        <text fg={theme.textMuted} onMouseUp={() => dialog.clear()}>
          esc
        </text>
      </box>
      <box>
        {memories.loading ? (
          <Spinner />
        ) : entries().length === 0 ? (
          <text fg={theme.textMuted}>No memories found.</text>
        ) : (
          <For each={entries()}>
            {(entry) => (
              <box flexDirection="row" gap={1}>
                <text flexShrink={0} fg={theme.textMuted}>
                  [{entry.type}]
                </text>
                <text fg={theme.text} wrapMode="word">
                  {entry.content}
                </text>
                <text fg={theme.textMuted}> {entry.time}</text>
              </box>
            )}
          </For>
        )}
      </box>
    </box>
  )
}