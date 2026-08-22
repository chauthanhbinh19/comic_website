import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Flame, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  Eye, 
  Star, 
  ChevronRight, 
  BookOpen, 
  Crown,
  Bookmark
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

// Mock Data
const FEATURED_STORIES = [
  {
    id: '1',
    title: 'Thần Thoại Võ Lâm: Trở Lại Tuổi 18',
    slug: 'than-thoai-vo-lam',
    cover: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&auto=format&fit=crop&q=80',
    description: 'Sau khi đạt đến cảnh giới vô thượng, Ma Đế quay về quá khứ năm 18 tuổi để sửa chữa những tiếc nuối lớn nhất cuộc đời...',
    author: 'Thiên Sách',
    genres: ['Tiên Hiệp', 'Trọng Sinh', 'Huyền Huyễn'],
    latestChapter: 'Chương 245',
    rating: 4.9,
    views: '1.2M'
  },
  {
    id: '2',
    title: 'Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ',
    slug: 'toan-dan-linh-chu',
    cover: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1600&auto=format&fit=crop&q=80',
    description: 'Xuyên không đến thế giới Lĩnh Chủ toàn dân, kích hoạt Hệ thống Nhân Bản Vô Hạn. Tài nguyên dồi dào, xưng bá dị giới!',
    author: 'Cửu Trọng Thiên',
    genres: ['Hệ Thống', 'Xuyên Không', 'Lĩnh Chủ'],
    latestChapter: 'Chương 112',
    rating: 4.8,
    views: '850K'
  }
];

