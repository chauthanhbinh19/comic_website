import {
    CheckCircle2,
    Clock,
    Edit3,
    Plus,
    Search,
    Trash2
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

// Mock Data Truyện
const MOCK_STORIES = [
  {
    id: "s1",
    title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    slug: "than-thoai-vo-lam",
    cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=150&q=80",
    categories: ["Tiên Hiệp", "Huyền Huyễn"],
    chaptersCount: 245,
    views: 125000,
    status: "ongoing", // ongoing | completed | hidden
    updatedAt: "2026-08-20",
  },
  {
    id: "s2",
    title: "Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ",
    slug: "toan-dan-linh-chu",
    cover: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&q=80",
    categories: ["Hệ Thống", "Xuyên Không"],
    chaptersCount: 112,
    views: 89000,
    status: "completed",
    updatedAt: "2026-08-15",
  },
];

export default function AdminStoryListPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản Lý Truyện</h1>
          <p className="text-sm text-muted-foreground">
            Danh sách tất cả các bộ truyện trên hệ thống
          </p>
        </div>
        <Button render={<Link to="/admin/stories/create" />} className="gap-2">
            <Plus className="size-4" /> Thêm Truyện Mới
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm theo tên truyện..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Truyện</TableHead>
                <TableHead>Thể loại</TableHead>
                <TableHead className="text-center">Số chương</TableHead>
                <TableHead className="text-center">Lượt xem</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_STORIES.map((story) => (
                <TableRow key={story.id}>
                  {/* Ảnh + Tên */}
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={story.cover}
                        alt={story.title}
                        className="size-12 rounded object-cover"
                      />
                      <div>
                        <p className="font-semibold text-sm line-clamp-1">{story.title}</p>
                        <p className="text-xs text-muted-foreground">Cập nhật: {story.updatedAt}</p>
                      </div>
                    </div>
                  </TableCell>

                  {/* Thể loại */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {story.categories.map((cat) => (
                        <Badge key={cat} variant="secondary" className="text-[10px]">
                          {cat}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>

                  {/* Số chương */}
                  <TableCell className="text-center font-medium">
                    {story.chaptersCount}
                  </TableCell>

                  {/* Lượt xem */}
                  <TableCell className="text-center font-medium">
                    {story.views.toLocaleString()}
                  </TableCell>

                  {/* Trạng thái */}
                  <TableCell>
                    {story.status === "ongoing" ? (
                      <Badge className="bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-0 gap-1">
                        <Clock className="size-3" /> Đang ra
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-0 gap-1">
                        <CheckCircle2 className="size-3" /> Hoàn thành
                      </Badge>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        render={<Link to={`/admin/stories/${story.id}/edit`} />}
                        >
                        <Edit3 className="size-4 text-blue-500" />
                        </Button>
                      <Button variant="ghost" size="icon">
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}