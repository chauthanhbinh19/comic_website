import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2, BookOpen, Clock, Eye, BookmarkX } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Mock Data danh sách truyện yêu thích
const INITIAL_FAVORITES = [
  {
    id: "1",
    title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    slug: "than-thoai-vo-lam",
    cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&q=80",
    latestChapter: "Chương 245",
    updatedAt: "10 phút trước",
    unreadCount: 3,
  },
  {
    id: "2",
    title: "Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ",
    slug: "toan-dan-linh-chu",
    cover: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&q=80",
    latestChapter: "Chương 112",
    updatedAt: "2 giờ trước",
    unreadCount: 0,
  },
  {
    id: "3",
    title: "Nghịch Thiên Tà Thần",
    slug: "nghich-thien-ta-than",
    cover: "https://images.unsplash.com/photo-1563089145-599997674d42?w=300&q=80",
    latestChapter: "Chương 1980",
    updatedAt: "1 ngày trước",
    unreadCount: 12,
  },
  {
    id: "4",
    title: "Đại Phụng Đả Canh Nhân",
    slug: "dai-phung-da-canh-nhan",
    cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&q=80",
    latestChapter: "Chương 1205",
    updatedAt: "3 ngày trước",
    unreadCount: 0,
  },
];

export default function FavoritePage() {
  const [favorites, setFavorites] = useState(INITIAL_FAVORITES);

  // Xóa truyện khỏi danh sách yêu thích
  const handleRemoveFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((story) => story.id !== id));
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-7xl px-4">
        
        {/* Header Section */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Heart className="size-6 text-rose-500 fill-rose-500" />
              Tủ Truyện Yêu Thích
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Bạn đang theo dõi {favorites.length} bộ truyện
            </p>
          </div>

          {/* Sắp xếp */}
          {favorites.length > 0 && (
            <Select defaultValue="updated">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sắp xếp theo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Mới cập nhật</SelectItem>
                <SelectItem value="unread">Chưa đọc nhiều nhất</SelectItem>
                <SelectItem value="name">Tên A - Z</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Danh Sách Truyện */}
        {favorites.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 md:gap-5">
            {favorites.map((story) => (
              <Card key={story.id} className="group relative overflow-hidden border-muted/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                
                {/* Badge Số chương chưa đọc */}
                {story.unreadCount > 0 && (
                  <span className="absolute top-2 left-2 z-10 rounded-md bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    +{story.unreadCount} chương mới
                  </span>
                )}

                {/* Nút Xóa khỏi danh sách */}
                <button
                  onClick={() => handleRemoveFavorite(story.id)}
                  title="Bỏ theo dõi"
                  className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>

                {/* Ảnh bìa */}
                <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                  <img
                    src={story.cover}
                    alt={story.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-white">
                    <span className="flex items-center gap-1 text-[11px] text-gray-300">
                      <Clock className="size-3" /> {story.updatedAt}
                    </span>
                  </div>
                </div>

                <CardContent className="p-3">
                  <h3 className="line-clamp-2 text-xs sm:text-sm font-semibold group-hover:text-primary leading-snug h-9">
                    <Link to={`/story/${story.slug}`}>{story.title}</Link>
                  </h3>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-medium text-primary">{story.latestChapter}</span>
                    <Button asChild variant="ghost" size="xs" className="h-6 px-1.5 text-xs text-primary hover:text-primary">
                      <Link to={`/story/${story.slug}`}>Đọc tiếp</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Empty State khi danh sách trống */
          <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
              <BookmarkX className="size-8" />
            </div>
            <h2 className="text-xl font-bold">Tủ truyện của bạn đang trống</h2>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Bạn chưa theo dõi bộ truyện nào. Hãy nhấn biểu tượng yêu thích ở trang truyện để lưu lại nhé!
            </p>
            <Button asChild className="mt-6 gap-2">
              <Link to="/danh-sach">
                <BookOpen className="size-4" /> Khám phá truyện ngay
              </Link>
            </Button>
          </div>
        )}

      </div>
    </div>
  );
}