"use client"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"

export type SearchOption = { id: string; label: string }

/** Searchable single-select - the same combobox the delivery coverage
    editor runs, without the multi chips. Shared by the product create form
    and the detail page. */
export function SearchSelect({
  id,
  items,
  value,
  onChange,
  placeholder,
  emptyText,
  size = "default",
}: {
  id: string
  items: SearchOption[]
  value: SearchOption | null
  onChange: (item: SearchOption | null) => void
  placeholder: string
  emptyText: string
  size?: "sm" | "default" | "lg"
}) {
  return (
    <Combobox
      items={items}
      itemToStringLabel={(item: SearchOption) => item.label}
      value={value}
      onValueChange={(item) => onChange(item ?? null)}
    >
      <ComboboxInputGroup size={size}>
        <ComboboxInput id={id} placeholder={placeholder} />
        <ComboboxIcon />
      </ComboboxInputGroup>
      <ComboboxContent>
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(item: SearchOption) => (
            <ComboboxItem key={item.id} value={item}>
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
