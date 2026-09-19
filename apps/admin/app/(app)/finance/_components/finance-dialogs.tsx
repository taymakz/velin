"use client"

import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { BankLogo } from "@workspace/ui/components/bank-logo"
import { CopyButton } from "@workspace/ui/components/copy-button"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import { Input } from "@workspace/ui/components/input"
import { PriceInput } from "@workspace/ui/components/price-input"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Spinner } from "@workspace/ui/components/spinner"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"
import { TomanIcon } from "@workspace/ui/components/toman-icon"

import {
  bankName,
  formatCardNumber,
  formatShaba,
  withdrawalStatusDotClass,
  withdrawalStatusLabels,
  type BankCard,
  type Withdrawal,
  type WithdrawalStatus,
} from "../_data/finance"
import { FinanceUserCell } from "./finance-table"
import { financeUser } from "../_data/finance"

export type WithdrawalPatch = {
  status?: WithdrawalStatus
  bankTransactionId?: string | null
  bankFee?: number | null
  adminNote?: string | null
  rejectReason?: string | null
  completedAt?: Date | null
}

function DetailRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 text-left text-sm font-medium">{children}</span>
    </div>
  )
}

type WithdrawalDraft = {
  status: WithdrawalStatus
  bankTx: string
  fee: number | null
  note: string
  rejecting: boolean
  reason: string
}

function withdrawalDraftInitial(item: Withdrawal): WithdrawalDraft {
  return {
    status: item.status,
    bankTx: item.bankTransactionId ?? "",
    fee: item.bankFee ?? null,
    note: item.adminNote ?? "",
    rejecting: false,
    reason: "",
  }
}

type WithdrawalDraftAction =
  | { type: "reset"; item: Withdrawal }
  | { type: "status"; value: WithdrawalStatus }
  | { type: "bankTx"; value: string }
  | { type: "fee"; value: number | null }
  | { type: "note"; value: string }
  | { type: "rejecting"; value: boolean }
  | { type: "reason"; value: string }

function withdrawalDraftReducer(
  state: WithdrawalDraft,
  action: WithdrawalDraftAction
): WithdrawalDraft {
  switch (action.type) {
    case "reset":
      return withdrawalDraftInitial(action.item)
    case "status":
      return { ...state, status: action.value }
    case "bankTx":
      return { ...state, bankTx: action.value }
    case "fee":
      return { ...state, fee: action.value }
    case "note":
      return { ...state, note: action.value }
    case "rejecting":
      return { ...state, rejecting: action.value }
    case "reason":
      return { ...state, reason: action.value }
  }
}

