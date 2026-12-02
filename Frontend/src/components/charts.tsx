import { formatNumber } from '@/lib/format'

export interface Point { label: string; value: number }

function scale(data: Point[], w: number, h: number, pad: number) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const step = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0
  return { max, xy: data.map((d, i) => [pad + i * step, h - pad - (d.value / max) * (h - pad * 2)] as const) }
}

export function LineChart({ data, height = 180, format = formatNumber }: { data: Point[]; height?: number; format?: (n: number) => string }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted-foreground">Không có dữ liệu trong khoảng này</p>
  const w = 600; const pad = 24
  const { max, xy } = scale(data, w, height, pad)
  const line = xy.map(([x, y]) => `${x},${y}`).join(' ')
  const area = `${pad},${height - pad} ${line} ${xy[xy.length - 1][0]},${height - pad}`
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" role="img">
        <polyline points={area} className="fill-primary/10" />
        <polyline points={line} fill="none" strokeWidth="2" className="stroke-primary" />
        {xy.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" className="fill-primary"><title>{`${data[i].label}: ${format(data[i].value)}`}</title></circle>
        ))}
        <text x={pad} y={12} className="fill-muted-foreground text-[10px]">{format(max)}</text>
      </svg>
      <div className="flex justify-between text-[10px] text-muted-foreground"><span>{data[0].label}</span><span>{data[data.length - 1].label}</span></div>
    </div>
  )
}

export function BarChart({ data, format = formatNumber }: { data: Point[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  if (!data.length) return <p className="py-6 text-center text-sm text-muted-foreground">Không có dữ liệu</p>
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate" title={d.label}>{d.label}</span>
          <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          <span className="tabular-nums text-muted-foreground">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  )
}
