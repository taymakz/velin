const CHANNEL_NAME = "admin_auth"

type AuthEvent = { type: "logout" } | { type: "login" }

let channel: BroadcastChannel | null = null

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined") return null
  if (!channel) {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME)
    } catch {
      return null
    }
  }
  return channel
}

/** Notify other admin tabs of an auth change (cross-tab logout/login sync). */
export function broadcastAuthEvent(event: AuthEvent): void {
  getChannel()?.postMessage(event)
}

export function subscribeToAuthEvents(
  handler: (event: AuthEvent) => void
): () => void {
  const ch = getChannel()
  if (!ch) return () => {}
  const listener = (e: MessageEvent) => handler(e.data as AuthEvent)
  ch.addEventListener("message", listener)
  return () => ch.removeEventListener("message", listener)
}
