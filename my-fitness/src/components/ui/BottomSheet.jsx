import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) => element.offsetParent !== null || element === document.activeElement,
  );
}

function restoreElementFocus(element) {
  if (!element || !element.isConnected || typeof element.focus !== 'function') return;
  if (!element.disabled) {
    element.focus();
    return;
  }
  const schedule =
    typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame
      : (cb) => setTimeout(cb, 0);
  schedule(() => {
    if (element.isConnected && !element.disabled) {
      element.focus();
    }
  });
}

export default function BottomSheet({
  open = true,
  onClose,
  title,
  description,
  ariaLabel,
  initialFocusRef,
  footer,
  className = '',
  children,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    const frame = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(frame);
      setEntered(false);
    };
  }, [open]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTarget =
      initialFocusRef?.current ??
      closeButtonRef.current ??
      getFocusableElements(panelRef.current)[0] ??
      panelRef.current;

    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length === 0) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panelRef.current?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panelRef.current?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreElementFocus(previousFocusRef.current);
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const sheetContent = (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center transition-opacity duration-200 ease-out motion-reduce:transition-none sm:items-center sm:p-4 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
      style={{
        backgroundColor: 'rgba(8, 5, 15, 0.72)',
        paddingTop: 'calc(1rem + var(--safe-top, 0px))',
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`royal-glass flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] text-text transition-[transform,opacity] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none sm:rounded-[26px] ${
          entered ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        } ${className}`}
      >
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="h-1.5 w-11 rounded-full bg-white/25" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-border/70 px-4 pb-3 pt-1">
          <div className="min-w-0">
            {title && (
              <h2 id={titleId} className="text-lg font-semibold tracking-tight text-text">
                {title}
              </h2>
            )}
            {description && (
              <p id={descriptionId} className="mt-0.5 text-xs text-muted">
                {description}
              </p>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => onClose?.()}
            aria-label="Fechar"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-text transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3"
          style={
            footer
              ? undefined
              : { paddingBottom: 'calc(1rem + var(--safe-bottom, 0px))' }
          }
        >
          {children}
        </div>

        {footer && (
          <div
            className="border-t border-border/70 px-4 pt-3"
            style={{ paddingBottom: 'calc(0.875rem + var(--safe-bottom, 0px))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(sheetContent, document.body);
  }

  return sheetContent;
}
