export type StoryStatus = 'Đang ra' | 'Hoàn thành' | 'Tạm dừng'

export type Story = {
  id: string
  title: string
  slug: string
  author: string
  genre: string
  description: string
  cover: string
  chapters: number
  views: string
  rating: number
  status: StoryStatus
  updated: string
  tags: string[]
}
