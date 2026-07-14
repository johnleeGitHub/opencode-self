import type { KeyEvent, TuiPlugin, TuiPluginApi, TuiPluginStatus } from "@opencode-ai/plugin/tui"
import type { BuiltinTuiPlugin } from "../builtins"
import { For, createMemo, createSignal } from "solid-js"

const id = "internal:sidebar-plugins"

type MergedPlugin = TuiPluginStatus & { actionable: boolean }

function parseConfigName(item: string | readonly (string | Record<string, unknown>)[]): string {
  const value = typeof item === "string" ? item : item[0] as string
  if (value.startsWith("file://") || value.startsWith(".") || value.startsWith("/")) {
    const path = value.startsWith("file://") ? value.slice("file://".length) : value
    const parts = path.split("/")
    const filename = parts.pop() || path
    if (!filename.includes(".")) return filename
    const basename = filename.split(".")[0]
    if (basename === "index") return parts.pop() || basename
    return basename
  }
  const index = value.lastIndexOf("@")
  if (index <= 0) return value
  return value.substring(0, index)
}

function View(props: { api: TuiPluginApi; session_id: string }) {
  const theme = () => props.api.theme.current
  const [loading, setLoading] = createSignal<Set<string>>(new Set())

  const merged = createMemo(() => {
    const tuiPlugins = props.api.plugins.list().filter((p) => p.source !== "internal")
    const tuiIds = new Set(tuiPlugins.map((p) => p.id))

    const configNames = [
      ...(props.api.tuiConfig.plugin ?? []).map(parseConfigName),
      ...(props.api.state.config.plugin ?? []).map(parseConfigName),
    ]
    const uniqueNames = [...new Set(configNames)]

    const result: MergedPlugin[] = tuiPlugins.map((p) => ({ ...p, actionable: true }))
    for (const name of uniqueNames) {
      if (!tuiIds.has(name)) {
        result.push({
          id: name,
          source: "npm",
          spec: "",
          target: "tui",
          enabled: true,
          active: false,
          actionable: false,
        })
      }
    }

    result.sort((a, b) => a.id.localeCompare(b.id))
    return result
  })

  async function toggle(p: MergedPlugin) {
    if (!p.actionable) return
    setLoading((prev) => new Set(prev).add(p.id))
    try {
      const ok = p.active ? await props.api.plugins.deactivate(p.id) : await props.api.plugins.activate(p.id)
      if (!ok) {
        props.api.ui.toast({ variant: "error", message: `Failed to toggle plugin ${p.id}` })
      }
    } catch {
      props.api.ui.toast({ variant: "error", message: `Failed to toggle plugin ${p.id}` })
    } finally {
      setLoading((prev) => {
        const next = new Set(prev)
        next.delete(p.id)
        return next
      })
    }
  }

  return (
    <box>
      <text fg={theme().text}>
        <b>Plugins</b>
      </text>
      <For each={merged()}>
        {(p) => (
          <box flexDirection="row" gap={1}>
            <text
              fg={loading().has(p.id) ? theme().textMuted : p.actionable && p.active ? theme().success : theme().textMuted}
              onMouseDown={() => toggle(p)}
              onKeyDown={(key: KeyEvent) => {
                if (key.name === "return") toggle(p)
              }}
            >
              {p.actionable ? (p.active ? "●" : "○") : "○"} {p.id}
            </text>
          </box>
        )}
      </For>
    </box>
  )
}

const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 150,
    slots: {
      sidebar_content(_ctx, props) {
        return <View api={api} session_id={props.session_id} />
      },
    },
  })
}

const plugin: BuiltinTuiPlugin = { id, tui }

export default plugin