"use client"

import * as React from "react"

import type { TLinkElement } from "platejs"

import { type UseVirtualFloatingOptions, flip, offset } from "@platejs/floating"
import { getLinkAttributes } from "@platejs/link"
import {
  type LinkFloatingToolbarState,
  FloatingLinkUrlInput,
  useFloatingLinkEdit,
  useFloatingLinkEditState,
  useFloatingLinkInsert,
  useFloatingLinkInsertState,
} from "@platejs/link/react"
import { cva } from "class-variance-authority"
import { ExternalLink, Link, Text, Unlink } from "lucide-react"
import { KEYS } from "platejs"
import {
  useEditorRef,
  useEditorSelection,
  useFormInputProps,
  usePluginOption,
} from "platejs/react"

import { buttonVariants } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"

const popoverVariants = cva(
  "z-50 w-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-hidden"
)

const inputVariants = cva(
  "flex h-[28px] w-full rounded-md border-none bg-transparent px-1.5 py-1 text-base placeholder:text-muted-foreground focus-visible:ring-transparent focus-visible:outline-none md:text-sm"
)

export function LinkFloatingToolbar({
  state,
}: {
  state?: LinkFloatingToolbarState
}) {
  const activeCommentId = usePluginOption({ key: KEYS.comment }, "activeId")
  const activeSuggestionId = usePluginOption(
    { key: KEYS.suggestion },
    "activeId"
  )

  const floatingOptions: UseVirtualFloatingOptions = React.useMemo(
    () => ({
      middleware: [
        offset(8),
        flip({
          fallbackPlacements: ["bottom-end", "top-start", "top-end"],
          padding: 12,
        }),
      ],
      placement:
        activeSuggestionId || activeCommentId ? "top-start" : "bottom-start",
    }),
    [activeCommentId, activeSuggestionId]
  )

  const insertState = useFloatingLinkInsertState({
    ...state,
    floatingOptions: {
      ...floatingOptions,
      ...state?.floatingOptions,
    },
  })
  const {
    hidden,
    props: insertProps,
    ref: insertRef,
    textInputProps,
  } = useFloatingLinkInsert(insertState)

  const editState = useFloatingLinkEditState({
    ...state,
    floatingOptions: {
      ...floatingOptions,
      ...state?.floatingOptions,
    },
  })
  const {
    editButtonProps,
    props: editProps,
    ref: editRef,
    unlinkButtonProps,
  } = useFloatingLinkEdit(editState)
  const inputProps = useFormInputProps({
    preventDefaultOnEnterKeydown: true,
  })

  if (hidden) return null

  const input = (
    <div className="flex w-82.5 flex-col" dir="rtl" {...inputProps}>
      <div className="flex items-center">
        <div className="flex items-center ps-2 pe-1 text-muted-foreground">
          <Link className="size-4" />
        </div>

        <FloatingLinkUrlInput
          className={inputVariants()}
          dir="ltr"
          placeholder="نشانی پیوند را بچسبانید…"
          data-plate-focus
        />
      </div>
      <Separator className="my-1" />
      <div className="flex items-center">
        <div className="flex items-center ps-2 pe-1 text-muted-foreground">
          <Text className="size-4" />
        </div>
        <input
          className={inputVariants()}
          dir="auto"
          placeholder="متن نمایشی"
          data-plate-focus
          {...textInputProps}
        />
      </div>
    </div>
  )

  const editContent = editState.isEditing ? (
    input
  ) : (
    <div className="box-content flex items-center" dir="rtl">
      <button
        className={buttonVariants({ size: "sm", variant: "ghost" })}
        type="button"
        {...editButtonProps}
      >
        ویرایش پیوند
      </button>

      <Separator orientation="vertical" />

      <LinkOpenButton />

      <Separator orientation="vertical" />

      <button
        className={buttonVariants({
          size: "sm",
          variant: "ghost",
        })}
        type="button"
        {...unlinkButtonProps}
        title="حذف پیوند"
        aria-label="حذف پیوند"
      >
        <Unlink width={18} />
      </button>
    </div>
  )

  return (
    <>
      <div ref={insertRef} className={popoverVariants()} {...insertProps}>
        {input}
      </div>

      <div ref={editRef} className={popoverVariants()} {...editProps}>
        {editContent}
      </div>
    </>
  )
}

function LinkOpenButton() {
  const editor = useEditorRef()
  const selection = useEditorSelection()

  const attributes = React.useMemo(
    () => {
      const entry = editor.api.node<TLinkElement>({
        match: { type: editor.getType(KEYS.link) },
      })
      if (!entry) {
        return {}
      }
      const [element] = entry
      return getLinkAttributes(editor, element)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, selection]
  )

  return (
    <a
      {...attributes}
      className={buttonVariants({
        size: "sm",
        variant: "ghost",
      })}
      onMouseOver={(e) => {
        e.stopPropagation()
      }}
      aria-label="باز کردن پیوند در برگه جدید"
      title="باز کردن پیوند در برگه جدید"
      target="_blank"
    >
      <ExternalLink width={18} />
    </a>
  )
}
