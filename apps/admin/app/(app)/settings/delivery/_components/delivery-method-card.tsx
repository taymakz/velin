"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import {
  InputGroup,
  InputGroupAddon,
} from "@workspace/ui/components/input-group"
import { PriceInput } from "@workspace/ui/components/price-input"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { normalizePersianDigits } from "@workspace/ui/lib/normalize-persian-digits"
import { SectionCard, SectionRow } from "@/components/section"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"

import {
  CARRIER_LABELS,
  DELIVERY_CARRIERS,
  DELIVERY_PAYMENT_LABELS,
  DELIVERY_PAYMENTS,
  findCoverageConflict,
  summarizeCoverage,
  type CoverageEntry,
  type DeliveryCarrier,
  type DeliveryMethod,
  type DeliveryPayment,
} from "@/lib/delivery-settings"

import { CARRIER_ICONS } from "@/components/carrier-icons"
import { CarrierOption } from "./carrier-option"
import { CoverageEditor } from "./coverage-editor"

function toNumber(text: string): number | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  const num = Number(normalizePersianDigits(trimmed))
  return Number.isFinite(num) ? num : null
}

/** Price input with a local draft and silent debounced persist. */
function PriceField({
  id,
  value,
  onSave,
  placeholder,
  unit,
  toman,
}: {
  id: string
  value: string
  onSave: (value: string) => void
  placeholder: string
  unit: string
  /** Show the Toman glyph instead of the unit text (only valid for تومان). */
  toman: boolean
}) {
  // Undefined draft = follow the store (picks up hydrated values after the
  // server snapshot); otherwise the user is editing.
  const [draft, setDraft] = useState<number | null | undefined>(undefined)

  const save = useDebouncedCallback(
    (next: number | null) => {
      onSave(next === null ? "" : String(next))
    },
    { delay: 500, maxWait: 3000 }
  )

  return (
    <InputGroup className="w-full sm:w-64">
      <InputGroupAddon align="inline-end">
        {toman ? <TomanIcon /> : unit}
      </InputGroupAddon>
      <PriceInput
        id={id}
        data-slot="input-group-control"
        value={draft === undefined ? toNumber(value) : draft}
        onValueChange={(next) => {
          setDraft(next)
          save.call(next)
        }}
        onBlur={() => save.flush()}
        min={0}
        placeholder={placeholder}
        className="flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent"
      />
    </InputGroup>
  )
}

export function DeliveryMethodCard({
  method,
  methods,
  unit,
  toman,
  onPatch,
  onRemove,
}: {
  method: DeliveryMethod
  /** All methods - used to reject overlapping coverage on the same carrier. */
  methods: DeliveryMethod[]
  /** Currency label shown next to money inputs. */
  unit: string
  /** Show the Toman glyph instead of the unit text. */
  toman: boolean
  onPatch: (patch: Partial<DeliveryMethod>) => void
  onRemove: () => void
}) {
  const Icon = CARRIER_ICONS[method.carrier]
  const [coverageError, setCoverageError] = useState<string | null>(null)
  const nationwide = method.coverage.length === 0

  const handleCoverageChange = (coverage: CoverageEntry[]) => {
    const conflict = findCoverageConflict(
      methods,
      method.carrier,
      coverage,
      method.id
    )
    if (conflict) {
      // Don't save: the controlled pickers snap back to the stored value on
      // the re-render this error triggers.
      setCoverageError(
        `این محدوده با «${CARRIER_LABELS[conflict.carrier]}» تداخل دارد.`
      )
      return
    }
    setCoverageError(null)
    onPatch({ coverage })
  }

  const handleCarrierChange = (carrier: DeliveryCarrier) => {
    setCoverageError(null)
    onPatch({ carrier })
  }

  return (
    <SectionCard>
      <div className="flex items-center justify-between gap-2 p-4">
        <span className="flex min-w-0 items-center gap-2">
          <Icon className="size-5 shrink-0" />
          <span className="truncate text-sm font-medium">
            {CARRIER_LABELS[method.carrier]}
          </span>
          <Badge variant={method.enabled ? "success" : "secondary"}>
            {method.enabled ? "فعال" : "غیرفعال"}
          </Badge>
        </span>
        <DeleteConfirmDialog
          trigger={
            <button
              type="button"
              aria-label={`حذف ${CARRIER_LABELS[method.carrier]}`}
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          }
          title="حذف روش ارسال"
          description={`«${CARRIER_LABELS[method.carrier]}» حذف شود؟ این عمل قابل بازگشت نیست.`}
          onConfirm={onRemove}
        />
      </div>

      <SectionRow
        label="شرکت حمل"
        description="سرویس ارسال این روش."
        htmlFor={`carrier-${method.id}`}
      >
        <Select
          value={method.carrier}
          onValueChange={(value) =>
            handleCarrierChange(value as DeliveryCarrier)
          }
        >
          <SelectTrigger id={`carrier-${method.id}`} className="w-44 shrink-0">
            <SelectValue>
              <CarrierOption carrier={method.carrier} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {DELIVERY_CARRIERS.map((carrier) => (
              <SelectItem key={carrier} value={carrier}>
                <CarrierOption carrier={carrier} />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>

      <SectionRow
        label="هزینه ارسال"
        description="مبلغی که مشتری برای این روش می‌پردازد."
        htmlFor={`price-${method.id}`}
      >
        <PriceField
          id={`price-${method.id}`}
          value={method.price}
          onSave={(price) => onPatch({ price })}
          placeholder="45000"
          unit={unit}
          toman={toman}
        />
      </SectionRow>

      <SectionRow
        label="حداقل مبلغ سفارش"
        description="سبدهای کمتر از این مبلغ نمی‌توانند این روش را انتخاب کنند."
        htmlFor={`min-price-${method.id}`}
      >
        <PriceField
          id={`min-price-${method.id}`}
          value={method.minPrice}
          onSave={(minPrice) => onPatch({ minPrice })}
          placeholder="0"
          unit={unit}
          toman={toman}
        />
      </SectionRow>

      <SectionRow
        label="نحوه پرداخت"
        description="آنلاین، درب منزل یا هر دو."
        htmlFor={`payment-${method.id}`}
      >
        <Select
          value={method.payment}
          onValueChange={(value) =>
            onPatch({ payment: value as DeliveryPayment })
          }
        >
          <SelectTrigger id={`payment-${method.id}`} className="w-44 shrink-0">
            <SelectValue>{DELIVERY_PAYMENT_LABELS[method.payment]}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {DELIVERY_PAYMENTS.map((payment) => (
              <SelectItem key={payment} value={payment}>
                {DELIVERY_PAYMENT_LABELS[payment]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>

      <SectionRow
        label="محدوده پوشش"
        description="چند استان و شهر انتخاب کنید؛ خالی یعنی سراسری."
        badge={
          <Badge variant={nationwide ? "secondary" : "outline"}>
            {summarizeCoverage(method.coverage)}
          </Badge>
        }
      >
        <div className="w-full space-y-1.5 sm:w-72">
          <CoverageEditor
            value={method.coverage}
            onChange={handleCoverageChange}
          />
          {coverageError ? (
            <p className="text-xs text-destructive">{coverageError}</p>
          ) : null}
        </div>
      </SectionRow>

      <SectionRow
        label="فعال"
        description="روش‌های غیرفعال به مشتری نمایش داده نمی‌شوند."
      >
        <Switch
          checked={method.enabled}
          onCheckedChange={(checked) => onPatch({ enabled: checked === true })}
        />
      </SectionRow>
    </SectionCard>
  )
}
