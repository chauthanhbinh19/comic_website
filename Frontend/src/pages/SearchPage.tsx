import { useState } from 'react'
import { categories, stories } from '../data/mockStories'
import { StoryCard } from '../components/StoryCard'

export function SearchPage() {
  const [query, setQuery] = useState('')
  const visibleStories = stories.filter((story) => `${story.title} ${story.author} ${story.genre}`.toLowerCase().includes(query.toLowerCase()))
  return <main className="page-shell"><div className="page-intro"><span className="eyebrow">THƯ VIỆN</span><h1>Khám phá truyện</h1><p>Tìm một thế giới mới để bước vào.</p></div><div className="filter-bar"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên truyện hoặc tác giả..." /><select aria-label="Sắp xếp"><option>Phổ biến nhất</option><option>Mới cập nhật</option><option>Đánh giá cao</option></select></div><div className="tag-list">{categories.map((category) => <button type="button" key={category} onClick={() => setQuery(category)}>{category}</button>)}</div><div className="story-grid">{visibleStories.map((story) => <StoryCard key={story.id} story={story} />)}</div></main>
}
