"use client"

import { useMemo, useReducer, useState, useSyncExternalStore } from "react"

import { Form } from "@base-ui/react/form"

import { Badge } from "@workspace/ui/components/badge"
import {
  CardNumberInput,
  ShabaInput,
} from "@workspace/ui/components/bank-input"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { PersianInput } from "@workspace/ui/components/persian-input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import {
  validateIranianCard,
  validateIranianShaba,
  type IranianBank,
} from "@workspace/ui/lib/iranian-bank"
import {
  getBillingSnapshot,
  getServerBillingSnapshot,
  saveBilling,
  subscribeBilling,
  type BillingRecord,
} from "@/lib/billing"

import { SectionRow } from "@/components/section"

/** Labeled field used inside the submit dialog. The error slot takes no
    height until an error appears (this isn't the auth page); spacing between
    label, control, error and the next field is explicit so nothing sticks. */
function DialogField({
  label,
  name,
  htmlFor,
  invalid,
  children,
}: {
  label: string
  name: string
  htmlFor: string
  invalid: boolean
  children: React.ReactNode
}) {
  return (
    <Field
      name={name}
      className="gap-2"
      data-invalid={invalid ? true : undefined}
    >
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      {children}
      <FieldError role="alert" className="-mt-1 mb-1" />
    </Field>
  )
}

type BankDraft = {
  holder: string
  card: string
  shaba: string
  cardBank: IranianBank | undefined
  attempted: boolean
}

type BankDraftAction =
  | { type: "reset"; record: BillingRecord | null }
  | { type: "holder"; value: string }
  | { type: "card"; value: string; bank?: IranianBank }
  | { type: "shaba"; value: string }
  | { type: "attempted" }

function bankDraftInitial(record: BillingRecord | null): BankDraft {
  return {
    holder: record?.holder ?? "",
    card: record?.card ?? "",
    shaba: record?.shaba ?? "",
    cardBank: undefined,
    attempted: false,
  }
}

function bankDraftReducer(
  state: BankDraft,
  action: BankDraftAction
): BankDraft {
  switch (action.type) {
    case "reset":
      return bankDraftInitial(action.record)
    case "holder":
      return { ...state, holder: action.value }
    case "card":
      return { ...state, card: action.value, cardBank: action.bank }
    case "shaba":
      return { ...state, shaba: action.value }
    case "attempted":
      return { ...state, attempted: true }
  }
}

/** Live validity errors: complete-but-invalid fields report immediately
    (they cannot fire mid-typing), like the auth page's phone step. */
function bankFieldErrors(draft: BankDraft) {
  const cardComplete = draft.card.length === 16
  const shabaComplete = draft.shaba.length === 24
  const errors: Partial<Record<"holder" | "card" | "shaba", string>> = {}
  if (cardComplete && !validateIranianCard(draft.card)) {
    errors.card = "شماره کارت معتبر نیست."
  }
  if (shabaComplete && !validateIranianShaba(draft.shaba)) {
    errors.shaba = "شماره شبا معتبر نیست."
  }
  if (draft.attempted) {
    if (!draft.holder.trim()) {
      errors.holder = "نام صاحب حساب الزامی است."
    }
    if (!cardComplete) {
      errors.card = "شماره کارت باید 16 رقم باشد."
    }
    if (!shabaComplete) {
      errors.shaba = "شماره شبا باید 24 رقم باشد."
    }
  }
  return errors
}

/** Submit dialog for the bank account. Owns its draft through a reducer;
    every open starts from the saved record. */
