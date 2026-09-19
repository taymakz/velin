"use client"

import * as React from "react"
import Link from "next/link"

import { Badge } from "@workspace/ui/components/badge"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"

import {
  roleBadgeClass,
  roleLabels,
  statusDotClass,
  statusLabels,
  type UserStatus,
  type UserRole,
} from "../_data/users"

/** Shared link-or-span wrapper so the cell renders plain for non-users. */
function CellWrap({
  link,
  href,
  className,
  ariaLabel,
  children,
}: {
  link: boolean
  href: string
  className?: string
  ariaLabel?: string
  children: React.ReactNode
}) {
  return link ? (
    <Link href={href} aria-label={ariaLabel} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  )
}

/** Shared user cell: avatar (size-7) + status dot, then two rows -
    the linked full name with its per-role badge on the first line, and
    everything else (phone, status icons) muted on the second. Used by the
    users, orders and finance tables. */
export function UserCell({
  userId,
  name,
  status,
  phone,
  role,
  nameNode,
  afterName,
  href,
  link = true,
}: {
  userId: string
  name: string
  status: UserStatus
  /** Phone line on the second row (finance style). */
  phone?: string
  /** Per-role badge next to the name (users style). */
  role?: UserRole
  /** Query for name highlighting (searchable tables). */
  highlight?: string
  /** Fully-rendered name node; overrides `name` + `highlight`. */
  nameNode?: React.ReactNode
  /** Extra muted content on the second row (e.g. telegram state). */
  afterName?: React.ReactNode
  /** Link target override - defaults to the user profile `/users/{id}`. */
  href?: string
  /** False renders a plain name (no link) - for non-user visitors. */
  link?: boolean
}) {
  const target = href ?? `/users/${userId}`
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <CellWrap
        link={link}
        href={target}
        ariaLabel={`مشاهده پروفایل ${name}`}
        className="relative shrink-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar className="size-7">
          <AvatarFallback className="text-xs">{name.charAt(0)}</AvatarFallback>
          <span
            aria-hidden="true"
            className={`absolute inset-s-0 bottom-0 size-1.5 rounded-full ${statusDotClass[status]}`}
          />
          <span className="sr-only">{statusLabels[status]}</span>
        </Avatar>
      </CellWrap>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <CellWrap
            link={link}
            href={target}
            className="truncate leading-5 font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {nameNode ?? name}
          </CellWrap>
          {role ? (
            <Badge
              className={`shrink-0 border-transparent px-1.5 py-0 text-xss ${roleBadgeClass[role]}`}
            >
              {roleLabels[role]}
            </Badge>
          ) : null}
        </span>
        {afterName || phone ? (
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {afterName}
            {phone ? (
              <span dir="ltr" className="truncate text-right tabular-nums">
                {phone}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
    </div>
  )
}
