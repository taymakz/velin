"use client"

import * as React from "react"
import { useState } from "react"
import { Trash2 } from "lucide-react"

import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
  ResponsiveAlertDialogTrigger,
} from "@workspace/ui/components/responsive-alert-dialog"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"

/** Reusable destructive confirmation: centered alert dialog on desktop, a
    bottom drawer on mobile. The action carries no built-in close, so this
    owns the open state and closes after confirming. */
export function DeleteConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "حذف",
  nativeButton = true,
  open: openProp,
  onOpenChange: onOpenChangeProp,
  tooltip,
  onConfirm,
}: {
  /** Element rendered as the dialog trigger (Base UI `render` prop).
      Omit it in controlled mode (`open` + `onOpenChange`). */
  trigger?: React.ReactElement
  title: string
  description: string
  confirmLabel?: string
  /** Set `false` when the trigger isn't a native `<button>` (e.g. a menu
      item) - otherwise Base UI warns about lost button semantics. */
  nativeButton?: boolean
  /** Controlled open state. Pass it when the trigger lives somewhere that
      unmounts this dialog with it - e.g. inside a dropdown menu, where the
      menu's close would take the confirm dialog down with it. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Shows a bottom tooltip with this text on the trigger. */
  tooltip?: string
  onConfirm: () => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const open = openProp ?? uncontrolledOpen
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next)
    onOpenChangeProp?.(next)
  }

  return (
    <ResponsiveAlertDialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <ResponsiveAlertDialogTrigger
                nativeButton={nativeButton}
                render={trigger}
              />
            }
          />
          {tooltip ? (
            <TooltipContent side="bottom">{tooltip}</TooltipContent>
          ) : null}
        </Tooltip>
      ) : null}
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogMedia>
            <Trash2 className="size-6 text-destructive" />
          </ResponsiveAlertDialogMedia>
          <ResponsiveAlertDialogTitle>{title}</ResponsiveAlertDialogTitle>
          <ResponsiveAlertDialogDescription>
            {description}
          </ResponsiveAlertDialogDescription>
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel variant="ghost">
            انصراف
          </ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction
            variant="destructive"
            onClick={() => {
              onConfirm()
              setOpen(false)
            }}
          >
            {confirmLabel}
          </ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )
}
