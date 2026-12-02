export interface ToastItem { id: number; kind: 'success' | 'error' | 'info'; message: string }
type Listener = (items: ToastItem[]) => void

let items: ToastItem[] = []
let seq = 0
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l(items))

function push(kind: ToastItem['kind'], message: string) {
  const id = ++seq
  items = [...items, { id, kind, message }].slice(-4)
  emit()
  setTimeout(() => { items = items.filter((t) => t.id !== id); emit() }, kind === 'error' ? 6000 : 3500)
}
export const toast = {
  success: (m: string) => push('success', m),
  error: (m: string) => push('error', m),
  info: (m: string) => push('info', m),
}
export const subscribeToasts = (l: Listener) => { listeners.add(l); l(items); return () => { listeners.delete(l) } }
