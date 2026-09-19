"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { MobileNumberInput } from "@workspace/ui/components/mobile-number-input"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import {
  isValidIranPhone,
  normalizeIranPhone,
} from "@workspace/ui/lib/iranian-mobile"

import { findOrCreateUserByPhone } from "../../users/_data/user-store"
import { createOrder } from "../_data/order-store"
import { ProductPickerDialog } from "./product-picker-dialog"

/**
 * Header action for the orders page: ghost "سفارش جدید" button. First a
 * responsive dialog asks for the customer's mobile number (same input as the
 * auth phone step); on ادامه the full-screen product picker opens and the
 * confirmed cart becomes a locally-tracked order.
 */
export function CreateOrderButton() {
  const router = useRouter()
  const [phoneOpen, setPhoneOpen] = React.useState(false)
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [phone, setPhone] = React.useState("")
  const [customer, setCustomer] = React.useState<{
    id: string
    name: string
  } | null>(null)

  const reset = () => {
    setPhone("")
    setCustomer(null)
  }

  const valid = isValidIranPhone(phone)

  const handleContinue = () => {
    // Unknown numbers register a fresh (empty) customer - with the real API
    // this becomes a "create user" call.
    const user = findOrCreateUserByPhone(normalizeIranPhone(phone))
    setCustomer({ id: user.id, name: user.name })
    setPhoneOpen(false)
    setPickerOpen(true)
  }

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => {
          reset()
          setPhoneOpen(true)
        }}
      >
        سفارش جدید
      </Button>

      <ResponsiveDialog
        open={phoneOpen}
        onOpenChange={(next) => {
          setPhoneOpen(next)
          if (!next) reset()
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-md">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>سفارش جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              شماره موبایل مشتری را وارد کنید تا سفارش برای او ثبت شود.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="space-y-4">
            <Field>
              <FieldLabel htmlFor="new-order-phone">شماره موبایل</FieldLabel>
              <MobileNumberInput
                id="new-order-phone"
                size="lg"
                value={phone}
                onValueChange={setPhone}
                autoFocus
                onKeyDown={(event) => {
                  if (event.key === "Enter" && valid) {
                    event.preventDefault()
                    handleContinue()
                  }
                }}
              />
            </Field>
          </ResponsiveDialogPanel>

          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={<Button variant="ghost" type="button" />}
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button type="button" disabled={!valid} onClick={handleContinue}>
              ادامه
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>

      <ProductPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        mode="cart"
        title="سفارش جدید"
        description={customer ? `مشتری: ${customer.name}` : undefined}
        onSubmit={(items) => {
          if (!customer) return
          const order = createOrder({ userId: customer.id, lineItems: items })
          toastManager.add({
            title: "سفارش ثبت شد",
            description: `سفارش ${order.id} برای ${customer.name} ساخته شد.`,
            type: "success",
          })
          router.push(`/orders/${order.id}`)
        }}
      />
    </>
  )
}
