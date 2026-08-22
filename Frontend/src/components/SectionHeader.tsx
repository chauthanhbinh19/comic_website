type SectionHeaderProps = { eyebrow?: string; title: string; action?: string; href?: string }

export function SectionHeader({ eyebrow, title, action = 'Xem tất cả', href = '#/search' }: SectionHeaderProps) {
  return <div className="section-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div><a href={href}>{action} <span aria-hidden="true">→</span></a></div>
}