/** Review flow: inspect → edit status/refs → save, or reject with a reason. */
export function WithdrawalReviewDialog({
  item,
  open,
  onOpenChange,
  onSave,
}: {
  item: Withdrawal
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (patch: WithdrawalPatch) => void
}) {
  const user = financeUser(item.userIndex)

  const [saving, setSaving] = React.useState(false)
  const [draft, dispatch] = React.useReducer(
    withdrawalDraftReducer,
    item,
    withdrawalDraftInitial
  )

  // Fresh slate on every open (the same dialog instance serves all rows).
  const handleOpenChange = (next: boolean) => {
    if (next) dispatch({ type: "reset", item })
    onOpenChange(next)
  }

  const handleSave = () => {
    setSaving(true)
    const patch: WithdrawalPatch = {
      status: draft.status,
      bankTransactionId: draft.bankTx.trim() || null,
      bankFee: draft.fee,
      adminNote: draft.note.trim() || null,
    }
    if (draft.status === "completed" && !item.completedAt) {
      patch.completedAt = new Date()
    }
    onSave(patch)
    toastManager.add({ title: "تغییرات ذخیره شد", type: "success" })
    setSaving(false)
    onOpenChange(false)
  }

  const handleReject = () => {
    if (!draft.reason.trim()) return
    onSave({ status: "rejected", rejectReason: draft.reason.trim() })
    toastManager.add({ title: "درخواست رد شد", type: "success" })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>بررسی درخواست برداشت</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            پس از واریز دستی وجه، شماره تراکنش و کارمزد را ثبت کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4 px-4 pb-2">
          <div className="flex items-center justify-between gap-3">
            <FinanceUserCell
              userId={user.id}
              name={user.name}
              phone={user.phone}
              status={user.status}
            />
            <div className="shrink-0 text-left">
              <div className="text-xss text-muted-foreground">مبلغ</div>
              <div className="inline-flex items-center gap-1 text-xl leading-8 font-semibold tabular-nums">
                {toFaNumber(item.amount)}
                <TomanIcon className="size-4 text-muted-foreground" />
              </div>
            </div>
          </div>

          <dl className="overflow-hidden rounded-[8px] border border-border/60">
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">بانک</dt>
              <dd className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium">
                <BankLogo bankId={item.bankId} />
                {bankName(item.bankId)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">
                شماره کارت
              </dt>
              <dd className="flex min-w-0 items-center gap-1">
                <span dir="ltr" className="font-mono text-sm tabular-nums">
                  {formatCardNumber(item.cardNumber)}
                </span>
                <CopyButton
                  text={item.cardNumber}
                  variant="ghost"
                  size="icon-sm"
                  label="کپی شماره کارت"
                />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">
                صاحب کارت
              </dt>
              <dd className="min-w-0 truncate text-sm font-medium">
                {item.cardHolderName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">
                شماره شبا
              </dt>
              <dd className="flex min-w-0 items-center gap-1">
                <span dir="ltr" className="font-mono text-sm tabular-nums">
                  {formatShaba(item.shaba)}
                </span>
                <CopyButton
                  text={item.shaba}
                  variant="ghost"
                  size="icon-sm"
                  label="کپی شماره شبا"
                />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">
                وضعیت فعلی
              </dt>
              <dd>
                <Badge variant="outline">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${withdrawalStatusDotClass[item.status]}`}
                  />
                  {withdrawalStatusLabels[item.status]}
                </Badge>
              </dd>
            </div>
            {item.rejectReason ? (
              <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
                <dt className="shrink-0 text-xs text-muted-foreground">
                  دلیل رد
                </dt>
                <dd className="min-w-0 text-left text-sm font-medium text-destructive">
                  {item.rejectReason}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
              <dt className="shrink-0 text-xs text-muted-foreground">
                تاریخ ثبت
              </dt>
              <dd className="text-sm tabular-nums">
                {formatDate(item.createdAt, "yyyy/MM/dd HH:mm")}
              </dd>
            </div>
          </dl>

          {draft.rejecting ? (
            <div className="space-y-2">
              <span className="text-xs font-medium">دلیل رد (الزامی)</span>
              <Textarea
                value={draft.reason}
                onChange={(e) =>
                  dispatch({ type: "reason", value: e.target.value })
                }
                maxLength={300}
                rows={3}
                placeholder="دلیل رد درخواست را بنویسید"
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <span className="text-xs font-medium">وضعیت</span>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    dispatch({ type: "status", value: v as WithdrawalStatus })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {withdrawalStatusLabels[draft.status]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger>
                    {(
                      Object.entries(withdrawalStatusLabels) as [
                        WithdrawalStatus,
                        string,
                      ][]
                    ).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <span className="text-xs font-medium">کارمزد بانک (تومان)</span>
                <PriceInput
                  value={draft.fee}
                  onValueChange={(value) => dispatch({ type: "fee", value })}
                  inputMode="numeric"
                  dir="ltr"
                  className="font-mono"
                  placeholder="0"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <span className="text-xs font-medium">شماره تراکنش بانکی</span>
                <Input
                  value={draft.bankTx}
                  onChange={(e) =>
                    dispatch({ type: "bankTx", value: e.target.value })
                  }
                  dir="ltr"
                  className="font-mono"
                  placeholder="1234567890"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <span className="text-xs font-medium">
                  یادداشت ادمین (داخلی)
                </span>
                <Textarea
                  value={draft.note}
                  onChange={(e) =>
                    dispatch({ type: "note", value: e.target.value })
                  }
                  maxLength={1000}
                  rows={2}
                  placeholder="برای کاربر نمایش داده نمی‌شود"
                />
              </div>
            </div>
          )}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="grid grid-cols-2 gap-2 px-4">
          {draft.rejecting ? (
            <>
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  dispatch({ type: "rejecting", value: false })
                  dispatch({ type: "reason", value: "" })
                }}
              >
                بازگشت
              </Button>
              <Button
                variant="destructive"
                type="button"
                disabled={!draft.reason.trim()}
                onClick={handleReject}
              >
                تأیید رد
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                type="button"
                className="text-destructive hover:text-destructive"
                onClick={() => dispatch({ type: "rejecting", value: true })}
              >
                رد کردن
              </Button>
              <Button type="button" disabled={saving} onClick={handleSave}>
                {saving ? <Spinner /> : null}
                ذخیره تغییرات
              </Button>
            </>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Card review: verify the card or reject it with a required reason.
    Verified cards can be deleted through the shared confirm dialog. */
export function CardReviewDialog({
  item,
  open,
  onOpenChange,
  onVerify,
  onReject,
  onDelete,
}: {
  item: BankCard
  open: boolean
  onOpenChange: (open: boolean) => void
  onVerify: () => void
  onReject: (reason: string) => void
  onDelete: () => void
}) {
  const user = financeUser(item.userIndex)
  const [rejecting, setRejecting] = React.useState(false)
  const [reason, setReason] = React.useState("")
  const [acting, setActing] = React.useState(false)

  // Fresh slate on every open, driven by the open event rather than an
  // effect that syncs from props.
  const handleOpenChange = (next: boolean) => {
    if (next) {
      setRejecting(false)
      setReason("")
    }
    onOpenChange(next)
  }

  const pending = item.status === "pending"

  const handleVerify = () => {
    setActing(true)
    onVerify()
    toastManager.add({ title: "کارت تأیید شد", type: "success" })
    setActing(false)
    onOpenChange(false)
  }

  const handleReject = () => {
    if (!reason.trim()) return
    onReject(reason.trim())
    toastManager.add({ title: "کارت رد شد", type: "success" })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>بررسی کارت بانکی</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            مشخصات کارت را با اطلاعات کاربر تطبیق دهید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4 px-4 pb-2">
          <FinanceUserCell
            userId={user.id}
            name={user.name}
            phone={user.phone}
            status={user.status}
          />
          <div className="space-y-2.5 rounded-[8px] bg-muted/40 p-3">
            <DetailRow label="شماره کارت">
              <span className="flex items-center gap-1">
                <span dir="ltr" className="font-mono tabular-nums">
                  {formatCardNumber(item.cardNumber)}
                </span>
                <CopyButton
                  text={item.cardNumber}
                  variant="ghost"
                  size="icon-sm"
                  label="کپی شماره کارت"
                />
              </span>
            </DetailRow>
            <DetailRow label="صاحب کارت">{item.cardHolderName}</DetailRow>
            <DetailRow label="بانک">
              <span className="inline-flex items-center gap-1.5">
                <BankLogo bankId={item.bankId} />
                {bankName(item.bankId)}
              </span>
            </DetailRow>
            <DetailRow label="شماره شبا">
              {item.shaba ? (
                <span className="flex items-center gap-1">
                  <span dir="ltr" className="font-mono tabular-nums">
                    {formatShaba(item.shaba)}
                  </span>
                  <CopyButton
                    text={item.shaba}
                    variant="ghost"
                    size="icon-sm"
                    label="کپی شماره شبا"
                  />
                </span>
              ) : (
                <span className="text-muted-foreground">ثبت نشده</span>
              )}
            </DetailRow>
            <DetailRow label="تاریخ ثبت">
              {formatDate(item.createdAt, "yyyy/MM/dd HH:mm")}
            </DetailRow>
            {item.rejectReason ? (
              <DetailRow label="دلیل رد">
                <span className="text-destructive">{item.rejectReason}</span>
              </DetailRow>
            ) : null}
          </div>

          {rejecting ? (
            <div className="space-y-2">
              <span className="text-xs font-medium">دلیل رد (الزامی)</span>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="دلیل رد کارت را بنویسید"
              />
            </div>
          ) : null}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="grid grid-cols-2 gap-2 px-4">
          {rejecting ? (
            <>
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  setRejecting(false)
                  setReason("")
                }}
              >
                بازگشت
              </Button>
              <Button
                variant="destructive"
                type="button"
                disabled={!reason.trim()}
                onClick={handleReject}
              >
                تأیید رد
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                type="button"
                onClick={() => onOpenChange(false)}
              >
                {pending ? "انصراف" : "بستن"}
              </Button>
              {pending ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    type="button"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setRejecting(true)}
                  >
                    رد کن
                  </Button>
                  <Button
                    type="button"
                    disabled={acting}
                    onClick={handleVerify}
                  >
                    {acting ? <Spinner /> : null}
                    تأیید کارت
                  </Button>
                </div>
              ) : item.status === "verified" ? (
                <DeleteConfirmDialog
                  trigger={
                    <Button variant="destructive" type="button">
                      حذف کارت
                    </Button>
                  }
                  title="حذف کارت؟"
                  description="این کارت برای همیشه حذف می‌شود و دیگر برای برداشت قابل استفاده نیست."
                  confirmLabel="حذف کارت"
                  onConfirm={() => {
                    onDelete()
                    toastManager.add({
                      title: "کارت حذف شد",
                      type: "success",
                    })
                    onOpenChange(false)
                  }}
                />
              ) : null}
            </>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
