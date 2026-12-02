import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DialogProps { open: boolean; onOpenChange: (open: boolean) => void; children: React.ReactNode }
const Ctx = React.createContext<{ close: () => void }>({ close: () => {} })

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false) }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onOpenChange])
  if (!open) return null
  return createPortal(<Ctx.Provider value={{ close: () => onOpenChange(false) }}>{children}</Ctx.Provider>, document.body)
}

export function DialogContent({ className, children, wide }: { className?: string; children: React.ReactNode; wide?: boolean }) {
  const { close } = React.useContext(Ctx)
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center">
      <div className="fixed inset-0 bg-black/50" onClick={close} />
      <div role="dialog" aria-modal="true" className={cn('relative z-10 my-8 grid w-full gap-4 rounded-lg border bg-background p-6 shadow-lg', wide ? 'max-w-3xl' : 'max-w-lg', className)}>
        <button type="button" onClick={close} aria-label="Đóng" className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100">
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  )
}
export const DialogHeader = ({ className, ...p }: React.ComponentProps<'div'>) => <div className={cn('flex flex-col gap-1.5', className)} {...p} />
export const DialogTitle = ({ className, ...p }: React.ComponentProps<'h2'>) => <h2 className={cn('text-lg font-semibold leading-none', className)} {...p} />
export const DialogDescription = ({ className, ...p }: React.ComponentProps<'p'>) => <p className={cn('text-sm text-muted-foreground', className)} {...p} />
export const DialogFooter = ({ className, ...p }: React.ComponentProps<'div'>) => <div className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...p} />
