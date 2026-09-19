"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import {
  BellIcon,
  Building2Icon,
  CheckCheckIcon,
  CheckIcon,
  ChevronDownIcon,
  FileIcon,
  ChevronRightIcon,
  CircleXIcon,
  FlagIcon,
  LoaderCircleIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PencilIcon,
  PanelLeftIcon,
  PhoneIcon,
  PinIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  TrashIcon,
  UserPlusIcon,
} from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Drawer,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu"
import { MobileNumberInput } from "@workspace/ui/components/mobile-number-input"
import { Tip } from "@workspace/ui/components/tooltip"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { Label } from "@workspace/ui/components/label"
import { useSidebar } from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"

import { SidebarToggle } from "@/components/layout/sidebar-toggle"

import { Bubble, BubbleContent } from "./chat-ui/bubble"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "./chat-ui/message-scroller"
import {
  chats,
  chatPriorityLabels,
  chatPriorityDotClass,
  getChat,
  TICKET_CLOSE_REASONS,
  ticketCloseReasonLabels,
  MESSAGE_TEMPLATES,
  type Chat,
  type ChatPriority,
  type ChatMessage,
  type TicketCloseReason,
} from "../_data/chats"
import { Composer } from "./composer"
import { chatAvatarUrl } from "../_data/chats"

/** First strong character decides text direction (Farsi → RTL). Shared with
    the composer's draft logic. */
function draftDirection(text: string): "rtl" | "ltr" {
  const m = /([\u0590-\u05FF\u0600-\u06FF])|([A-Za-z])/.exec(text)
  if (!m) return "rtl"
  return m[1] ? "rtl" : "ltr"
}

type ChatFilter = "mine" | "unassigned" | "all"

const FILTERS: { value: ChatFilter; label: string }[] = [
  { value: "mine", label: "مال من" },
  { value: "unassigned", label: "تخصیص‌نیافته" },
  { value: "all", label: "همه" },
]

/** Hoisted - rebuilding Intl formatters per call is expensive. */
const faFormatter = new Intl.NumberFormat("fa-IR")

function toFa(n: number): string {
  return faFormatter.format(n)
}

function ChatAvatar({ chat, className }: { chat: Chat; className?: string }) {
  return (
    <Avatar className={className ?? "size-11"}>
      <AvatarImage src={chat.avatar} alt="" />
      <AvatarFallback className="text-sm">
        {chat.title.charAt(0)}
      </AvatarFallback>
    </Avatar>
  )
}

/** Telegram-style chat list: search, filter tabs (unread + priority), then
    rows with unread badges. The active row is filled like Telegram Web. */
