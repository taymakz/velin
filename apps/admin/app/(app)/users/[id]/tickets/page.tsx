import { notFound } from "next/navigation"

import { findStoredUserById } from "../../_data/user-store"
import { TicketsTab } from "../_components/tickets-tab"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "کاربر | تیکت‌ها" }

export default async function UserTicketsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = findStoredUserById(id)
  if (!user) notFound()

  return (
    <div className="px-4 pb-6 lg:px-6">
      <TicketsTab initialUser={user} />
    </div>
  )
}
