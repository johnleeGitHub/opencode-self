import type { KeyEvent, TuiPlugin, TuiPluginApi, TuiPluginStatus } from "@opencode-ai/plugin/tui"
import type { BuiltinTuiPlugin } from "../builtins"
import { For, createSignal } from "solid-js"

const id = "internal:sidebar-plugins"

function View(props: { api: TuiPluginApi; session_id: string }) {
  const theme = () => props.api.theme.current
  const [list, setList] = createSignal(props.api.plugins.list())
  const [loading, setLoading] = createSignal<Set<string>>(new Set())

  const sorted = () => {
    const items = [...list()]
    items.sort((a, b) => {
      const aInt = a.source === "internal" ? 0 : 1
      const bInt = b.source === "internal" ? 0 : 1
      if (aInt !== bInt) return aInt - bInt
      return a.id.localeCompare(b.id)
    })
    return items
  }

  async function toggle(p: TuiPluginStatus) {
    setLoading((prev) => new Set(prev).add(p.id))
    try {
      const ok = p.active ? await props.api.plugins.deactivate(p.id) : await props.api.plugins.activate(p.id)
      if (!ok) {
        props.api.ui.toast({ variant: "error", message: `Failed to toggle plugin ${p.id}` })
      }
      setList(props.api.plugins.list())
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
      <For each={sorted()}>
        {(p) => (
          <box flexDirection="row" gap={1}>
            <text
              fg={loading().has(p.id) ? theme().textMuted : p.active ? theme().success : theme().textMuted}
              onMouseDown={() => toggle(p)}
              onKeyDown={(key: KeyEvent) => {
                if (key.name === "return") toggle(p)
              }}
            >
              {p.active ? "●" : "○"} {p.id} ({p.source})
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