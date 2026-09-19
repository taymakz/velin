import { redirect } from "next/navigation"

// Moved under the تنظیمات drill-down; old links keep working.
export default function Page() {
  redirect("/settings/permissions")
}
