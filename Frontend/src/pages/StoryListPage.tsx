import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Clock, Sparkles, Filter } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Pagination, 
  PaginationContent, 
  PaginationEllipsis, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious 
} from "@/components/ui/pagination";

// Mock Data danh sách truyện
const ALL_STORIES = Array.from({ length: 48 }, (_, i) => ({
  id: `${i + 1}`,
  title: `Truyện Giả Tưởng Số ${i + 1}: Hành Trình Trở Thành Bá Chủ`,
  slug: `truyen-gia-tuong-${i + 1}`,
  cover: `https://picsum.photos/seed/${i + 10}/300/400`,
  latestChapter: `Chương ${100 + i}`,
  updatedAt: `${(i % 12) + 1} giờ trước`,
  views: `${(i + 1) * 1.5}k`,
}));

const ITEMS_PER_PAGE = 12;

export default function StoryListPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(ALL_STORIES.length / ITEMS_PER_PAGE);

  // Cắt dữ liệu hiển thị theo trang
  const currentStories = ALL_STORIES.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-7xl px-4">
        
        {/* Header & Filter Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Sparkles className="size-6 text-primary" />
              Tất Cả Truyện
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Hiển thị tổng cộng {ALL_STORIES.length} bộ truyện
            </p>
          </div>

          {/* Bộ lọc sắp xếp */}
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground" />
            <Select defaultValue="newest">
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Sắp xếp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Mới cập nhật</SelectItem>
                <SelectItem value="hot">Xem nhiều nhất</SelectItem>
                <SelectItem value="rating">Đánh giá cao</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Lưới Card Truyện */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 md:gap-5">
          {currentStories.map((story) => (
            <Card key={story.id} className="group overflow-hidden border-muted/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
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
                  <span className="flex items-center gap-0.5"><Eye className="size-3" /> {story.views}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Phân Trang (Pagination) */}
        <div className="mt-10 flex justify-center">
          <Pagination>
            <PaginationContent>
              {/* Nút Previous */}
              <PaginationItem>
                <PaginationPrevious 
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) setCurrentPage(currentPage - 1);
                  }}
                  className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                />
              </PaginationItem>

              {/* Số Trang */}
              {Array.from({ length: totalPages }, (_, index) => {
                const pageNum = index + 1;
                return (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      href="#"
                      isActive={currentPage === pageNum}
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage(pageNum);
                      }}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}

              {/* Nút Next */}
              <PaginationItem>
                <PaginationNext 
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                  }}
                  className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>

      </div>
    </div>
  );
}