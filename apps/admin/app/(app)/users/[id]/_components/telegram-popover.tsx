"use client"

import * as React from "react"

import { LogosTelegram } from "@workspace/ui/components/icons/logos-telegram"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"

import { buildTelegramInfo, type User } from "../../_data/users"

/** Telegram identity popover - hover on desktop, tap on touch devices. */
export function TelegramPopover({ user }: { user: User }) {
  const isMobile = useIsMobile()
  const info = React.useMemo(() => buildTelegramInfo(user), [user])

  const trigger = (
    <button
      type="button"
      aria-label="مشخصات تلگرام"
      className="inline-flex cursor-default items-center gap-1.5 rounded-md text-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <LogosTelegram className="size-4" />
      متصل
    </button>
  )

  const content = (
    <>
      <div className="flex items-center gap-2.5 border-b px-3 py-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#229ED9]/10">
          <LogosTelegram className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{info.fullName}</span>
          <span
            dir="ltr"
            className="truncate text-right font-mono text-xs text-muted-foreground"
          >
            {info.username}
          </span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">شناسه گفتگو</span>
        <span dir="ltr" className="font-mono text-xs tabular-nums">
          {info.chatId}
        </span>
      </div>
    </>
  )

  if (isMobile) {
    return (
      <Popover>
        <PopoverTrigger render={trigger} />
        <PopoverContent align="start" className="w-72 p-0">
          {content}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <HoverCard>
      <HoverCardTrigger render={trigger} />
      <HoverCardContent align="start" className="w-72 p-0">
        {content}
      </HoverCardContent>
    </HoverCard>
  )
}
