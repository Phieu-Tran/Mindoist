'use client'

import type { ReactNode } from 'react'
import { Button, ListBox, SearchField, Select, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { Xmark } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface FilterOption {
  id: string
  label: string
  /** Shown next to the label in segments ("Active 12"). */
  count?: number
}

export interface FilterSelect {
  id: string
  /** Names the select; also the "any" entry when `anyLabel` is not given ("Any role"). */
  label: string
  options: FilterOption[]
  /** "" means no filter. */
  value: string
  onChange: (value: string) => void
  anyLabel?: string
  /** Tailwind width class, default w-40. */
  width?: string
}

export interface FilterBarProps extends DomProps {
  search?: { value: string; onChange: (value: string) => void; placeholder?: string; 'aria-label': string }
  /** One status at a time, with counts: All · Active · Invited. */
  segments?: { 'aria-label': string; options: FilterOption[]; value: string; onChange: (id: string) => void }
  filters?: FilterSelect[]
  /** Shows "Clear filters" while `isFiltered`. */
  onClear?: () => void
  isFiltered?: boolean
  /** At the end of the row: bulk actions, view switch, export. */
  end?: ReactNode
  className?: string
}

const ANY = '__any'

/** Search, a status switch with counts and dropdown filters above a list or table, with one "Clear filters" (Tailwind Plus filters, Tabler table toolbar). */
export function FilterBar({ search, segments, filters, onClear, isFiltered, end, className, ...rest }: FilterBarProps) {
  const { t } = useKitI18n()
  return (
    <div {...rest} className={['flex w-full flex-col gap-3', className].filter(Boolean).join(' ')}>
      {segments && (
        <ToggleButtonGroup
          aria-label={segments['aria-label']}
          size="sm"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[segments.value]}
          onSelectionChange={(k) => {
            const next = [...k][0]
            if (next !== undefined) segments.onChange(String(next))
          }}
          className="max-w-full justify-start self-start overflow-x-auto"
        >
          {segments.options.map((o, i) => (
            <ToggleButton key={o.id} id={o.id}>
              {i > 0 && <ToggleButtonGroup.Separator />}
              {o.label}
              {o.count !== undefined && <span className="ms-1 text-default tabular-nums">{o.count}</span>}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
      {(search || filters?.length || end || (onClear && isFiltered)) && (
        <div className="flex flex-wrap items-center gap-2">
          {search && (
            <SearchField aria-label={search['aria-label']} value={search.value} onChange={search.onChange}>
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input className="w-56 sm:w-64" placeholder={search.placeholder} />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
          )}
          {filters?.map((f) => (
            <Select key={f.id} aria-label={f.label} className={f.width ?? 'w-40'} value={f.value || ANY} onChange={(k) => f.onChange(k === ANY || k == null ? '' : String(k))}>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {[{ id: ANY, label: f.anyLabel ?? t('filter.any', { name: f.label.toLowerCase() }) }, ...f.options].map((o) => (
                    <ListBox.Item key={o.id} id={o.id} textValue={o.label}>
                      {o.label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          ))}
          {onClear && isFiltered && (
            <Button size="sm" variant="ghost" onPress={onClear}>
              <Xmark />
              {t('filter.clear')}
            </Button>
          )}
          {end && <div className="ms-auto flex flex-wrap items-center gap-2">{end}</div>}
        </div>
      )}
    </div>
  )
}
