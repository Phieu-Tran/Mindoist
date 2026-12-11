'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Autocomplete, Button, Kbd, ListBox, Modal, SearchField } from '@heroui/react'
import { Magnifier } from '@gravity-ui/icons'
import type { DomProps } from '../../composites/_dom/dom'
import { useKitI18n } from '../../composites/_i18n/i18n'

export interface CommandItem {
  id: string
  label: string
  /** Kind or place shown at the end of the row: "Page", "User", "Service". */
  hint?: string
  /** Extra words that should match, e.g. an email or an alias. */
  keywords?: string
}

export interface CommandPaletteProps extends DomProps {
  items: CommandItem[]
  onSelect: (item: CommandItem) => void
  /** Dialog heading. */
  title?: string
  placeholder?: string
  /** Text on the trigger button. */
  triggerLabel?: string
  /** Letter opened with Ctrl/⌘; `false` turns the shortcut off. */
  shortcut?: string | false
  /** Rows shown before typing. */
  initialCount?: number
  /** Most rows shown for a query. */
  limit?: number
  /** Extra attributes for the trigger, e.g. a `data-tour` hook. Same as passing them to the component (DOM props go to the trigger). */
  triggerAttributes?: Record<`data-${string}`, string>
  emptyText?: (query: string) => ReactNode
  /** Adds "See all results for …" at the end while there is a query, e.g. to open a search page. */
  onSeeAll?: (query: string) => void
}

/**
 * Fold case, accents, spaces and punctuation so "mai tran", "Mai Trần" and "mai-tran" match, and "da nang" finds
 * "Đà Nẵng" (đ has no accent to strip, so it is mapped). Letters of every script are kept: "東京", "Москва".
 */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')

/** Ctrl+K search across pages and records: a trigger button, a dialog with a search field and a result list (shadcn Command, Tabler search). */
export function CommandPalette({
  items,
  onSelect,
  title: titleProp,
  placeholder,
  triggerLabel,
  shortcut = 'k',
  initialCount = 12,
  limit = 30,
  triggerAttributes,
  emptyText,
  onSeeAll,
  ...rest
}: CommandPaletteProps) {
  const { t } = useKitI18n()
  const title = titleProp ?? t('search.title')
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')

  useEffect(() => {
    if (!shortcut) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === shortcut.toLowerCase()) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut])

  const results = useMemo(() => {
    const n = norm(q)
    if (!n) return items.slice(0, initialCount)
    return items.filter((i) => norm(`${i.label} ${i.hint ?? ''} ${i.keywords ?? ''}`).includes(n)).slice(0, limit)
  }, [items, q, initialCount, limit])

  const close = () => {
    setOpen(false)
    setQ('')
  }

  return (
    <Modal>
      <Button {...rest} variant="secondary" size="sm" className="w-full max-w-72 justify-start text-default" onPress={() => setOpen(true)} aria-keyshortcuts={shortcut ? `Control+${shortcut.toUpperCase()}` : undefined} {...triggerAttributes}>
        <Magnifier />
        <span className="flex-1 text-start">{triggerLabel ?? t('search.trigger')}</span>
        {shortcut && (
          <Kbd className="hidden sm:inline-flex">
            <Kbd.Abbr keyValue="ctrl" />
            <Kbd.Content>{shortcut.toUpperCase()}</Kbd.Content>
          </Kbd>
        )}
      </Button>
      <Modal.Backdrop isOpen={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <Modal.Container placement="top">
          <Modal.Dialog className="sm:max-w-xl">
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="flex flex-col gap-3">
              {/* Autocomplete.Filter ties the field to the list: ↑/↓ move through results while typing, Enter opens one. */}
              <Autocomplete.Filter inputValue={q} onInputChange={setQ}>
                <SearchField aria-label={title} autoFocus>
                  <SearchField.Group>
                    <SearchField.SearchIcon />
                    <SearchField.Input placeholder={placeholder ?? t('search.placeholder')} />
                    <SearchField.ClearButton />
                  </SearchField.Group>
                </SearchField>
                <ListBox
                  aria-label={t('search.results')}
                  className="max-h-96 overflow-auto"
                  onAction={(k) => {
                    if (k === '__all' && onSeeAll) {
                      const query = q
                      close()
                      onSeeAll(query)
                      return
                    }
                    const hit = items.find((i) => i.id === k)
                    if (!hit) return
                    close()
                    onSelect(hit)
                  }}
                  renderEmptyState={() => <p className="p-3 text-sm text-default">{emptyText ? emptyText(q) : t('search.noMatch', { query: q })}</p>}
                >
                  {[
                    ...results.map((i) => (
                      <ListBox.Item key={i.id} id={i.id} textValue={i.label}>
                        <div className="flex w-full items-center justify-between gap-3">
                          <span>{i.label}</span>
                          {i.hint && <span className="text-xs text-default">{i.hint}</span>}
                        </div>
                      </ListBox.Item>
                    )),
                    ...(onSeeAll && q.trim()
                      ? [
                          <ListBox.Item key="__all" id="__all" textValue={t('search.seeAll', { query: q })}>
                            <span className="text-accent">{t('search.seeAll', { query: `“${q.trim()}”` })}</span>
                          </ListBox.Item>,
                        ]
                      : []),
                  ]}
                </ListBox>
              </Autocomplete.Filter>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
