import { TicketsChat } from "./_components/tickets-chat"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تیکت‌ها" }

export default function TicketsPage() {
  return <TicketsChat />
}
