import { useEffect, useState } from 'react'
import { put } from '@/lib/api'
import { useAction, useGet } from '@/lib/hooks'
import { useAuth } from '@/auth/auth-context'
import { formatDateTime } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ErrorBox, Field, Loading, PageHeader } from '@/components/common'
import { ResourcePage } from '@/components/ResourcePage'

const GROUPS: Record<string, string> = { site: 'Website', seo: 'SEO & metadata', menu: 'Menu / footer', email: 'Email', upload: 'Upload', reader: 'Đọc truyện', membership: 'Membership', payment: 'Thanh toán', security: 'Bảo mật' }
const TYPES = [{ value: 'page', label: 'Trang' }, { value: 'policy', label: 'Chính sách / điều khoản' }, { value: 'faq', label: 'FAQ' }, { value: 'about', label: 'Giới thiệu' }]

function Settings() {
  const { can } = useAuth()
  const q = useGet<Obj[]>('/admin/cms/settings')
  const [vals, setVals] = useState<Record<string, unknown>>({})
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  useEffect(() => { if (q.data) { setVals(Object.fromEntries(q.data.map((s) => [s.key, s.type === 'json' ? JSON.stringify(s.value, null, 2) : s.value]))); setDirty(new Set()) } }, [q.data])
  const save = useAction(() => {
    const items = q.data!.filter((s) => dirty.has(s.key)).map((s) => {
      const raw = vals[s.key]
      return { key: s.key, value: s.type === 'number' ? Number(raw) : s.type === 'json' ? JSON.parse(String(raw)) : raw }
    })
    return put('/admin/cms/settings', { items })
  }, { success: 'Đã lưu cấu hình' })
  const set = (k: string, v: unknown) => { setVals((s) => ({ ...s, [k]: v })); setDirty((d) => new Set(d).add(k)) }
  if (q.isLoading) return <Loading />
  if (!q.data) return <ErrorBox error={q.error} />
  const editable = can('settings.manage')
  return (
    <div className="space-y-6">
      {Object.entries(GROUPS).map(([g, label]) => {
        const items = q.data!.filter((s) => s.group === g)
        if (!items.length) return null
        return (
          <Card key={g}><CardHeader><CardTitle className="text-base">{label}</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
            {items.map((s) => (
              <Field key={s.key} label={<span className="flex items-center gap-2">{s.key}{s.secret && <Badge variant="warning">bí mật</Badge>}</span>} className={s.type === 'json' ? 'sm:col-span-2' : ''}>
                {s.type === 'boolean' ? <div><Switch disabled={!editable} checked={Boolean(vals[s.key])} onCheckedChange={(v) => set(s.key, v)} /></div>
                  : s.type === 'json' ? <Textarea disabled={!editable} rows={5} className="font-mono text-xs" value={String(vals[s.key] ?? '')} onChange={(e) => set(s.key, e.target.value)} />
                  : <Input disabled={!editable} type={s.secret ? 'password' : s.type === 'number' ? 'number' : 'text'} value={String(vals[s.key] ?? '')} onChange={(e) => set(s.key, e.target.value)} />}
              </Field>))}
          </CardContent></Card>
        )
      })}
      {editable && <div className="sticky bottom-4"><Button size="lg" loading={save.isPending} disabled={!dirty.size} onClick={() => { try { save.mutate() } catch { /* invalid JSON handled by toast below */ } }}>Lưu {dirty.size || ''} thay đổi</Button></div>}
    </div>
  )
}

export default function CmsAdminPage() {
  return (
    <div>
      <PageHeader title="CMS & cấu hình" description="Trang tĩnh (điều khoản, chính sách, FAQ…), menu, SEO và cấu hình hệ thống. Nội dung HTML được làm sạch ở máy chủ." />
      <Tabs defaultValue="pages"><TabsList><TabsTrigger value="pages">Trang nội dung</TabsTrigger><TabsTrigger value="settings">Cấu hình</TabsTrigger></TabsList>
        <TabsContent value="pages">
          <ResourcePage endpoint="/admin/cms/pages" restorable dialogTitle="trang" perms={{ create: 'cms.manage', update: 'cms.manage', delete: 'cms.manage' }}
            filters={[{ name: 'type', label: 'Loại', options: TYPES }]}
            fields={[{ name: 'title', label: 'Tiêu đề', type: 'text', required: true }, { name: 'slug', label: 'Slug (URL)', type: 'text', help: 'Để trống để tự tạo' }, { name: 'type', label: 'Loại', type: 'select', options: TYPES, defaultValue: 'page' }, { name: 'sort_order', label: 'Thứ tự', type: 'number', defaultValue: 0 },
              { name: 'content', label: 'Nội dung (HTML)', type: 'code', wide: true }, { name: 'seo_title', label: 'SEO title', type: 'text', nullable: true }, { name: 'seo_description', label: 'SEO description', type: 'text', nullable: true }, { name: 'is_published', label: 'Xuất bản', type: 'switch' }]}
            columns={[{ header: 'Tiêu đề', cell: (r) => <span className="font-medium">{r.title}</span> }, { header: 'URL', cell: (r) => <span className="text-muted-foreground">/pages/{r.slug}</span> }, { header: 'Loại', cell: (r) => <Badge variant="outline">{TYPES.find((t) => t.value === r.type)?.label}</Badge> },
              { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_published ? 'success' : 'secondary'}>{r.is_published ? 'Đã xuất bản' : 'Nháp'}</Badge> }, { header: 'Cập nhật', cell: (r) => formatDateTime(r.updated_at) }]} />
        </TabsContent>
        <TabsContent value="settings"><Settings /></TabsContent></Tabs>
    </div>
  )
}
