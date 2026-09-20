import { FinishBootstrap } from "@/components/auth/finish-bootstrap"

/** Auth is always dark - no light mode, no toggle. A plain `.dark` wrapper
    (not a nested next-themes provider - nesting fights the root provider
    over <html> and the light theme wins) scopes the dark tokens +
    `dark:` variant to this subtree only. Global theme stays untouched. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="dark" style={{ colorScheme: "dark" }}>
      <FinishBootstrap />
      {children}
    </div>
  )
}
