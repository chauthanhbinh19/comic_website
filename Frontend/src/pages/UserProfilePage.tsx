import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  User, 
  Calendar, 
  MessageSquare, 
  BookOpen, 
  ShieldCheck, 
  Heart,
  UserPlus,
  UserCheck
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Mock Data thông tin người dùng được click
const USER_DATA = {
  id: "u123",
  username: "MinhTu2026",
  displayName: "Minh Tú",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MinhTu",
  role: "Thành viên Cấp 4",
  joinedDate: "Tháng 01, 2025",
  bio: "Mê đọc truyện tiên hiệp, huyền huyễn. Độc giả chân chính không thích drop giữa chừng!",
  stats: {
    commentsCount: 142,
    favoritesCount: 28,
  },
  // Danh sách truyện yêu thích public của user này
  favorites: [
    {
      id: "1",
      title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
      slug: "than-thoai-vo-lam",
      cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&q=80",
      latestChapter: "Chương 245",
    },
    {
      id: "2",
      title: "Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ",
      slug: "toan-dan-linh-chu",
      cover: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&q=80",
      latestChapter: "Chương 112",
    },
  ],
  // Bình luận gần đây
  recentComments: [
    {
      id: "c1",
      storyTitle: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
      storySlug: "than-thoai-vo-lam",
      chapterTitle: "Chương 245",
      content: "Main bá khí quá, hóng chương mới từng giờ!",
      time: "2 giờ trước",
    },
    {
      id: "c2",
      storyTitle: "Đại Phụng Đả Canh Nhân",
      storySlug: "dai-phung-da-canh-nhan",
      chapterTitle: "Chương 1200",
      content: "Đoạn này quay xe gắt quá, không ngờ luôn.",
      time: "1 ngày trước",
    },
  ],
};

export default function UserProfilePage() {
  const { id } = useParams();
  const [isFollowing, setIsFollowing] = useState(false);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-5xl px-4 space-y-6">
        
        {/* 1. Profile Header Card */}
        <Card className="overflow-hidden border-muted/60">
          <div className="h-28 bg-gradient-to-r from-primary/20 via-primary/10 to-background" />
          <CardContent className="relative pt-0 px-6 pb-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-12 sm:-mt-10">
              
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
                <Avatar className="size-24 border-4 border-background shadow-md">
                  <AvatarImage src={USER_DATA.avatar} alt={USER_DATA.displayName} />
                  <AvatarFallback><User /></AvatarFallback>
                </Avatar>
                
                <div className="space-y-1">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <h1 className="text-xl font-bold tracking-tight">{USER_DATA.displayName}</h1>
                    <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
                      <ShieldCheck className="size-3" /> {USER_DATA.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">@{USER_DATA.username}</p>
                </div>
              </div>

              {/* Action Button */}
              <Button 
                variant={isFollowing ? "outline" : "default"}
                size="sm"
                onClick={() => setIsFollowing(!isFollowing)}
                className="gap-2 rounded-full"
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="size-4 text-emerald-500" /> Đã Theo Dõi
                  </>
                ) : (
                  <>
                    <UserPlus className="size-4" /> Theo Dõi
                  </>
                )}
              </Button>
            </div>

            {/* Bio & Meta */}
            <div className="mt-4 pt-4 border-t space-y-3">
              <p className="text-sm text-muted-foreground">{USER_DATA.bio}</p>
              
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5" /> Tham gia {USER_DATA.joinedDate}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="size-3.5" /> {USER_DATA.stats.commentsCount} Bình luận
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="size-3.5" /> {USER_DATA.stats.favoritesCount} Truyện đã thích
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Tabs Nội dung: Bình luận & Truyện yêu thích */}
        <Tabs defaultValue="comments" className="space-y-4">
          <TabsList className="grid w-full sm:w-[350px] grid-cols-2">
            <TabsTrigger value="comments">Bình Luận Mới</TabsTrigger>
            <TabsTrigger value="favorites">Tủ Truyện ({USER_DATA.favorites.length})</TabsTrigger>
          </TabsList>

          {/* TAB 1: BÌNH LUẬN GẦN ĐÂY */}
          <TabsContent value="comments" className="space-y-3">
            {USER_DATA.recentComments.map((cmt) => (
              <Card key={cmt.id} className="border-muted/60">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Link 
                      to={`/story/${cmt.storySlug}`} 
                      className="font-semibold text-primary hover:underline flex items-center gap-1"
                    >
                      <BookOpen className="size-3.5" /> {cmt.storyTitle} • <span className="text-muted-foreground">{cmt.chapterTitle}</span>
                    </Link>
                    <span className="text-muted-foreground">{cmt.time}</span>
                  </div>
                  <p className="text-sm text-foreground/90 bg-muted/40 p-2.5 rounded-md border border-muted/50">
                    "{cmt.content}"
                  </p>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* TAB 2: TRUYỆN CỦA USER */}
          <TabsContent value="favorites">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {USER_DATA.favorites.map((story) => (
                <Card key={story.id} className="group overflow-hidden border-muted/60 hover:-translate-y-1 transition-all">
                  <div className="relative aspect-[3/4] bg-muted">
                    <img 
                      src={story.cover} 
                      alt={story.title} 
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                  </div>
                  <CardContent className="p-3">
                    <h3 className="line-clamp-1 text-xs sm:text-sm font-semibold group-hover:text-primary">
                      <Link to={`/story/${story.slug}`}>{story.title}</Link>
                    </h3>
                    <p className="mt-1 text-[11px] text-muted-foreground">{story.latestChapter}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

      </div>
    </div>
  );
}