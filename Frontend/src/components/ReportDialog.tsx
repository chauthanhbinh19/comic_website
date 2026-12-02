import { useState } from 'react'
import { post } from '@/lib/api'
import { useAction } from '@/lib/hooks'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/common'

const REASONS: Record<string, string> = {
  spam: 'Spam / quảng cáo', inappropriate: 'Nội dung không phù hợp', violence: 'Bạo lực / thù ghét', copyright: 'Vi phạm bản quyền', wrong_content: 'Sai nội dung / lỗi ảnh', other: 'Khác',
}
export function ReportDialog({ open, onClose, targetType, targetId }: { open: boolean; onClose: () => void; targetType: 'book' | 'chapter' | 'comment' | 'user' | 'copyright'; targetId: number }) {
  const [reason, setReason] = useState('spam')
  const [detail, setDetail] = useState('')
  const m = useAction(() => post('/reports', { target_type: targetType, target_id: targetId, reason, detail: detail || undefined }), { success: 'Đã gửi báo cáo, cảm ơn bạn', onDone: () => { setDetail(''); onClose() }, noInvalidate: true })
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Báo cáo vi phạm</DialogTitle><DialogDescription>Đội ngũ kiểm duyệt sẽ xem xét báo cáo của bạn.</DialogDescription></DialogHeader>
        <Field label="Lý do"><Select value={reason} onChange={(e) => setReason(e.target.value)}>{Object.entries(REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Chi tiết (không bắt buộc)"><Textarea value={detail} maxLength={2000} onChange={(e) => setDetail(e.target.value)} /></Field>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Gửi báo cáo</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
