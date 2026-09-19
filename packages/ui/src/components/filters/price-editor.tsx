"use client"

import { Button } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
} from "@workspace/ui/components/input-group"
import { PriceInput } from "@workspace/ui/components/price-input"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import type { FilterEditorProps } from "@workspace/ui/components/filters/filters-types"

import { PriceRangeEditor } from "@workspace/ui/components/filters/price-range-editor"

function numOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

/**
 * Toman editor that follows the operator's arity: a single PriceInput for
 * arity-one operators (`gt`, `lt`, …), the two-box range editor for
 * `between`. Partial range bounds stay open-ended downstream.
 */
export function PriceEditor(props: FilterEditorProps) {
  const { operator, value, onValueChange, commit, cancel, back, host, labels } =
    props

  if ((operator?.arity ?? "one") === "range") {
    return <PriceRangeEditor {...props} />
  }

  const current = numOrNull(Array.isArray(value) ? value[0] : value)
  const apply = () => commit(current)

  return (
    <div className="flex min-w-0 flex-col gap-2 p-2">
      <InputGroup>
        <PriceInput
          locale="en-US"
          placeholder="مبلغ"
          value={current}
          onValueChange={(next) => onValueChange(next)}
          onKeyDown={(event) => {
            if (event.key === "Enter") apply()
          }}
          data-slot="input-group-control"
          className="flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent"
        />
        <InputGroupAddon align="inline-end">
          <TomanIcon className="size-4" />
        </InputGroupAddon>
      </InputGroup>
      <div className="flex items-center justify-between gap-2">
        {host === "create" ? (
          <Button variant="ghost" size="sm" onClick={() => back()}>
            {labels.back}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => cancel()}>
            {labels.discard}
          </Button>
          <Button variant="secondary" size="sm" onClick={apply}>
            {labels.apply}
          </Button>
        </div>
      </div>
    </div>
  )
}
