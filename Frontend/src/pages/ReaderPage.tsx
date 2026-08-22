import { stories } from '../data/mockStories'

export function ReaderPage({ slug, chapter }: { slug: string; chapter: string }) {
  const story = stories.find((item) => item.slug === slug) ?? stories[0]
  const chapterNumber = Number(chapter) || 1
  return <main className="reader-page"><div className="reader-top"><a href={`#/story/${story.slug}`}>← Quay lại truyện</a><span>{story.title}</span><span>Chương {chapterNumber}</span></div><article className="reader-content"><span className="eyebrow">{story.genre.toUpperCase()}</span><h1>Chương {chapterNumber}: Con đường phía trước</h1><p className="reader-meta">{story.author} · 08/20/2026</p><p>Ánh chiều rơi xuống những mái nhà cũ, nhuộm cả con phố thành một màu vàng nhạt. Trần Tích đứng bên cửa sổ, nhìn dòng người đi qua như những nét mực không ngừng chuyển động.</p><p>Hắn đã chờ ngày này rất lâu. Mỗi lựa chọn đều có cái giá của nó, nhưng không phải cái giá nào cũng cần được trả ngay lập tức.</p><p>“Đường còn dài,” hắn khẽ nói, rồi bước ra khỏi căn phòng.</p><p className="reader-break">✦　✦　✦</p><p>Ở phía chân trời, một ngọn đèn vừa được thắp lên. Có lẽ đêm nay sẽ là một đêm rất dài.</p><div className="reader-nav"><a href={`#/read/${slug}/${Math.max(1, chapterNumber - 1)}`}>← Chương trước</a><a href={`#/read/${slug}/${chapterNumber + 1}`}>Chương sau →</a></div></article></main>
}
