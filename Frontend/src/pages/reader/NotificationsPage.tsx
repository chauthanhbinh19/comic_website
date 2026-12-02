import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellOff, Check, Trash2 } from 'lucide-react'
import { del, post, put } from '@/lib/api'
import { useAction, useGet, usePaged } from '@/lib/hooks'
import { timeAgo } from '@/lib/format'
import type { NotificationItem, Obj } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Pager } from '@/components/ui/pagination'
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/common'
import { cn } from '@/lib/utils'

const TYPES: Record<string, string> = { chapter: 'Chương mới', reply: 'Phản hồi bình luận', membership: 'Membership', payment: 'Thanh toán', promotion: 'Khuyến mãi', event: 'Sự kiện', system: 'Hệ thống' }

function Prefs() {
  const q = useGet<{ type: string; in_app: boolean; email: boolean; push: boolean }[]>('/me/notifications/preferences')
  const save = useAction((items: Obj[]) => put('/me/notifications/preferences', { items }), { success: 'Đã lưu cài đặt thông báo' })
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  const prefs = q.data
  const set = (type: string, patch: Obj) => save.mutate(prefs.filter((p) => p.type === type).map((p) => ({ ...p, ...patch })))
  return (
    <div className="max-w-xl divide-y rounded-lg border">
      <div className="grid grid-cols-[1fr_4rem_4rem] gap-2 p-3 text-xs font-medium text-muted-foreground"><span>Loại thông báo</span><span className="text-center">Trong app</span><span className="text-center">Email</span></div>
      {q.data.map((p) => (
        <div key={p.type} className="grid grid-cols-[1fr_4rem_4rem] items-center gap-2 p-3 text-sm"><span>{TYPES[p.type] ?? p.type}</span>
          <span className="flex justify-center"><Switch checked={p.in_app} onCheckedChange={(v) => set(p.type, { in_app: v })} /></span>
          <span className="flex justify-center"><Switch checked={p.email} onCheckedChange={(v) => set(p.type, { email: v })} /></span></div>
      ))}
    </div>
  )
}

export default function NotificationsPage() {
  const nav = useNavigate()
  const [page, setPage] = useState(1)
  const [unread, setUnread] = useState(false)
  const q = usePaged<NotificationItem>('/me/notifications', { page, limit: 20, unread: unread || undefined })
  const read = useAction((id: number) => post(`/me/notifications/${id}/read`))
  const readAll = useAction(() => post('/me/notifications/read-all'), { success: 'Đã đánh dấu tất cả là đã đọc' })
  const remove = useAction((id: number) => del(`/me/notifications/${id}`))
  return (
    <div>
      <PageHeader title="Thông báo" actions={<Button variant="outline" size="sm" onClick={() => readAll.mutate()}><Check />Đọc tất cả</Button>} />
      <Tabs defaultValue="list">
        <TabsList><TabsTrigger value="list"><Bell className="size-4" />Hộp thư</TabsTrigger><TabsTrigger value="prefs"><BellOff className="size-4" />Cài đặt</TabsTrigger></TabsList>
        <TabsContent value="list" className="space-y-3">
          <label className="flex w-fit items-center gap-2 text-sm"><Switch checked={unread} onCheckedChange={(v) => { setUnread(v); setPage(1) }} />Chỉ hiện chưa đọc</label>
          {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data?.rows.length ? <Empty text="Không có thông báo" /> : (
            <ul className="divide-y rounded-lg border">{q.data.rows.map((n) => (
              <li key={n.id} className={cn('flex items-start gap-3 p-3', !n.read_at && 'bg-primary/5')}>
                <button className="min-w-0 flex-1 text-left" onClick={() => { if (!n.read_at) read.mutate(n.id); if (n.link_url && !n.link_url.startsWith('/comments')) nav(n.link_url) }}>
                  <p className="flex items-center gap-2 text-sm font-medium">{!n.read_at && <span className="size-2 rounded-full bg-primary" />}{n.title}<Badge variant="outline">{TYPES[n.type] ?? n.type}</Badge></p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{n.body}</p>}<p className="mt-1 text-xs text-muted-foreground">{timeAgo(n.created_at)}</p>
                </button>
                <Button variant="ghost" size="icon-sm" aria-label="Xóa" onClick={() => remove.mutate(n.id)}><Trash2 /></Button>
              </li>
            ))}</ul>
          )}
          <Pager meta={q.data?.meta} onPage={setPage} />
        </TabsContent>
        <TabsContent value="prefs"><Prefs /></TabsContent>
      </Tabs>
    </div>
  )
}
