"use client"

import { Button } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
} from "@workspace/ui/components/input-group"
import { PriceInput } from "@workspace/ui/components/price-input"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import type { FilterEditorProps } from "@workspace/ui/components/filters/filters-types"

function numOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

/**
 * Toman range editor for the spend filter: two PriceInputs stacked
 * (flex-col), each with a Toman icon. Partial ranges are allowed - the
 * table treats an empty bound as open-ended.
 */
export function PriceRangeEditor({
  value,
  onValueChange,
  commit,
  cancel,
  back,
  host,
  labels,
}: FilterEditorProps) {
  const values = Array.isArray(value) ? value : []
  const min = numOrNull(values[0])
  const max = numOrNull(values[1])

  const apply = () => commit([min, max])

  return (
    <div className="flex min-w-0 flex-col gap-2 p-2">
      <InputGroup>
        <PriceInput
          locale="en-US"
          placeholder="حداقل"
          value={min}
          onValueChange={(next) => onValueChange([next, max])}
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
      <InputGroup>
        <PriceInput
          locale="en-US"
          placeholder="حداکثر"
          value={max}
          onValueChange={(next) => onValueChange([min, next])}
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