function ChatList({
  activeId,
  closedIds,
  renames,
  deletedIds,
  onSelect,
  onCreateTicket,
  onRename,
  onDelete,
}: {
  activeId?: string
  closedIds: Record<string, boolean>
  renames: Record<string, string>
  deletedIds: Record<string, boolean>
  onSelect: (id: string) => void
  onCreateTicket: () => void
  onRename: (chat: Chat) => void
  onDelete: (id: string) => void
}) {
  const [query, setQuery] = React.useState("")
  // Initial default cascades mine → unassigned → all by open-ticket counts.
  const [filter, setFilter] = React.useState<ChatFilter>(() => {
    if (chats.some((c) => !(c.closed ?? false) && c.assignee === "me"))
      return "mine"
    if (chats.some((c) => !(c.closed ?? false) && !c.assignee))
      return "unassigned"
    return "all"
  })
  const tabsListRef = React.useRef<HTMLDivElement>(null)
  const { state: sidebarState, isMobile: sidebarIsMobile } = useSidebar()
  // No PageHeader here, so the chat header carries the toggle: always on
  // mobile, and on desktop only while the app sidebar is collapsed.
  const showSidebarToggle = sidebarIsMobile || sidebarState === "collapsed"

  // Keep the active tab fully in view, plus a peek of the neighbour on the
  // side we came from - so the user sees there is more in that direction.
  React.useEffect(() => {
    const list = tabsListRef.current?.querySelector<HTMLElement>(
      '[data-slot="tabs-list"]'
    )
    if (!list) return
    const active = list.querySelector<HTMLElement>(
      '[data-slot="tabs-trigger"][data-active]'
    )
    if (!active) return
    const PEEK = 48
    // Rect arithmetic works for both LTR and RTL scroll coords.
    const listRect = list.getBoundingClientRect()
    const itemRect = active.getBoundingClientRect()
    const itemStart = itemRect.left - listRect.left + list.scrollLeft
    const itemEnd = itemStart + itemRect.width
    const start = list.scrollLeft
    const end = start + list.clientWidth
    let next = start
    if (itemEnd + PEEK > end) {
      next = itemEnd + PEEK - list.clientWidth
    }
    if (itemStart - PEEK < start) {
      next = itemStart - PEEK
    }
    // Valid scroll range is [max, 0] in RTL and [0, -max] in LTR.
    const max = list.clientWidth - list.scrollWidth
    next = Math.max(Math.min(0, max), Math.min(next, Math.max(0, -max)))
    list.scrollTo({ left: next, behavior: "smooth" })
  }, [filter])

  const isClosed = (c: Chat) => closedIds[c.id] ?? c.closed ?? false
  const visible = chats.filter((c) => !deletedIds[c.id])
  const filtered = visible
    .filter((c) =>
      filter === "all"
        ? true
        : filter === "mine"
          ? !isClosed(c) && c.assignee === "me"
          : !isClosed(c) && !c.assignee
    )
    .filter((c) =>
      query.trim()
        ? `${c.title} ${c.lastMessage}`
            .toLowerCase()
            .includes(query.toLowerCase())
        : true
    )

  return (
    <div className="flex h-full min-h-0 flex-col bg-background-2">
      <div className="flex items-center gap-2 p-3">
        {showSidebarToggle ? (
          <SidebarToggle className={cn(sidebarIsMobile && "md:hidden")} />
        ) : null}
        <div className="relative flex-1">
          <SearchIcon className="absolute inset-y-0 inset-s-2.5 my-auto size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو…"
            className="rounded-full ps-8"
          />
        </div>
        <Tip label="تیکت جدید">
          <Button
            variant="ghost"
            size="icon"
            aria-label="تیکت جدید"
            onClick={onCreateTicket}
          >
            <PlusIcon className="size-5" />
          </Button>
        </Tip>
      </div>

      <div ref={tabsListRef} className="shrink-0">
        <Tabs
          value={filter}
          onValueChange={(value) => setFilter(value as ChatFilter)}
          variant="line"
        >
          <TabsList
            aria-label="فیلتر گفتگوها"
            className="scrollbar-none overflow-x-auto px-3 [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map((f) => {
              const open = (c: Chat) => !isClosed(c)
              const count =
                f.value === "all"
                  ? visible.length
                  : f.value === "mine"
                    ? visible.filter((c) => open(c) && c.assignee === "me")
                        .length
                    : visible.filter((c) => open(c) && !c.assignee).length
              return (
                <TabsTrigger key={f.value} value={f.value}>
                  {f.label}
                  <span className="rounded-full bg-muted px-1.5 text-xss text-muted-foreground">
                    {toFa(count)}
                  </span>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>
      </div>

      <div className="min-h-0 flex-1 scrollbar-none overflow-y-auto [&::-webkit-scrollbar]:hidden">
        {filtered.map((chat) => {
          const active = chat.id === activeId
          return (
            <ContextMenu key={chat.id}>
              <ContextMenuTrigger className="block w-full">
                <button
                  type="button"
                  onClick={() => onSelect(chat.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-2.5 text-start transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted/60"
                  )}
                >
                  <ChatAvatar chat={chat} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-medium">
                        {renames[chat.id] ?? chat.title}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          chatPriorityDotClass[chat.priority]
                        )}
                      />
                      <span
                        className={cn(
                          "ms-auto shrink-0 text-[0.6875rem] leading-4",
                          active ? "opacity-90" : "text-muted-foreground"
                        )}
                      >
                        {chat.lastTime}
                      </span>
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "truncate text-xs",
                          active ? "opacity-90" : "text-muted-foreground"
                        )}
                      >
                        {chat.lastMessage}
                      </span>
                      {chat.unread > 0 ? (
                        <span
                          className={cn(
                            "ms-auto flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full px-1 text-[0.6875rem] leading-none font-medium",
                            active
                              ? "bg-primary-foreground text-primary"
                              : "bg-primary text-primary-foreground"
                          )}
                        >
                          {toFa(chat.unread)}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </button>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-44">
                <ContextMenuItem onClick={() => onRename(chat)}>
                  <PencilIcon aria-hidden="true" />
                  تغییر نام گفتگو
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem
                  variant="destructive"
                  onClick={() => onDelete(chat.id)}
                >
                  <TrashIcon aria-hidden="true" />
                  حذف گفتگو
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          )
        })}
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            گفتگویی یافت نشد.
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** Close-as dialog: pick a resolution reason, then the ticket moves to the
    بسته شده history tab. */
function CloseTicketDialog({
  chat,
  open,
  onOpenChange,
  onConfirm,
}: {
  chat: Chat | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (reason: TicketCloseReason) => void
}) {
  const [reason, setReason] = React.useState<TicketCloseReason>("completed")
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>بستن تیکت</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {chat
              ? `گفتگو با «${chat.title}» بسته می‌شود و فقط در تاریخچه قابل مشاهده خواهد بود.`
              : ""}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="space-y-2 px-4 pb-2">
          <RadioGroup
            value={reason}
            onValueChange={(value) => setReason(value as TicketCloseReason)}
          >
            {TICKET_CLOSE_REASONS.map((r) => (
              <Label
                key={r.value}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/50 has-data-[state=checked]:border-ring"
              >
                <RadioGroupItem value={r.value} className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    {ticketCloseReasonLabels[r.value]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {r.desc}
                  </span>
                </span>
              </Label>
            ))}
          </RadioGroup>
        </ResponsiveDialogPanel>
        <ResponsiveDialogFooter className="flex-row gap-2 px-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            انصراف
          </Button>
          <Button
            leadingIcon={CircleXIcon}
            onClick={() => {
              onConfirm(reason)
              onOpenChange(false)
            }}
          >
            بستن تیکت
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** New-ticket dialog (responsive): caller's phone, subject, message and the
 *  urgency level. Mock submit - a real session posts to the ticket API. */
function NewTicketDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [phone, setPhone] = React.useState("")
  const [subject, setSubject] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [priority, setPriority] = React.useState<ChatPriority>("medium")

  const submit = () => {
    // TODO: replace with the real create-ticket mutation.
    onOpenChange(false)
    setPhone("")
    setSubject("")
    setMessage("")
    setPriority("medium")
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>تیکت جدید</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            شماره تماس کاربر و شرح مشکل را وارد کنید تا تیکت ساخته شود.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="space-y-4 px-4 pb-2">
          <div className="space-y-1.5">
            <Label htmlFor="ticket-phone">شماره موبایل</Label>
            <MobileNumberInput
              id="ticket-phone"
              size="lg"
              value={phone}
              onValueChange={setPhone}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ticket-subject">موضوع</Label>
            <Input
              id="ticket-subject"
              size="lg"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثلاً: تأخیر در ارسال سفارش"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ticket-message">پیام</Label>
            <Textarea
              id="ticket-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="شرح مشکل یا درخواست کاربر…"
              rows={4}
            />
          </div>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">سطح فوریت</legend>
            <RadioGroup
              value={priority}
              onValueChange={(value) => setPriority(value as ChatPriority)}
              className="flex gap-2"
            >
              {(Object.keys(chatPriorityLabels) as ChatPriority[]).map((p) => (
                <Label
                  key={p}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border/60 p-2.5 text-sm transition-colors hover:bg-muted/50 has-data-[state=checked]:border-ring"
                >
                  <RadioGroupItem value={p} />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      chatPriorityDotClass[p]
                    )}
                  />
                  {chatPriorityLabels[p]}
                </Label>
              ))}
            </RadioGroup>
          </fieldset>
        </ResponsiveDialogPanel>
        <ResponsiveDialogFooter className="grid grid-cols-2 gap-2 px-4 sm:flex sm:flex-row">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            انصراف
          </Button>
          <Button
            leadingIcon={PlusIcon}
            className="w-full sm:w-auto"
            onClick={submit}
          >
            ایجاد تیکت
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** The info rail: contact card + actions. All controls are wired -
 *  assignment, priority, notes and reminders live in the parent (so the xl
 *  rail and the mobile drawer share one state), macro clicks insert into
 *  the composer through a window event, and closing opens the reason
 *  dialog. Sections use the Accordion (multiple open). */
function TicketInfoPanel({
  chat,
  assignee,
  priority,
  reminder,
  note,
  onAssignToMe,
  onPriorityChange,
  onNoteChange,
  onToggleReminder,
  onOpenCloseDialog,
}: {
  chat: Chat
  assignee: Chat["assignee"]
  priority: ChatPriority
  reminder: boolean
  note: string
  onAssignToMe: () => void
  onPriorityChange: (priority: ChatPriority) => void
  onNoteChange: (note: string) => void
  onToggleReminder: () => void
  onOpenCloseDialog: () => void
}) {
  const contact = chat.contact
  return (
    <div className="flex h-full min-h-0 scrollbar-none flex-col overflow-y-auto [&::-webkit-scrollbar]:hidden">
      {/* Contact header */}
      <div className="flex flex-col items-center gap-2 border-b border-border/60 p-4 text-center">
        <ChatAvatar chat={chat} className="size-16" />
        <div className="flex items-center gap-1.5">
          <span className="text-base font-semibold">{chat.title}</span>
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              chatPriorityDotClass[priority]
            )}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {contact ? contact.role : chat.subtitle}
        </p>
        <div className="mt-1 flex items-center gap-1">
          <Tip label="نوشتن پاسخ">
            <Button
              variant="ghost"
              size="icon"
              aria-label="نوشتن پاسخ"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("tickets:composer", {
                    detail: { type: "focus" },
                  })
                )
              }
            >
              <MessageCircleIcon className="size-4.5" />
            </Button>
          </Tip>
          <Tip label={reminder ? "حذف یادآور" : "یادآور تیکت"}>
            <Button
              variant={reminder ? "secondary" : "ghost"}
              size="icon"
              aria-label={reminder ? "حذف یادآور" : "یادآور تیکت"}
              aria-pressed={reminder}
              onClick={onToggleReminder}
            >
              <BellIcon
                className={cn(
                  "size-4.5",
                  reminder && "fill-amber-400 text-amber-500"
                )}
              />
            </Button>
          </Tip>
          <Tip label="بستن تیکت">
            <Button
              variant="ghost"
              size="icon"
              aria-label="بستن تیکت"
              onClick={onOpenCloseDialog}
            >
              <CircleXIcon className="size-4.5" />
            </Button>
          </Tip>
        </div>
      </div>

      {/* Contact details */}
      {contact ? (
        <div className="space-y-2.5 border-b border-border/60 p-4 text-sm">
          <p className="flex items-center gap-2.5">
            <MailIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span dir="ltr" className="truncate">
              {contact.email}
            </span>
          </p>
          <p className="flex items-center gap-2.5">
            <PhoneIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span dir="ltr">{contact.phone}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Building2Icon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            {contact.company}
          </p>
          <p className="flex items-center gap-2.5">
            <MapPinIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            {contact.location}
          </p>
        </div>
      ) : null}

      {/* Sections */}
      <div className="p-3">
        <Accordion defaultValue={["actions"]}>
          <AccordionItem value="actions">
            <AccordionTrigger>اقدامات گفتگو</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={onAssignToMe}
                  disabled={assignee === "me"}
                  className="flex w-full items-center gap-2 rounded-lg p-2 text-sm transition-colors hover:bg-muted/50 disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  <UserPlusIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {assignee === "me" ? "مسئول شماست" : "ارسال به خودم"}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-sm transition-colors hover:bg-muted/50"
                      />
                    }
                  >
                    <FlagIcon
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                    تغییر اولویت
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-40">
                    {(Object.keys(chatPriorityLabels) as ChatPriority[]).map(
                      (p) => (
                        <DropdownMenuItem
                          key={p}
                          disabled={p === priority}
                          onClick={() => onPriorityChange(p)}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-1.5 rounded-full",
                              chatPriorityDotClass[p]
                            )}
                          />
                          {chatPriorityLabels[p]}
                        </DropdownMenuItem>
                      )
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                <button
                  type="button"
                  onClick={onOpenCloseDialog}
                  disabled={chat.closed}
                  className="flex w-full items-center gap-2 rounded-lg p-2 text-sm transition-colors hover:bg-muted/50 disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  <CheckCheckIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  بستن تیکت
                </button>
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="participants">
            <AccordionTrigger>شرکت‌کنندگان</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-1.5">
                {[
                  ...new Set(chat.messages.map((m) => m.sender ?? chat.title)),
                ].map((name) => (
                  <li key={name} className="flex items-center gap-2 text-sm">
                    <Avatar className="size-6">
                      <AvatarImage src={chatAvatarUrl(name)} alt="" />
                      <AvatarFallback className="text-[0.625rem]">
                        {name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    {name}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="macros">
            <AccordionTrigger>پاسخ‌های آماده</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-1">
                {MESSAGE_TEMPLATES.map((template) => (
                  <button
                    key={template.name}
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("tickets:composer", {
                          detail: { type: "insert", text: template.text },
                        })
                      )
                    }
                    className="flex w-full items-center gap-2 rounded-lg p-2 text-start text-sm transition-colors hover:bg-muted/50"
                  >
                    <PencilIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    {template.name}
                  </button>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="note">
            <AccordionTrigger>یادداشت داخلی</AccordionTrigger>
            <AccordionContent>
              <Textarea
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                placeholder="یادداشت فقط برای همکاران…"
                rows={4}
              />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="info">
            <AccordionTrigger>اطلاعات گفتگو</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2">
                <p className="flex justify-between gap-2">
                  <span className="text-muted-foreground">اولویت</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        chatPriorityDotClass[priority]
                      )}
                    />
                    {chatPriorityLabels[priority]}
                  </span>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-muted-foreground">مسئول</span>
                  <span>
                    {assignee === "me" ? "شما" : (assignee ?? "تخصیص‌نیافته")}
                  </span>
                </p>
                <p className="flex justify-between gap-2">
                  <span className="text-muted-foreground">وضعیت</span>
                  <span>{chat.closed ? "بسته شده" : "باز"}</span>
                </p>
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="previous">
            <AccordionTrigger>گفتگوهای پیشین</AccordionTrigger>
            <AccordionContent>
              <p className="text-xs text-muted-foreground">
                گفتگوی پیشینی ثبت نشده است.
              </p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}

/** The conversation pane: header, pinned bar, message scroller, composer. */
function Conversation({
  chat,
  onOpenCloseDialog,
  panelProps,
}: {
  chat: Chat
  onOpenCloseDialog: () => void
  /** Shared info-panel state from TicketsChat, so the drawer edits the same
   *  note/assignment/priority the desktop rail shows. */
  panelProps: Omit<
    React.ComponentProps<typeof TicketInfoPanel>,
    "chat" | "onOpenCloseDialog"
  >
}) {
  // Mobile info drawer (the xl rail's mirror).
  const [infoOpen, setInfoOpen] = React.useState(false)
  // Simulated fetch - opening a chat shows skeletons for 2s.
  const [loading, setLoading] = React.useState(true)
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const viewportRef = React.useRef<HTMLDivElement>(null)

  // Pin to the bottom: virtualized items report placeholder heights on the
  // first pass, so settle twice after layout normalizes.
  const smoothRef = React.useRef(false)

  React.useEffect(() => {
    smoothRef.current = false
    setLoading(true)
    setMessages([])
    const t = setTimeout(() => {
      setMessages(chat.messages)
      setLoading(false)
    }, 2000)
    return () => clearTimeout(t)
  }, [chat.id, chat.messages])

  // content-visibility items render lazily: keep pinning until the
  // scroll height stabilizes. Interval cleared on unmount/chat change.
  // Chat switches jump instantly; new messages glide.
  React.useEffect(() => {
    if (loading) return
    const viewport = viewportRef.current
    const pin = (smooth: boolean) => {
      if (!viewport) return
      viewport.scrollTo({
        top: viewport.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      })
    }
    pin(false)
    let tries = 0
    const iv = setInterval(() => {
      pin(smoothRef.current)
      if (++tries >= 8) clearInterval(iv)
    }, 150)
    return () => clearInterval(iv)
  }, [viewportRef, loading, messages.length])

  const send = (text: string, files: File[]) => {
    // Mock only - a real session would push through the Telegram Bot API.
    smoothRef.current = true
    const now = new Date()
    setMessages((current) => [
      ...current,
      {
        id: `msg-local-${now.getTime()}`,
        text,
        time: `${now.getHours().toString().padStart(2, "0")}:${now
          .getMinutes()
          .toString()
          .padStart(2, "0")}`,
        outgoing: true,
        attachments: files.map((f) => f.name),
      },
    ])
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header - mobile only. From md up the info rail carries the
          identity and every action, so a header would be an empty bar.
          Below xl the panel button opens the info drawer; the 3-dot menu
          is gone since the panel covers pin/close/delete. */}
      <div className="flex shrink-0 items-center gap-3 border-b border-border/60 bg-background-2 p-2.5 xl:hidden">
        <Tip label="بازگشت به گفتگوها">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            nativeButton={false}
            aria-label="بازگشت به گفتگوها"
            render={<Link href="/tickets" aria-label="بازگشت به گفتگوها" />}
          >
            <ChevronRightIcon className="size-5" />
          </Button>
        </Tip>
        <ChatAvatar chat={chat} className="size-9 md:hidden" />
        <div className="flex min-w-0 flex-col md:hidden">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium">{chat.title}</span>
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                chatPriorityDotClass[chat.priority]
              )}
            />
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {chatPriorityLabels[chat.priority]} · {chat.subtitle}
          </span>
        </div>
        <div className="ms-auto">
          <Tip label="اطلاعات مخاطب">
            <Button
              variant="ghost"
              size="icon"
              aria-label="اطلاعات مخاطب"
              onClick={() => setInfoOpen(true)}
            >
              <PanelLeftIcon className="size-5" />
            </Button>
          </Tip>
        </div>
      </div>

      {/* Info drawer (below xl): the same panel as the desktop rail. */}
      {/* position lives on the root so swipe-to-close runs on the x-axis. */}
      <Drawer open={infoOpen} onOpenChange={setInfoOpen} position="left">
        <DrawerPopup position="left" className="w-85 max-w-[85vw]">
          <DrawerHeader className="border-b border-border/60">
            <DrawerTitle className="text-base">اطلاعات مخاطب</DrawerTitle>
          </DrawerHeader>
          <DrawerPanel className="p-0">
            <TicketInfoPanel
              chat={chat}
              {...panelProps}
              onOpenCloseDialog={() => {
                setInfoOpen(false)
                onOpenCloseDialog()
              }}
            />
          </DrawerPanel>
        </DrawerPopup>
      </Drawer>

      {/* Pinned message */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border/60 bg-background-2 px-4 py-2">
        <PinIcon className="size-4 shrink-0 text-sky-500" />
        <span className="truncate text-xs text-muted-foreground">
          پیام سنجاق‌شده - لطفاً پیش از ارسال، راهنمای پشتیبانی را بخوانید.
        </span>
      </div>

      {/* Messages */}
      <div className="bg-background-1 min-h-0 flex-1">
        <MessageScrollerProvider>
          <MessageScroller>
            <MessageScrollerViewport
              ref={viewportRef}
              className="scrollbar-none p-4 [&::-webkit-scrollbar]:hidden"
            >
              <MessageScrollerContent className="**:data-message-scroller-spacer:hidden [&>*:first-child]:mt-auto">
                {loading ? (
                  <div className="flex flex-1 items-center justify-center pb-10">
                    <LoaderCircleIcon
                      aria-hidden="true"
                      className="size-6 animate-spin text-muted-foreground"
                    />
                    <span className="sr-only">در حال بارگذاری پیام‌ها…</span>
                  </div>
                ) : (
                  messages.map((message, i) => (
                    <MessageScrollerItem
                      key={message.id}
                      scrollAnchor={i === messages.length - 1}
                    >
                      {/* Bubbles carry the whole message - no per-message
                            avatar; sender identity lives in the info rail. */}
                      <div className="flex min-w-0 flex-col gap-1">
                        <div
                          className={cn(
                            "flex w-full items-start",
                            message.outgoing ? "justify-start" : "justify-end"
                          )}
                        >
                          <div
                            className={cn(
                              "flex max-w-[75%] min-w-0 flex-col gap-1",
                              message.outgoing ? "items-start" : "items-end"
                            )}
                          >
                            <Bubble
                              variant={message.outgoing ? "tinted" : "muted"}
                              align="start"
                              className="max-w-none"
                            >
                              <BubbleContent
                                dir={draftDirection(message.text)}
                                className="text-sm leading-6"
                              >
                                {message.text}
                              </BubbleContent>
                              {message.attachments?.length ? (
                                <div className="flex flex-wrap gap-1">
                                  {message.attachments.map((name) => (
                                    <span
                                      key={name}
                                      className="bg-background-1/60 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xss text-muted-foreground"
                                    >
                                      <FileIcon
                                        className="size-3"
                                        aria-hidden="true"
                                      />
                                      {name}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </Bubble>
                            <span className="flex items-center gap-1.5 px-1 text-xss text-muted-foreground">
                              <span dir="ltr">{message.time}</span>
                              {message.outgoing ? (
                                <CheckIcon className="size-3 text-sky-500" />
                              ) : null}
                            </span>
                          </div>
                        </div>
                      </div>
                    </MessageScrollerItem>
                  ))
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton direction="end" />
          </MessageScroller>
        </MessageScrollerProvider>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-border/60 bg-background-2 p-2.5">
        <Composer onSend={send} />
      </div>
    </div>
  )
}

/** Right-click rename dialog: a plain input over the chat title. */
function RenameChatDialog({
  chat,
  onClose,
  onSave,
}: {
  chat: Chat | null
  onClose: () => void
  onSave: (title: string) => void
}) {
  const [title, setTitle] = React.useState("")
  React.useEffect(() => {
    if (chat) setTitle(chat.title)
  }, [chat])
  return (
    <ResponsiveDialog
      open={chat !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>تغییر نام گفتگو</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            نام نمایشی این گفتگو در فهرست تغییر می‌کند.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="px-4 pb-2">
          <Input
            aria-label="نام گفتگو"
            size="lg"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </ResponsiveDialogPanel>
        <ResponsiveDialogFooter className="flex-row gap-2 px-4">
          <Button variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button
            onClick={() => {
              if (chat && title.trim()) onSave(title.trim())
              onClose()
            }}
            disabled={!title.trim()}
          >
            ذخیره
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Full-bleed Telegram-web-style shell: two independent scroll columns, the
    page shell itself never scrolls. Route-driven (`/tickets/[id]`). */
export function TicketsChat({ chatId }: { chatId?: string }) {
  const router = useRouter()
  const [closedIds, setClosedIds] = React.useState<Record<string, boolean>>({})
  const [closeDialogOpen, setCloseDialogOpen] = React.useState(false)
  const [newTicketOpen, setNewTicketOpen] = React.useState(false)
  // Per-chat overrides for the info panel actions - shared by the xl rail
  // and the mobile drawer so both views edit one state.
  const [assigneeOverrides, setAssigneeOverrides] = React.useState<
    Record<string, Chat["assignee"]>
  >({})
  const [priorityOverrides, setPriorityOverrides] = React.useState<
    Record<string, ChatPriority>
  >({})
  const [reminders, setReminders] = React.useState<Record<string, boolean>>({})
  const [notes, setNotes] = React.useState<Record<string, string>>({})
  // Right-click actions: per-chat rename and delete.
  const [renames, setRenames] = React.useState<Record<string, string>>({})
  const [deletedIds, setDeletedIds] = React.useState<Record<string, boolean>>(
    {}
  )
  const [renameTarget, setRenameTarget] = React.useState<Chat | null>(null)
  const raw = chatId ? getChat(chatId) : undefined
  const active =
    raw && !deletedIds[raw.id]
      ? { ...raw, title: renames[raw.id] ?? raw.title }
      : undefined

  const infoPanelProps = (chat: Chat) => ({
    assignee:
      chat.id in assigneeOverrides ? assigneeOverrides[chat.id] : chat.assignee,
    priority: priorityOverrides[chat.id] ?? chat.priority,
    reminder: reminders[chat.id] ?? false,
    note: notes[chat.id] ?? "",
    onAssignToMe: () =>
      setAssigneeOverrides((prev) => ({ ...prev, [chat.id]: "me" })),
    onPriorityChange: (priority: ChatPriority) =>
      setPriorityOverrides((prev) => ({ ...prev, [chat.id]: priority })),
    onNoteChange: (note: string) =>
      setNotes((prev) => ({ ...prev, [chat.id]: note })),
    onToggleReminder: () =>
      setReminders((prev) => ({ ...prev, [chat.id]: !prev[chat.id] })),
    onOpenCloseDialog: () => setCloseDialogOpen(true),
  })

  return (
    <div
      data-chat-shell
      className="flex h-dvh min-h-0 overflow-hidden lg:h-[calc(100dvh-2.625rem)]"
    >
      <aside
        className={cn(
          "w-full shrink-0 overflow-hidden border-e border-border/60 md:w-80 lg:w-96",
          chatId ? "hidden md:block" : "block"
        )}
      >
        <ChatList
          activeId={active?.id}
          closedIds={closedIds}
          renames={renames}
          deletedIds={deletedIds}
          onSelect={(id) => router.push(`/tickets/${id}`)}
          onCreateTicket={() => setNewTicketOpen(true)}
          onRename={setRenameTarget}
          onDelete={(id) => setDeletedIds((prev) => ({ ...prev, [id]: true }))}
        />
      </aside>
      <section
        className={cn(
          "min-w-0 flex-1 overflow-hidden",
          active ? "block" : "hidden md:block"
        )}
      >
        {active ? (
          <Conversation
            chat={active}
            onOpenCloseDialog={() => setCloseDialogOpen(true)}
            panelProps={infoPanelProps(active)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <SendIcon className="size-8 opacity-40" />
            <p className="text-sm">یک گفتگو را از فهرست انتخاب کنید.</p>
            <p className="text-xs">{toFa(chats.length)} گفتگوی فعال</p>
          </div>
        )}
      </section>

      {/* Third rail - contact card + actions, large screens only. */}
      {active ? (
        <aside className="hidden w-80 shrink-0 overflow-hidden border-s border-border/60 bg-background-2 xl:block">
          <TicketInfoPanel chat={active} {...infoPanelProps(active)} />
        </aside>
      ) : null}

      <CloseTicketDialog
        chat={active ?? null}
        open={closeDialogOpen}
        onOpenChange={setCloseDialogOpen}
        onConfirm={(reason) => {
          if (active) {
            setClosedIds((prev) => ({ ...prev, [active.id]: true }))
            void reason
          }
        }}
      />
      <NewTicketDialog open={newTicketOpen} onOpenChange={setNewTicketOpen} />
      <RenameChatDialog
        chat={renameTarget}
        onClose={() => setRenameTarget(null)}
        onSave={(title) =>
          renameTarget &&
          setRenames((prev) => ({ ...prev, [renameTarget.id]: title }))
        }
      />
    </div>
  )
}
