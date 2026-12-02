export const formatMoney = (n: number | string | null | undefined) =>
  `${Number(n ?? 0).toLocaleString('vi-VN')}đ`

export const formatNumber = (n: number | string | null | undefined) => Number(n ?? 0).toLocaleString('vi-VN')

export const formatDate = (d?: string | Date | null) => (d ? new Date(d).toLocaleDateString('vi-VN') : '—')

export const formatDateTime = (d?: string | Date | null) =>
  d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'

export function timeAgo(d?: string | Date | null) {
  if (!d) return '—'
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000))
  const steps: [number, string][] = [[31536000, 'năm'], [2592000, 'tháng'], [86400, 'ngày'], [3600, 'giờ'], [60, 'phút']]
  for (const [sec, label] of steps) if (s >= sec) return `${Math.floor(s / sec)} ${label} trước`
  return 'vừa xong'
}

// <input type="datetime-local"> <-> ISO
export const toLocalInput = (d?: string | Date | null) => {
  if (!d) return ''
  const x = new Date(d)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)

export const CONTENT_TYPES: Record<string, string> = {
  novel: 'Novel', light_novel: 'Light Novel', web_novel: 'Web Novel', manga: 'Manga', manhwa: 'Manhwa', manhua: 'Manhua', comic: 'Comic', other: 'Khác',
}
export const BOOK_STATUS: Record<string, string> = { ongoing: 'Đang ra', completed: 'Hoàn thành', hiatus: 'Tạm ngưng', dropped: 'Đã drop' }
export const ACCESS_TYPE: Record<string, string> = { free: 'Miễn phí', paid: 'Trả phí', membership: 'Membership' }
