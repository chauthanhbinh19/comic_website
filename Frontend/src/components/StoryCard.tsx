import type { Story } from '../types'

type StoryCardProps = { story: Story; compact?: boolean }

export function StoryCard({ story, compact = false }: StoryCardProps) {
  return (
    <a className={`story-card ${compact ? 'story-card--compact' : ''}`} href={`#/story/${story.slug}`}>
      <div className="story-card__cover">
        <img src={story.cover} alt={story.title} />
        <span className="story-card__status">{story.status}</span>
      </div>
      <div className="story-card__body">
        <h3>{story.title}</h3>
        <p>{story.author}</p>
        <div className="story-card__meta"><span>{story.genre}</span><span>{story.chapters} chương</span></div>
      </div>
    </a>
  )
}
