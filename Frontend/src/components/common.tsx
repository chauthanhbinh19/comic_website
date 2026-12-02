import { useState, type ReactNode } from 'react'
import { AlertCircle, Inbox, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { errMsg } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

export function Spinner({ className }: { className?: string }) {
  return <div className={cn('flex justify-center', className)}><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
}
export function Loading({ rows = 4 }: { rows?: number }) {
  return <div className="space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
}
export function ErrorBox({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
      <AlertCircle className="size-5 shrink-0 text-destructive" />
      <span className="flex-1">{errMsg(error)}</span>
      {retry && <Button size="sm" variant="outline" onClick={retry}>Thử lại</Button>}
    </div>
  )
}
export function Empty({ text = 'Chưa có dữ liệu', children }: { text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
      <Inbox className="size-8 opacity-50" />
      <p>{text}</p>
      {children}
    </div>
  )
}
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
export function Field({ label, error, help, children, className }: { label?: ReactNode; error?: string; help?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      {label && <Label>{label}</Label>}
      {children}
      {help && !error && <p className="text-xs text-muted-foreground">{help}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
export function Confirm({ open, onClose, onConfirm, title, description, confirmText = 'Xác nhận', danger, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; description?: ReactNode; confirmText?: string; danger?: boolean; loading?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button variant={danger ? 'destructive' : 'default'} loading={loading} onClick={onConfirm}>{confirmText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
// run an action behind a confirmation dialog
export function useConfirm() {
  const [state, setState] = useState<{ title: string; description?: ReactNode; danger?: boolean; confirmText?: string; run: () => void } | null>(null)
  const node = state ? (
    <Confirm open title={state.title} description={state.description} danger={state.danger} confirmText={state.confirmText} onClose={() => setState(null)} onConfirm={() => { state.run(); setState(null) }} />
  ) : null
  return { ask: (s: NonNullable<typeof state>) => setState(s), node }
}
export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
