import { BookOpen, Edit3, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const MOCK_CATEGORIES = [
  { id: "cat1", name: "Tiên Hiệp", slug: "tien-hiep", description: "Truyện tu tiên, thăng cấp, pháp bảo", storiesCount: 120 },
  { id: "cat2", name: "Huyền Huyễn", slug: "huyen-huyen", description: "Thế giới dị giới, phép thuật, thần thoại", storiesCount: 85 },
  { id: "cat3", name: "Đô Thị", slug: "do-thi", description: "Bối cảnh hiện đại, hệ thống, trùng sinh", storiesCount: 64 },
];

export default function AdminCategoriesPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản Lý Thể Loại</h1>
          <p className="text-sm text-muted-foreground">Phân loại truyện giúp độc giả dễ dàng tìm kiếm</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" /> Thêm Thể Loại
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Form thêm nhanh */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Thêm thể loại mới</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Tên thể loại</label>
              <Input placeholder="Ví dụ: Khoa Huyễn" />
            </div>
            <div>
              <label className="text-sm font-medium">Slug (Đường dẫn)</label>
              <Input placeholder="khoa-huyen" />
            </div>
            <div>
              <label className="text-sm font-medium">Mô tả</label>
              <Textarea rows={3} placeholder="Tóm tắt ngắn về thể loại này..." />
            </div>
            <Button className="w-full gap-2">
              <Plus className="size-4" /> Tạo Thể Loại
            </Button>
          </CardContent>
        </Card>

        {/* Bảng danh sách thể loại */}
        <Card className="md:col-span-2">
          <CardHeader className="pt-6 pb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm thể loại..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên thể loại</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead className="text-center">Số truyện</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_CATEGORIES.map((cat) => (
                  <TableRow key={cat.id}>
                    <TableCell>
                      <div>
                        <p className="font-semibold text-sm">{cat.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{cat.description}</p>
                      </div>
                    </TableCell>
                    <TableCell><code className="text-xs bg-muted px-1.5 py-0.5 rounded">{cat.slug}</code></TableCell>
                    <TableCell className="text-center font-bold">
                      <Badge variant="secondary" className="gap-1">
                        <BookOpen className="size-3" /> {cat.storiesCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon">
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
    </div>
  );
}