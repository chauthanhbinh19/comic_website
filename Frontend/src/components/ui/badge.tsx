import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const badgeVariants = cva('inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      default: 'border-transparent bg-primary text-primary-foreground',
      secondary: 'border-transparent bg-secondary text-secondary-foreground',
      destructive: 'border-transparent bg-destructive text-white',
      outline: 'text-foreground',
      success: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
      warning: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400',
      info: 'border-transparent bg-sky-500/15 text-sky-700 dark:text-sky-400',
    },
  },
  defaultVariants: { variant: 'default' },
})

export function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

const STATUS: Record<string, NonNullable<VariantProps<typeof badgeVariants>['variant']>> = {
  active: 'success', published: 'success', succeeded: 'success', completed: 'success', visible: 'success', resolved: 'success', sent: 'success', issued: 'success',
  pending: 'warning', draft: 'secondary', scheduled: 'info', processing: 'info', reviewing: 'info', open: 'warning', paused: 'warning', hiatus: 'warning', approved: 'info', sending: 'info',
  failed: 'destructive', banned: 'destructive', locked: 'destructive', rejected: 'destructive', cancelled: 'secondary', expired: 'secondary', hidden: 'secondary', unpublished: 'secondary',
  refunded: 'info', partially_refunded: 'info', ongoing: 'info', dropped: 'secondary', frozen: 'destructive',
}
export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null
  return <Badge variant={STATUS[status] ?? 'outline'}>{status}</Badge>
}
