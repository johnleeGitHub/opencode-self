import { onCleanup } from "solid-js"
import { useEvent } from "../context/event"

const NOTIFICATION_ICON = "https://opencode.ai/favicon.ico"

type NotifyPermission = "default" | "granted" | "denied"

function checkPermission(): NotifyPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "denied"
  return Notification.permission
}

async function requestPermission(): Promise<NotifyPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) return "denied"
  if (Notification.permission === "granted") return "granted"
  if (Notification.permission === "denied") return "denied"
  const result = await Notification.requestPermission()
  return result
}

function sendNotification(title: string, body: string) {
  if (checkPermission() !== "granted") return
  try {
    new Notification(title, { body, icon: NOTIFICATION_ICON })
  } catch {
    // Notification API not available
  }
}

export function useDesktopNotifications() {
  const event = useEvent()
  let granted = false

  const offToolCompleted = event.on("tool.completed", (evt) => {
    if (!granted) return
    sendNotification("Tool Completed", evt.properties.toolName ?? "A tool finished executing")
  })

  const offPermission = event.on("permission.asked", () => {
    if (!granted) return
    sendNotification("Permission Needed", "OpenCode needs your permission to continue")
  })

  const offSessionDone = event.on("session.status", (evt) => {
    if (!granted) return
    if (evt.properties.status.type === "idle") {
      sendNotification("Session Complete", "The current session has finished")
    }
  })

  void requestPermission().then((p) => { granted = p === "granted" })

  onCleanup(() => {
    offToolCompleted()
    offPermission()
    offSessionDone()
  })
}