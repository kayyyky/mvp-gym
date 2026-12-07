import { X } from 'lucide-react'
import { useId } from 'react'
import { Drawer } from 'vaul'

const isBrowser = typeof window !== 'undefined'

export default function BottomSheet({
  open = true,
  onClose,
  title,
  description,
  ariaLabel,
  footer,
  className = '',
  children,
}) {
  const titleId = useId()
  const descriptionId = useId()

  if (!open) return null

  const headerContent = (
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
        type="button"
        onClick={() => onClose?.()}
        aria-label="Fechar"
        className="royal-pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-text transition-colors hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  )

  const bodyContent = (
    <>
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3"
        style={footer ? undefined : { paddingBottom: 'calc(1rem + var(--safe-bottom, 0px))' }}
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
    </>
  )

  // Em SSR/testes estáticos mantém marcação semântica acessível completa
  if (!isBrowser) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        style={{
          backgroundColor: 'rgba(8, 5, 15, 0.72)',
          paddingTop: 'calc(1rem + var(--safe-top, 0px))',
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-label={title ? undefined : ariaLabel}
          aria-describedby={description ? descriptionId : undefined}
          tabIndex={-1}
          className={`royal-glass flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] text-text sm:rounded-[26px] ${className}`}
        >
          <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <span className="h-1.5 w-11 rounded-full bg-white/25" />
          </div>
          {headerContent}
          {bodyContent}
        </div>
      </div>
    )
  }

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose?.()
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay
          className="fixed inset-0 z-50 bg-[#08050f]/75 backdrop-blur-xs"
          style={{ paddingTop: 'calc(1rem + var(--safe-top, 0px))' }}
        />
        <Drawer.Content
          aria-labelledby={title ? titleId : undefined}
          aria-label={title ? undefined : ariaLabel}
          aria-describedby={description ? descriptionId : undefined}
          className={`royal-glass fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] text-text outline-none ${className}`}
        >
          <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
            <Drawer.Handle className="h-1.5 w-11 rounded-full bg-white/30" />
          </div>
          {title ? (
            <Drawer.Title asChild>
              <span className="sr-only">{title}</span>
            </Drawer.Title>
          ) : null}
          {description ? (
            <Drawer.Description asChild>
              <span className="sr-only">{description}</span>
            </Drawer.Description>
          ) : null}
          {headerContent}
          {bodyContent}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
