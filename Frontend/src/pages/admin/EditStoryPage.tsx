import { ArrowLeft, Edit, Lock, Plus, Save, Trash2, Unlock } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const MOCK_CHAPTERS = [
  { id: "c1", chapterNumber: 1, title: "Trọng sinh về 18 tuổi", coins: 0, createdAt: "2026-08-01" },
  { id: "c2", chapterNumber: 2, title: "Thức tỉnh hệ thống", coins: 0, createdAt: "2026-08-02" },
  { id: "c3", chapterNumber: 3, title: "Đánh mặt phản diện", coins: 5, createdAt: "2026-08-03" },
];

export default function AdminEditStoryPage() {
  const { id } = useParams();
  const [title, setTitle] = useState("Thần Thoại Võ Lâm: Trở Lại Tuổi 18");
  const [author, setAuthor] = useState("Cổ Long");

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4">
        <Button 
            variant="outline" 
            size="icon" 
            render={<Link to="/admin/stories" />}
            >
            <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Chỉnh Sửa Truyện</h1>
          <p className="text-xs text-muted-foreground">ID: {id}</p>
        </div>
      </div>

      <Tabs defaultValue="info" className="space-y-6">
        <TabsList>
          <TabsTrigger value="info">Thông tin truyện</TabsTrigger>
          <TabsTrigger value="chapters">Danh sách chương ({MOCK_CHAPTERS.length})</TabsTrigger>
        </TabsList>

        {/* TAB 1: THÔNG TIN TRUYỆN */}
        <TabsContent value="info">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <label className="text-sm font-medium">Tên truyện</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Tác giả</label>
                <Input value={author} onChange={(e) => setAuthor(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Giới thiệu</label>
                <Textarea rows={5} defaultValue="Mô tả nội dung truyện..." />
              </div>
              <Button className="gap-2">
                <Save className="size-4" /> Cập Nhật Thông Tin
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: QUẢN LÝ CHƯƠNG */}
        <TabsContent value="chapters" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Các chương đã đăng</h2>
            <Button size="sm" className="gap-2">
              <Plus className="size-4" /> Thêm Chương Mới
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {MOCK_CHAPTERS.map((chap) => (
                  <div key={chap.id} className="p-4 flex items-center justify-between hover:bg-muted/50">
                    <div>
                      <p className="font-semibold text-sm">
                        Chương {chap.chapterNumber}: {chap.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{chap.createdAt}</p>
                    </div>

                    <div className="flex items-center gap-4">
                      {chap.coins > 0 ? (
                        <Badge variant="outline" className="text-amber-500 border-amber-500/30 gap-1">
                          <Lock className="size-3" /> {chap.coins} Xu
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 gap-1">
                          <Unlock className="size-3" /> Miễn phí
                        </Badge>
                      )}

                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon">
                          <Edit className="size-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}