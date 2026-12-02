import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { upload, errMsg } from '@/lib/api'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// URL input + upload button (Cloudinary through the API). Returns the secure URL.
export function ImageField({ value, onChange, endpoint = '/admin/books/uploads/image' }: { value?: string | null; onChange: (url: string) => void; endpoint?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  async function pick(file?: File) {
    if (!file) return
    setBusy(true)
    try {
      const r = await upload<{ url: string }>(endpoint, 'image', [file])
      onChange(r.url)
    } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false); if (ref.current) ref.current.value = '' }
  }
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="https://…" />
        <Button variant="outline" loading={busy} onClick={() => ref.current?.click()}><ImagePlus />Tải lên</Button>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
      {value && <img src={value} alt="" className="h-24 rounded-md border object-cover" />}
    </div>
  )
}
