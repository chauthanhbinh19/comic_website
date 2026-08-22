import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { 
  BookOpen, 
  Heart, 
  Plus, 
  Star, 
  Eye, 
  Clock, 
  User, 
  ListOrdered, 
  MessageSquare, 
  Send,
  Share2,
  BookmarkCheck
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Mock data chi tiết truyện
const STORY_DATA = {
  id: "1",
  title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
  slug: "than-thoai-vo-lam",
  author: "Thiên Sách",
  status: "Đang ra",
  views: "1.2M",
  rating: 4.9,
  ratingCount: 3240,
  favorites: "45.2K",
  cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&q=80",
  banner: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&q=80",
  genres: ["Tiên Hiệp", "Trọng Sinh", "Huyền Huyễn", "Hệ Thống"],
  description: `Sau khi đạt đến cảnh giới vô thượng Ma Đế, Cửu Thiên Huyền Tôn bị chính người anh em chí thiết phản bội trong lúc đột phá Thái Khư. Linh hồn không diệt, hắn trùng sinh quay về năm 18 tuổi – thời điểm gia tộc chưa bị diệt vong, người thân vẫn còn sống.

Với kinh nghiệm hàng vạn năm tu luyện cùng trí nhớ về vô số kho báu, hắn quyết định nghịch thiên cải mệnh, giẫm đạp mọi thiên tài, sửa chữa những tiếc nuối lớn nhất cuộc đời...`,
  chapters: Array.from({ length: 25 }, (_, i) => ({
    id: `${245 - i}`,
    title: `Chương ${245 - i}: ${i === 0 ? "Quyết chiến đỉnh Tuyết Sơn" : "Sức mạnh Ma Đế thức tỉnh (" + (245 - i) + ")"}`,
    updatedAt: i === 0 ? "10 phút trước" : `${i} ngày trước`,
  })),
  comments: [
    { id: "1", user: "MinhTu2026", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MinhTu", content: "Main bá khí quá, hóng chương mới từng giờ!", time: "2 giờ trước" },
    { id: "2", user: "ThienLong", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=ThienLong", content: "Truyện cuốn thực sự, tác giả ra đều tay nha.", time: "1 ngày trước" },
  ]
};

export default function StoryDetailPage() {
  const { slug } = useParams();
  const [isFavorite, setIsFavorite] = useState(false);
  const [inLibrary, setInLibrary] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState(STORY_DATA.comments);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const newCmt = {
      id: Date.now().toString(),
      user: "Bạn (Tôi)",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Me",
      content: commentText,
      time: "Vừa xong",
    };

    setComments([newCmt, ...comments]);
    setCommentText("");
  };

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* 1. HERO BANNER HEADER */}
      <div className="relative overflow-hidden bg-black/90 text-white">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-25 blur-md scale-105"
          style={{ backgroundImage: `url(${STORY_DATA.banner})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 py-8 md:py-12">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start">
            
            {/* Ảnh bìa */}
            <div className="w-44 sm:w-52 shrink-0 overflow-hidden rounded-xl shadow-2xl ring-2 ring-white/10">
              <img 
                src={STORY_DATA.cover} 
                alt={STORY_DATA.title}
                className="aspect-[3/4] w-full object-cover" 
              />
            </div>

            {/* Thông tin chi tiết */}
            <div className="flex-1 text-center md:text-left space-y-4">
              <div className="flex flex-wrap justify-center md:justify-start gap-2">
                {STORY_DATA.genres.map((g) => (
                  <Badge key={g} variant="secondary" className="bg-white/10 text-white hover:bg-white/20">
                    {g}
                  </Badge>
                ))}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
                {STORY_DATA.title}
              </h1>

              <div className="flex flex-wrap justify-center md:justify-start items-center gap-4 text-xs sm:text-sm text-gray-300">
                <span className="flex items-center gap-1"><User className="size-4 text-primary" /> {STORY_DATA.author}</span>
                <span>•</span>
                <span className="text-emerald-400 font-medium">{STORY_DATA.status}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-400" /> {STORY_DATA.rating} ({STORY_DATA.ratingCount})</span>
                <span>•</span>
                <span className="flex items-center gap-1"><Eye className="size-4" /> {STORY_DATA.views}</span>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-3">
                <Button asChild size="lg" className="rounded-full px-6 gap-2 font-semibold">
                  <Link to={`/story/${slug}/chapter-1`}>
                    <BookOpen className="size-4" /> Đọc Từ Đầu
                  </Link>
                </Button>

                <Button 
                  variant={isFavorite ? "default" : "outline"} 
                  size="lg" 
                  onClick={() => setIsFavorite(!isFavorite)}
                  className={`rounded-full px-5 gap-2 border-white/20 ${isFavorite ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-white/5 text-white hover:bg-white/10"}`}
                >
                  <Heart className={`size-4 ${isFavorite ? "fill-white" : ""}`} />
                  {isFavorite ? "Đã Thích" : "Yêu Thích"}
                </Button>

                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={() => setInLibrary(!inLibrary)}
                  className="rounded-full px-5 gap-2 border-white/20 bg-white/5 text-white hover:bg-white/10"
                >
                  {inLibrary ? <BookmarkCheck className="size-4 text-emerald-400" /> : <Plus className="size-4" />}
                  {inLibrary ? "Trong Tủ Sách" : "Thêm Tủ Sách"}
                </Button>

                <Button variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/10">
                  <Share2 className="size-4" />
                </Button>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 2. NỘI DUNG NỀN & TABS */}
      <div className="mx-auto max-w-7xl px-4 pt-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
            <TabsTrigger value="overview">Giới Thiệu & Chương</TabsTrigger>
            <TabsTrigger value="comments">Bình Luận ({comments.length})</TabsTrigger>
          </TabsList>

          {/* TAB 1: TÓM TẮT & DANH SÁCH CHƯƠNG */}
          <TabsContent value="overview" className="space-y-8">
            {/* Tóm tắt */}
            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="text-lg font-bold">Nội Dung Truyện</h3>
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {STORY_DATA.description}
                </p>
              </CardContent>
            </Card>

            {/* Danh Sách Chương */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <ListOrdered className="size-5 text-primary" />
                  Danh Sách Chương
                </h3>
                <span className="text-xs text-muted-foreground">Mới nhất: Chương 245</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {STORY_DATA.chapters.map((chap) => (
                  <Link
                    key={chap.id}
                    to={`/story/${slug}/chapter-${chap.id}`}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:border-primary hover:text-primary transition-colors text-sm"
                  >
                    <span className="font-medium truncate">{chap.title}</span>
                    <span className="text-[11px] text-muted-foreground shrink-0 ml-2">{chap.updatedAt}</span>
                  </Link>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: BÌNH LUẬN */}
          <TabsContent value="comments" className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-6">
                <form onSubmit={handleAddComment} className="flex gap-3">
                  <Input 
                    placeholder="Viết bình luận của bạn..." 
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <Button type="submit" className="gap-2">
                    <Send className="size-4" /> Gửi
                  </Button>
                </form>

                <div className="space-y-4 divide-y">
                  {comments.map((cmt) => (
                    <div key={cmt.id} className="pt-4 first:pt-0 flex gap-3">
                      <img src={cmt.avatar} alt={cmt.user} className="size-9 rounded-full bg-muted" />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">{cmt.user}</span>
                          <span className="text-xs text-muted-foreground">{cmt.time}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{cmt.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}