import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleExclamation as AlertCircle, CircleCheck as CheckCircle2, ArrowsRotateRight as Loader2, ArrowsRotateRight as RefreshCw, CloudSlash as WifiOff, Xmark as X } from '@gravity-ui/icons';
import { useTranslation } from 'react-i18next';
import {
  getSyncStatus,
  onSyncStatusChange,
  retrySync,
  type SyncStatus,
} from '../lib/sync/engine';
import { cn } from '../lib/utils';

/**
 * Sync status in the top bar: a quiet icon while everything is saved, a labelled
 * pill when offline, syncing, waiting or failing. It used to float over the
 * bottom-right corner, where it covered the task panel's Complete button.
 */
export function SyncCenter() {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState<SyncStatus>(() => getSyncStatus());
  const [open, setOpen] = useState(false);

  const root = useRef<HTMLDivElement>(null);

  useEffect(() => onSyncStatusChange(setStatus), []);

  // The panel closes like a menu: on Escape and on a press outside it.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    const onPointerDown = (event: PointerEvent) => {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const lastSyncedLabel = useMemo(() => {
    if (!status.lastSyncedAt) return t('common:sync.never');
    return new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(status.lastSyncedAt));
  }, [i18n.language, status.lastSyncedAt, t]);

  const label = !status.online
    ? t('common:sync.offline')
    : status.phase === 'syncing'
      ? t('common:sync.syncing')
      : status.phase === 'error'
        ? t('common:sync.error')
        : status.pendingCount > 0
          ? t('common:sync.pending', { count: status.pendingCount })
          : t('common:sync.synced');

  const Icon = !status.online
    ? WifiOff
    : status.phase === 'syncing'
      ? Loader2
      : status.phase === 'error'
        ? AlertCircle
        : CheckCircle2;
  // All saved and online: the icon alone says it. Anything else is worth words.
  const quiet = status.online && status.phase !== 'syncing' && status.phase !== 'error' && status.pendingCount === 0;

  return (
    <div ref={root} className="relative flex shrink-0 items-center" data-testid="sync-center">
      {open && (
        <section
          className="absolute end-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-panel border border-border bg-overlay p-4 text-start text-overlay-foreground shadow-lg"
          aria-label={t('common:sync.title')}
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-sm font-semibold">{t('common:sync.title')}</h2>
              <p className="mt-1 text-xs text-muted">{t('common:sync.description')}</p>
            </div>
            <button
              type="button"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted hover:bg-default-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              onClick={() => setOpen(false)}
              aria-label={t('common:sync.close')}
            >
              <X className="size-4" />
            </button>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">{t('common:sync.status')}</dt>
            <dd className="m-0 text-right font-medium">{label}</dd>
            <dt className="text-muted">{t('common:sync.pendingLabel')}</dt>
            <dd className="m-0 text-right font-medium">{status.pendingCount}</dd>
            <dt className="text-muted">{t('common:sync.lastSynced')}</dt>
            <dd className="m-0 text-right font-medium">{lastSyncedLabel}</dd>
          </dl>

          {status.error && (
            <p className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
              {status.error}
            </p>
          )}

          <button
            type="button"
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-control bg-accent px-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!status.online || status.phase === 'syncing'}
            onClick={() => void retrySync()}
          >
            <RefreshCw className="size-4" />
            {t('common:sync.retry')}
          </button>
        </section>
      )}

      <button
        type="button"
        className={cn(
          'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
          quiet ? 'w-8 text-muted hover:bg-default hover:text-foreground' : 'px-2.5',
          status.phase === 'error'
            ? 'bg-danger/10 text-danger'
            : !quiet && 'bg-default text-foreground',
        )}
        onClick={() => setOpen(current => !current)}
        aria-expanded={open}
        aria-label={`${t('common:sync.title')}: ${label}`}
        title={label}
      >
        <Icon className={cn('size-4', status.phase === 'syncing' && 'animate-spin motion-reduce:animate-none')} />
        {!quiet && <span className="hidden sm:inline">{label}</span>}
      </button>
      <span className="sr-only" role="status" aria-live="polite">{label}</span>
    </div>
  );
}
