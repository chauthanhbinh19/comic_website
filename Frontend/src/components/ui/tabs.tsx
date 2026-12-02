import * as React from 'react'
import { cn } from '@/lib/utils'

const Ctx = React.createContext<{ value: string; set: (v: string) => void }>({ value: '', set: () => {} })

export function Tabs({ value, onValueChange, defaultValue, className, children }: { value?: string; onValueChange?: (v: string) => void; defaultValue?: string; className?: string; children: React.ReactNode }) {
  const [inner, setInner] = React.useState(defaultValue ?? '')
  const current = value ?? inner
  return (
    <Ctx.Provider value={{ value: current, set: (v) => { setInner(v); onValueChange?.(v) } }}>
      <div className={cn('flex flex-col gap-4', className)}>{children}</div>
    </Ctx.Provider>
  )
}
export function TabsList({ className, ...p }: React.ComponentProps<'div'>) {
  return <div role="tablist" className={cn('inline-flex h-9 w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-[3px] text-muted-foreground', className)} {...p} />
}
export function TabsTrigger({ value, className, children }: { value: string; className?: string; children: React.ReactNode }) {
  const ctx = React.useContext(Ctx)
  const active = ctx.value === value
  return (
    <button type="button" role="tab" aria-selected={active} onClick={() => ctx.set(value)}
      className={cn('inline-flex h-[calc(100%-1px)] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors', active ? 'bg-background text-foreground shadow-sm' : 'hover:text-foreground', className)}>
      {children}
    </button>
  )
}
export function TabsContent({ value, className, children }: { value: string; className?: string; children: React.ReactNode }) {
  const ctx = React.useContext(Ctx)
  return ctx.value === value ? <div role="tabpanel" className={className}>{children}</div> : null
}
