import { useState } from 'react'
import { formatDateTime, formatMoney } from '@/lib/format'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/common'
import { ResourcePage, type FieldDef } from '@/components/ResourcePage'

const APPLIES = [{ value: 'all', label: 'Tất cả' }, { value: 'membership', label: 'Membership' }, { value: 'topup', label: 'Nạp tiền' }, { value: 'chapter', label: 'Mua chương' }]

export function CouponsPage() {
  const fields: FieldDef[] = [
    { name: 'code', label: 'Mã', type: 'text', required: true, hideOnEdit: true, help: 'Chữ, số, - và _ (tự viết hoa)' }, { name: 'name', label: 'Tên chương trình', type: 'text', nullable: true },
    { name: 'type', label: 'Loại giảm', type: 'select', required: true, options: [{ value: 'percent', label: 'Phần trăm' }, { value: 'fixed', label: 'Số tiền cố định' }], defaultValue: 'percent' },
    { name: 'value', label: 'Giá trị', type: 'number', required: true, help: '% hoặc VND' }, { name: 'max_discount', label: 'Giảm tối đa (VND)', type: 'number', nullable: true }, { name: 'min_amount', label: 'Đơn tối thiểu (VND)', type: 'number', defaultValue: 0 },
    { name: 'applies_to', label: 'Áp dụng cho', type: 'select', required: true, options: APPLIES, defaultValue: 'all' }, { name: 'usage_limit', label: 'Tổng lượt dùng', type: 'number', nullable: true, help: 'Để trống = không giới hạn' },
    { name: 'per_user_limit', label: 'Lượt/người', type: 'number', defaultValue: 1 }, { name: 'starts_at', label: 'Bắt đầu', type: 'datetime', nullable: true }, { name: 'ends_at', label: 'Kết thúc', type: 'datetime', nullable: true },
    { name: 'is_active', label: 'Đang bật', type: 'switch', defaultValue: true },
  ]
  return (
    <div><PageHeader title="Mã giảm giá & voucher" description="Mã đã được sử dụng không thể xóa, hãy tắt thay vì xóa" />
      <ResourcePage endpoint="/admin/coupons" restorable dialogTitle="mã giảm giá" perms={{ create: 'coupon.manage', update: 'coupon.manage', delete: 'coupon.manage' }} fields={fields}
        filters={[{ name: 'applies_to', label: 'Áp dụng', options: APPLIES }, { name: 'is_active', label: 'Trạng thái', options: [{ value: 'true', label: 'Đang bật' }, { value: 'false', label: 'Đã tắt' }] }]}
        columns={[{ header: 'Mã', cell: (r) => <span className="font-mono font-medium">{r.code}</span> }, { header: 'Giảm', cell: (r) => r.type === 'percent' ? `${r.value}%${r.max_discount ? ` (tối đa ${formatMoney(r.max_discount)})` : ''}` : formatMoney(r.value) },
          { header: 'Áp dụng', cell: (r) => APPLIES.find((a) => a.value === r.applies_to)?.label }, { header: 'Đã dùng', cell: (r) => `${r.used_count}${r.usage_limit ? ` / ${r.usage_limit}` : ''}` },
          { header: 'Hiệu lực', cell: (r) => <span className="text-xs">{r.starts_at ? formatDateTime(r.starts_at) : '…'} → {r.ends_at ? formatDateTime(r.ends_at) : '…'}</span> }, { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Bật' : 'Tắt'}</Badge> }]} />
    </div>
  )
}

const PLACEMENTS = [{ value: 'home_hero', label: 'Trang chủ - banner chính' }, { value: 'home_popup', label: 'Popup trang chủ' }, { value: 'sidebar', label: 'Sidebar' }, { value: 'reader', label: 'Trong trình đọc' }]
const PROMO_TYPES = [{ value: 'flash_sale', label: 'Flash sale' }, { value: 'event', label: 'Sự kiện' }, { value: 'topup_bonus', label: 'Thưởng nạp tiền' }]

export function MarketingPage() {
  const [tab, setTab] = useState('promotions')
  return (
    <div><PageHeader title="Khuyến mãi, sự kiện & banner" description="Flash sale, thưởng nạp tiền, banner quảng cáo và theo dõi hiệu quả hiển thị" />
      <Tabs value={tab} onValueChange={setTab}><TabsList><TabsTrigger value="promotions">Khuyến mãi / sự kiện</TabsTrigger><TabsTrigger value="banners">Banner & popup</TabsTrigger></TabsList>
        <TabsContent value="promotions">
          <ResourcePage endpoint="/admin/promotions" restorable dialogTitle="khuyến mãi" perms={{ create: 'promotion.manage', update: 'promotion.manage', delete: 'promotion.manage' }}
            filters={[{ name: 'type', label: 'Loại', options: PROMO_TYPES }]}
            fields={[{ name: 'name', label: 'Tên', type: 'text', required: true }, { name: 'type', label: 'Loại', type: 'select', required: true, options: PROMO_TYPES }, { name: 'discount_percent', label: '% giảm giá', type: 'number', defaultValue: 0 },
              { name: 'bonus_percent', label: '% thưởng nạp', type: 'number', defaultValue: 0, help: 'Với loại “Thưởng nạp tiền”: cộng vào số dư khuyến mãi' }, { name: 'starts_at', label: 'Bắt đầu', type: 'datetime', required: true }, { name: 'ends_at', label: 'Kết thúc', type: 'datetime', required: true },
              { name: 'is_active', label: 'Đang bật', type: 'switch', defaultValue: true }, { name: 'description', label: 'Mô tả', type: 'textarea', nullable: true }]}
            columns={[{ header: 'Tên', cell: (r) => <span className="font-medium">{r.name}</span> }, { header: 'Loại', cell: (r) => <Badge variant="outline">{PROMO_TYPES.find((t) => t.value === r.type)?.label}</Badge> },
              { header: 'Ưu đãi', cell: (r) => r.type === 'topup_bonus' ? `+${r.bonus_percent}%` : `-${r.discount_percent}%` }, { header: 'Thời gian', cell: (r) => <span className="text-xs">{formatDateTime(r.starts_at)} → {formatDateTime(r.ends_at)}</span> },
              { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Bật' : 'Tắt'}</Badge> }]} />
        </TabsContent>
        <TabsContent value="banners">
          <ResourcePage endpoint="/admin/banners" restorable dialogTitle="banner" perms={{ create: 'promotion.manage', update: 'promotion.manage', delete: 'promotion.manage' }}
            filters={[{ name: 'placement', label: 'Vị trí', options: PLACEMENTS }]}
            fields={[{ name: 'title', label: 'Tiêu đề', type: 'text', required: true }, { name: 'image_url', label: 'Ảnh', type: 'image', required: true }, { name: 'link_url', label: 'Liên kết', type: 'text', nullable: true, help: 'Đường dẫn nội bộ (/books/...) hoặc https://' },
              { name: 'placement', label: 'Vị trí', type: 'select', required: true, options: PLACEMENTS }, { name: 'audience', label: 'Đối tượng', type: 'select', options: [{ value: 'all', label: 'Tất cả' }, { value: 'guest', label: 'Khách' }, { value: 'free', label: 'Thành viên miễn phí' }, { value: 'member', label: 'Thành viên trả phí' }], defaultValue: 'all' },
              { name: 'starts_at', label: 'Bắt đầu', type: 'datetime', nullable: true }, { name: 'ends_at', label: 'Kết thúc', type: 'datetime', nullable: true }, { name: 'impression_limit', label: 'Giới hạn lượt hiển thị', type: 'number', nullable: true }, { name: 'click_limit', label: 'Giới hạn lượt nhấp', type: 'number', nullable: true },
              { name: 'sort_order', label: 'Thứ tự', type: 'number', defaultValue: 0 }, { name: 'is_active', label: 'Đang bật', type: 'switch', defaultValue: true }]}
            columns={[{ header: 'Banner', cell: (r) => <span className="flex items-center gap-2"><img src={r.image_url} alt="" className="h-9 w-16 rounded object-cover" />{r.title}</span> }, { header: 'Vị trí', cell: (r) => PLACEMENTS.find((p) => p.value === r.placement)?.label },
              { header: 'Hiển thị', cell: (r) => Number(r.impressions).toLocaleString('vi-VN') }, { header: 'Nhấp', cell: (r) => Number(r.clicks).toLocaleString('vi-VN') },
              { header: 'CTR', cell: (r) => Number(r.impressions) ? `${((Number(r.clicks) / Number(r.impressions)) * 100).toFixed(2)}%` : '—' }, { header: 'Trạng thái', cell: (r) => <Badge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Bật' : 'Tắt'}</Badge> }]} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