function BankAccountDialog({
  open,
  record,
  onClose,
}: {
  open: boolean
  record: BillingRecord | null
  onClose: () => void
}) {
  const [draft, dispatch] = useReducer(
    bankDraftReducer,
    record,
    bankDraftInitial
  )
  const [saving, setSaving] = useState(false)

  const fieldErrors = bankFieldErrors(draft)
  const formValid =
    Boolean(draft.holder.trim()) &&
    draft.card.length === 16 &&
    draft.shaba.length === 24 &&
    validateIranianCard(draft.card) &&
    validateIranianShaba(draft.shaba)

  const handleOpenChange = (next: boolean) => {
    if (next) dispatch({ type: "reset", record })
    onClose()
  }

  const handleSave = () => {
    dispatch({ type: "attempted" })
    if (!formValid) return
    setSaving(true)
    try {
      saveBilling({
        holder: draft.holder.trim(),
        card: draft.card,
        shaba: draft.shaba,
        status: "pending",
        updatedAt: new Date().toISOString(),
      })
      onClose()
      toastManager.add({ title: "اطلاعات بانکی ثبت شد", type: "success" })
    } finally {
      setSaving(false)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="sm:max-w-sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>ثبت اطلاعات بانکی</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            اطلاعات حساب بانکی شما توسط واحد مالی بررسی می‌شود.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <Form
          errors={fieldErrors}
          onFormSubmit={handleSave}
          className="flex min-h-0 flex-1 flex-col gap-5"
        >
          <ResponsiveDialogPanel className="space-y-5">
            <DialogField
              label="نام صاحب حساب"
              name="holder"
              htmlFor="billing-holder"
              invalid={Boolean(fieldErrors.holder)}
            >
              <PersianInput
                size="lg"
                id="billing-holder"
                value={draft.holder}
                onValueChange={(value) => dispatch({ type: "holder", value })}
                placeholder="نام و نام خانوادگی"
                maxLength={60}
                aria-invalid={Boolean(fieldErrors.holder)}
              />
            </DialogField>

            <DialogField
              label="شماره کارت"
              name="card"
              htmlFor="billing-card"
              invalid={Boolean(fieldErrors.card)}
            >
              <CardNumberInput
                size="lg"
                id="billing-card"
                value={draft.card}
                onValueChange={(value) => dispatch({ type: "card", value })}
                onBankChange={(bank) =>
                  dispatch({ type: "card", value: draft.card, bank })
                }
                aria-invalid={Boolean(fieldErrors.card)}
              />
            </DialogField>

            <DialogField
              label="شماره شبا"
              name="shaba"
              htmlFor="billing-shaba"
              invalid={Boolean(fieldErrors.shaba)}
            >
              <ShabaInput
                size="lg"
                id="billing-shaba"
                value={draft.shaba}
                onValueChange={(value) => dispatch({ type: "shaba", value })}
                aria-invalid={Boolean(fieldErrors.shaba)}
                className="[&_input]:text-sm"
              />
              <p className="text-xs leading-5 text-muted-foreground">
                24 رقم حساب، بدون IR.
              </p>
            </DialogField>
          </ResponsiveDialogPanel>

          <ResponsiveDialogFooter>
            <Button
              type="submit"
              loading={saving}
              disabled={!formValid}
              className="w-full"
              size={"lg"}
            >
              ثبت اطلاعات
            </Button>
          </ResponsiveDialogFooter>
        </Form>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/**
 * Bank account as rows inside the general-info card (not a card of its own):
 * one status row with the register/edit action plus the account dialog.
 */
export function BillingSectionRow() {
  // Live record through the store (server snapshot = null, so no hydration
  // mismatch); the dialog fields stay local until save.
  const recordJson = useSyncExternalStore(
    subscribeBilling,
    getBillingSnapshot,
    getServerBillingSnapshot
  )
  const record = useMemo(
    () => JSON.parse(recordJson) as BillingRecord | null,
    [recordJson]
  )

  const [open, setOpen] = useState(false)

  const handleDemoApprove = () => {
    if (!record) return
    saveBilling({ ...record, status: "approved" })
  }

  return (
    <>
      <SectionRow
        label="حساب بانکی"
        badge={
          !record ? (
            <Badge variant="destructive">ثبت نشده</Badge>
          ) : record.status === "approved" ? (
            <Badge variant="success">تأیید شده</Badge>
          ) : (
            <Badge variant="warning">در انتظار تأیید</Badge>
          )
        }
      >
        <div className="flex shrink-0 items-center gap-2">
          {record?.status === "pending" ? (
            <button
              type="button"
              onClick={handleDemoApprove}
              className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              تأیید آزمایشی
            </button>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            {record ? "ویرایش" : "ثبت اطلاعات"}
          </Button>
        </div>
      </SectionRow>

      <BankAccountDialog
        open={open}
        record={record}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
