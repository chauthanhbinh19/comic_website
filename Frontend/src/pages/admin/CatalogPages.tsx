import { BadgeCheck } from 'lucide-react'
import { useGet } from '@/lib/hooks'
import { formatDateTime } from '@/lib/format'
import type { Obj } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/common'
import { ResourcePage, type FieldDef } from '@/components/ResourcePage'

const AUTHOR_TYPES = [{ value: 'author', label: 'Tác giả' }, { value: 'translator', label: 'Dịch giả' }, { value: 'artist', label: 'Họa sĩ' }, { value: 'publisher', label: 'Nhà xuất bản' }, { value: 'group', label: 'Nhóm dịch' }]

export function AuthorsPage() {
  const fields: FieldDef[] = [
    { name: 'name', label: 'Tên', type: 'text', required: true }, { name: 'type', label: 'Vai trò', type: 'select', required: true, options: AUTHOR_TYPES, defaultValue: 'author' },
    { name: 'avatar_url', label: 'Ảnh đại diện', type: 'image', nullable: true }, { name: 'bio', label: 'Tiểu sử', type: 'textarea', nullable: true }, { name: 'website', label: 'Website', type: 'text', nullable: true },
    { name: 'status', label: 'Trạng thái', type: 'select', required: true, options: [{ value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Ngừng' }], defaultValue: 'active' },
    { name: 'is_verified', label: 'Đã xác minh', type: 'switch' }, { name: 'copyright_info', label: 'Thông tin bản quyền / quyền sở hữu', type: 'textarea', nullable: true },
  ]
  return (
    <div><PageHeader title="Tác giả, dịch giả & cộng tác viên" description="Hồ sơ người sáng tạo, xác minh và quyền sở hữu nội dung" />
      <ResourcePage endpoint="/admin/authors" restorable dialogTitle="hồ sơ" perms={{ create: 'author.create', update: 'author.update', delete: 'author.delete' }} fields={fields}
        filters={[{ name: 'type', label: 'Vai trò', options: AUTHOR_TYPES }, { name: 'status', label: 'Trạng thái', options: [{ value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Ngừng' }] }]}
        columns={[{ header: 'Tên', cell: (r) => <span className="flex items-center gap-2 font-medium">{r.avatar_url && <img src={r.avatar_url} alt="" className="size-7 rounded-full object-cover" />}{r.name}{r.is_verified && <BadgeCheck className="size-4 text-sky-500" />}</span> },
          { header: 'Vai trò', cell: (r) => <Badge variant="outline">{AUTHOR_TYPES.find((t) => t.value === r.type)?.label}</Badge> }, { header: 'Slug', cell: (r) => <span className="text-muted-foreground">{r.slug}</span> },
          { header: 'Trạng thái', cell: (r) => <Badge variant={r.status === 'active' ? 'success' : 'secondary'}>{r.status}</Badge> }, { header: 'Tạo lúc', cell: (r) => formatDateTime(r.created_at) }]} />
    </div>
  )
}

export function CategoriesPage() {
  const list = useGet<Obj[]>('/categories')
  const flat = (cs: Obj[], depth = 0): { value: number; label: string }[] => cs.flatMap((c) => [{ value: c.id as number, label: `${'— '.repeat(depth)}${c.name}` }, ...flat((c.children as Obj[]) ?? [], depth + 1)])
  const fields: FieldDef[] = [
    { name: 'name', label: 'Tên thể loại', type: 'text', required: true }, { name: 'slug', label: 'Slug', type: 'text', help: 'Để trống để tự tạo' },
    { name: 'parent_id', label: 'Thể loại cha', type: 'select', options: flat(list.data ?? []), nullable: true }, { name: 'sort_order', label: 'Thứ tự', type: 'number', defaultValue: 0 },
    { name: 'is_active', label: 'Hiển thị', type: 'switch', defaultValue: true }, { name: 'description', label: 'Mô tả', type: 'textarea', nullable: true },
  ]
  return (
    <div><PageHeader title="Thể loại" description="Hỗ trợ thể loại cha - con; không thể xóa thể loại còn con hoặc còn truyện" />
      <ResourcePage endpoint="/admin/categories" restorable dialogTitle="thể loại" perms={{ create: 'category.create', update: 'category.update', delete: 'category.delete' }} fields={fields}
        columns={[{ header: 'Tên', cell: (r) => <span className="font-medium">{r.name}</span> }, { header: 'Slug', cell: (r) => r.slug }, { header: 'Cha', cell: (r) => r.parent_id ? flat(list.data ?? []).find((o) => o.value === r.parent_id)?.label.replace(/^[— ]+/, '') ?? r.parent_id : '—' },
          { header: 'Thứ tự', cell: (r) => r.sort_order }, { header: 'Hiển thị', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Bật' : 'Ẩn'}</Badge> }]} />
    </div>
  )
}

export function TagsPage() {
  return (
    <div><PageHeader title="Tag" />
      <ResourcePage endpoint="/admin/tags" dialogTitle="tag" perms={{ create: 'tag.create', update: 'tag.update', delete: 'tag.delete' }} fields={[{ name: 'name', label: 'Tên tag', type: 'text', required: true }, { name: 'slug', label: 'Slug', type: 'text', help: 'Để trống để tự tạo' }]}
        columns={[{ header: 'Tag', cell: (r) => <span className="font-medium">#{r.name}</span> }, { header: 'Slug', cell: (r) => r.slug }, { header: 'Số truyện', cell: (r) => r.usage_count }]} />
    </div>
  )
}
