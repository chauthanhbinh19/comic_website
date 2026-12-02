import { X } from 'lucide-react'
import type { ComicPrefs, NovelPrefs, ReaderPrefs } from '@/hooks/use-reader-prefs'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Props { prefs: ReaderPrefs; update: <K extends keyof ReaderPrefs>(k: K, patch: Partial<ReaderPrefs[K]>) => void; text: boolean; comic: boolean; onClose: () => void }

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><p className="text-xs font-medium text-muted-foreground">{label}</p>{children}</div>
}
function Range({ value, min, max, step = 1, onChange, suffix }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string }) {
  return <div className="flex items-center gap-3"><input type="range" className="w-full accent-primary" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /><span className="w-14 text-right text-xs tabular-nums">{value}{suffix}</span></div>
}
const THEMES: { id: NovelPrefs['theme']; label: string; cls: string }[] = [
  { id: 'light', label: 'Sáng', cls: 'bg-white text-neutral-900' }, { id: 'sepia', label: 'Giấy', cls: 'bg-[#f4ecd8] text-[#5b4636]' },
  { id: 'dark', label: 'Tối', cls: 'bg-neutral-950 text-neutral-200' }, { id: 'custom', label: 'Tùy chọn', cls: 'bg-muted' },
]

export function ReaderSettings({ prefs, update, text, comic, onClose }: Props) {
  const n = prefs.novel; const c = prefs.comic
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 h-full w-80 max-w-full space-y-5 overflow-y-auto bg-background p-5 text-foreground shadow-xl" aria-label="Cài đặt đọc">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Cài đặt đọc</h2><Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng"><X /></Button></div>
        {text && (<>
          <Row label="Màu nền"><div className="grid grid-cols-4 gap-2">{THEMES.map((t) => <button key={t.id} onClick={() => update('novel', { theme: t.id })} className={cn('rounded-md border px-2 py-2 text-xs', t.cls, n.theme === t.id && 'ring-2 ring-primary')}>{t.label}</button>)}</div></Row>
          {n.theme === 'custom' && <div className="flex gap-3"><label className="text-xs">Nền <input type="color" value={n.background} onChange={(e) => update('novel', { background: e.target.value })} className="ml-1 h-7 w-10 align-middle" /></label><label className="text-xs">Chữ <input type="color" value={n.text_color} onChange={(e) => update('novel', { text_color: e.target.value })} className="ml-1 h-7 w-10 align-middle" /></label></div>}
          <Row label="Font chữ"><Select value={n.font_family} onChange={(e) => update('novel', { font_family: e.target.value })}><option value="serif">Serif (có chân)</option><option value="sans">Sans-serif</option><option value="mono">Monospace</option></Select></Row>
          <Row label="Cỡ chữ"><Range value={n.font_size} min={12} max={40} onChange={(v) => update('novel', { font_size: v })} suffix="px" /></Row>
          <Row label="Khoảng cách dòng"><Range value={n.line_height} min={1.2} max={2.6} step={0.1} onChange={(v) => update('novel', { line_height: Math.round(v * 10) / 10 })} /></Row>
          <Row label="Độ rộng nội dung"><Range value={n.content_width} min={480} max={1100} step={20} onChange={(v) => update('novel', { content_width: v })} suffix="px" /></Row>
          <Row label="Lề hai bên"><Range value={n.margin} min={0} max={80} step={4} onChange={(v) => update('novel', { margin: v })} suffix="px" /></Row>
          <Row label="Chế độ đọc"><Select value={n.mode} onChange={(e) => update('novel', { mode: e.target.value as NovelPrefs['mode'] })}><option value="scroll">Cuộn dọc</option><option value="paged">Lật trang</option></Select></Row>
        </>)}
        {comic && (<>
          <Row label="Kiểu hiển thị"><Select value={c.mode} onChange={(e) => update('comic', { mode: e.target.value as ComicPrefs['mode'] })}><option value="vertical">Cuộn dọc</option><option value="single">Trang đơn</option><option value="double">Trang đôi</option></Select></Row>
          <Row label="Hướng đọc"><Select value={c.direction} onChange={(e) => update('comic', { direction: e.target.value as ComicPrefs['direction'] })}><option value="ltr">Trái → phải</option><option value="rtl">Phải → trái (manga)</option></Select></Row>
          <Row label="Vừa khung"><Select value={c.fit} onChange={(e) => update('comic', { fit: e.target.value as ComicPrefs['fit'] })}><option value="width">Vừa chiều ngang</option><option value="height">Vừa chiều cao</option><option value="original">Kích thước gốc</option></Select></Row>
          <Row label="Khoảng cách giữa các trang"><Range value={c.page_gap} min={0} max={40} onChange={(v) => update('comic', { page_gap: v })} suffix="px" /></Row>
        </>)}
        <p className="text-xs text-muted-foreground">Cài đặt được lưu trên thiết bị{' '}và đồng bộ theo tài khoản khi bạn đăng nhập.</p>
      </aside>
    </div>
  )
}
