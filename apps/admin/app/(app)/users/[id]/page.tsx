import { redirect } from "next/navigation"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false

export default async function UserDetailIndexPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/users/${id}/overview`)
}
