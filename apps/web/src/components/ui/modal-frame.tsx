import { useEffect, useRef } from 'react';
import { Modal as HeroModal } from '@heroui/react';
import { cn } from '@/lib/utils';
import type { ModalFrameProps } from './types';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * HeroUI modal shell: React Aria ModalOverlay/Modal/Dialog — focus
 * containment, inert background, scroll lock, Escape and outside-press
 * dismissal. The panel keeps the caller's classes, so content looks the same.
 * On open, focus goes to `initialFocusRef` or else the first control (React
 * Aria alone would focus the dialog element itself).
 */
export function ModalFrame({
  open,
  onClose,
  role = 'dialog',
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'data-testid': testId,
  initialFocusRef,
  className,
  dismissable = true,
  children,
}: ModalFrameProps) {
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const target = initialFocusRef?.current ?? contentRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, initialFocusRef]);

  return (
    <HeroModal.Backdrop
      isOpen={open}
      onOpenChange={next => { if (!next) onClose(); }}
      isDismissable={dismissable}
      isKeyboardDismissDisabled={!dismissable}
      className="mindoist-modal-backdrop"
    >
      <HeroModal.Container placement="center" className="mindoist-modal-container">
        <HeroModal.Dialog
          role={role}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          data-testid={testId}
          className={cn('mindoist-modal', className)}
        >
          <div ref={contentRef} className="contents">{children}</div>
        </HeroModal.Dialog>
      </HeroModal.Container>
    </HeroModal.Backdrop>
  );
}
export type { ModalFrameProps } from './types';