const LATEST_UPDATES = [
  { id: '1', title: 'Đấu La Đại Lục V', slug: 'dau-la-dai-luc-5', cover: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=300&q=80', chapter: 'Chương 520', time: '5 phút trước', view: '2.3k' },
  { id: '2', title: 'Vạn Cổ Đệ Nhất Tế Sư', slug: 'van-co-de-nhat-te-su', cover: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300&q=80', chapter: 'Chương 104', time: '15 phút trước', view: '1.1k' },
  { id: '3', title: 'Nghịch Thiên Tà Thần', slug: 'nghich-thien-ta-than', cover: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=300&q=80', chapter: 'Chương 1980', time: '1 giờ trước', view: '12k' },
  { id: '4', title: 'Độc Báo Giang Hồ', slug: 'doc-bao-giang-ho', cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&q=80', chapter: 'Chương 88', time: '2 giờ trước', view: '950' },
  { id: '5', title: 'Đại Phụng Đả Canh Nhân', slug: 'dai-phung-da-canh-nhan', cover: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&q=80', chapter: 'Chương 1205', time: '3 giờ trước', view: '45k' },
  { id: '6', title: 'Quang Âm Chi Ngoại', slug: 'quang-am-chi-ngoai', cover: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&q=80', chapter: 'Chương 840', time: '4 giờ trước', view: '8.4k' },
];

const TOP_RANKINGS = [
  { rank: 1, title: 'Thần Thoại Võ Lâm', slug: 'than-thoai-vo-lam', views: '2.4M', chapter: 'Chương 245' },
  { rank: 2, title: 'Nghịch Thiên Tà Thần', slug: 'nghich-thien-ta-than', views: '1.9M', chapter: 'Chương 1980' },
  { rank: 3, title: 'Đại Phụng Đả Canh Nhân', slug: 'dai-phung-da-canh-nhan', views: '1.5M', chapter: 'Chương 1205' },
  { rank: 4, title: 'Toàn Dân Lĩnh Chủ', slug: 'toan-dan-linh-chu', views: '1.1M', chapter: 'Chương 112' },
  { rank: 5, title: 'Quang Âm Chi Ngoại', slug: 'quang-am-chi-ngoai', views: '980K', chapter: 'Chương 840' },
];

export default function HomePage() {
  const [activeHero] = useState(FEATURED_STORIES[0]);

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* 1. HERO BANNER SECTION */}
      <section className="relative overflow-hidden bg-black/90 text-white">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-30 blur-sm scale-105"
          style={{ backgroundImage: `url(${activeHero.banner})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 md:py-20">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            {/* Ảnh Bìa */}
            <div className="mx-auto md:col-span-4 lg:col-span-3">
              <div className="group relative aspect-[3/4] w-52 overflow-hidden rounded-xl shadow-2xl ring-2 ring-white/10 md:w-full">
                <img 
                  src={activeHero.cover} 
                  alt={activeHero.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-md bg-primary/90 px-2.5 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-md">
                  HOT TOP 1
                </span>
              </div>
            </div>

            {/* Thông tin truyện Nổi bật */}
            <div className="flex flex-col items-center text-center md:col-span-8 md:items-start md:text-left lg:col-span-9">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                {activeHero.genres.map((genre) => (
                  <span key={genre} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-md">
                    {genre}
                  </span>
                ))}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                {activeHero.title}
              </h1>

              <div className="mt-3 flex items-center gap-4 text-xs sm:text-sm text-gray-300">
                <span className="flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-400" /> {activeHero.rating}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><Eye className="size-4" /> {activeHero.views} lượt đọc</span>
                <span>•</span>
                <span className="text-primary font-medium">{activeHero.latestChapter}</span>
              </div>

              <p className="mt-4 line-clamp-3 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
                {activeHero.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-full px-6 gap-2">
                  <Link to={`/story/${activeHero.slug}`}>
                    <BookOpen className="size-4" /> Đọc Ngay
                  </Link>
                </Button>
                <Button variant="outline" size="lg" className="rounded-full px-6 gap-2 border-white/20 bg-white/5 text-white hover:bg-white/10">
                  <Bookmark className="size-4" /> Theo Dõi
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTAINER */}
      <div className="mx-auto max-w-7xl px-4 pt-10">
        <div className="grid gap-10 lg:grid-cols-12">

          {/* LEFT COLUMN: TRUYỆN MỚI CẬP NHẬT (8 Cols) */}
          <section className="lg:col-span-8">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                <h2 className="text-xl font-bold tracking-tight">Mới Cập Nhật</h2>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                <Link to="/search?sort=new" className="flex items-center gap-1">
                  Xem tất cả <ChevronRight className="size-4" />
                </Link>
              </Button>
            </div>

            {/* Grid Sản Phẩm */}
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6">
              {LATEST_UPDATES.map((story) => (
                <Card key={story.id} className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg border-muted/60">
                  <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                    <img 
                      src={story.cover} 
                      alt={story.title} 
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-white">
                      <span className="flex items-center gap-1 text-[11px] text-gray-300">
                        <Clock className="size-3" /> {story.time}
                      </span>
                    </div>
                  </div>

                  <CardContent className="p-3">
                    <h3 className="line-clamp-1 text-sm font-semibold group-hover:text-primary">
                      <Link to={`/story/${story.slug}`}>{story.title}</Link>
                    </h3>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-medium text-primary">{story.chapter}</span>
                      <span className="flex items-center gap-0.5"><Eye className="size-3" /> {story.view}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* RIGHT COLUMN: BẢNG XẾP HẠNG & TRUYỆN HOT (4 Cols) */}
          <aside className="space-y-8 lg:col-span-4">
            {/* Top Bảng Xếp Hạng */}
            <div className="rounded-xl border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-2 border-b pb-3">
                <Crown className="size-5 text-amber-500" />
                <h2 className="text-lg font-bold tracking-tight">Bảng Xếp Hạng</h2>
              </div>

              <div className="mt-4 divide-y divide-border/50">
                {TOP_RANKINGS.map((item) => (
                  <div key={item.rank} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <span className={`flex size-7 items-center justify-center rounded-lg font-bold text-xs ${
                        item.rank === 1 ? 'bg-amber-500 text-white shadow-sm' :
                        item.rank === 2 ? 'bg-slate-400 text-white' :
                        item.rank === 3 ? 'bg-amber-700 text-white' : 'bg-muted text-muted-foreground'
                      }`}>
                        {item.rank}
                      </span>
                      <div>
                        <Link to={`/story/${item.slug}`} className="line-clamp-1 text-sm font-semibold hover:text-primary transition-colors">
                          {item.title}
                        </Link>
                        <span className="text-xs text-muted-foreground">{item.chapter}</span>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Eye className="size-3" /> {item.views}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Banner Khuyến Khích / Thể loại Hot */}
            <div className="rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-5 border border-primary/20">
              <div className="flex items-center gap-2 text-primary font-bold">
                <Flame className="size-5" />
                <span>Thể Loại Yêu Thích</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Khám phá các thể loại đang được độc giả đọc nhiều nhất.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Tiên Hiệp', 'Huyền Huyễn', 'Đô Thị', 'Xuyên Không', 'Hệ Thống', 'Trọng Sinh'].map((tag) => (
                  <Link 
                    key={tag} 
                    to={`/search?genre=${encodeURIComponent(tag)}`}
                    className="rounded-lg bg-background border px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary transition-colors shadow-2xs"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}