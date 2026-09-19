"use client"

import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

/**
 * Button rendered as a Next `<Link>`: full Button API (variant, size,
 * loading, icons) plus the router props of a Link. `nativeButton` is off
 * and the anchor never underlines - even with `variant="link"` - so
 * button-shaped links stay button-shaped.
 */
export function ButtonLink({
  href,
  prefetch,
  replace,
  scroll,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "render" | "nativeButton"> & {
  href: React.ComponentProps<typeof Link>["href"]
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
}) {
  return (
    <Button
      nativeButton={false}
      render={
        <Link
          href={href}
          prefetch={prefetch}
          replace={replace}
          scroll={scroll}
          className="no-underline"
        />
      }
      {...props}
    />
  )
}

export { ChevronSpreadIcon } from "@workspace/ui/components/icons/chevron-spread"
