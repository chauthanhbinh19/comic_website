import { ExternalLink, Search, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

const MOCK_RATINGS = [
  {
    id: "r1",
    user: {
      name: "Minh Tú",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MinhTu",
    },
    storyTitle: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    storySlug: "than-thoai-vo-lam",
    score: 5,
    review: "Truyện quá hay, dịch mượt mà chất lượng!",
    createdAt: "2026-08-19",
  },
  {
    id: "r2",
    user: {
      name: "ThienLong",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=ThienLong",
    },
    storyTitle: "Toàn Dân Lĩnh Chủ",
    storySlug: "toan-dan-linh-chu",
    score: 1,
    review: "Truyện dở, buff bẩn quá mức.",
    createdAt: "2026-08-18",
  },
];

export default function AdminRatingListPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Quản Lý Đánh Giá</h1>
        <p className="text-sm text-muted-foreground">
          Danh sách review và điểm đánh giá sao từ độc giả
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm đánh giá..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Độc giả</TableHead>
                <TableHead>Truyện</TableHead>
                <TableHead className="text-center">Điểm sao</TableHead>
                <TableHead>Nội dung nhận xét</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_RATINGS.map((rate) => (
                <TableRow key={rate.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        <AvatarImage src={rate.user.avatar} />
                        <AvatarFallback>{rate.user.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-sm">{rate.user.name}</span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Link
                      to={`/story/${rate.storySlug}`}
                      className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                    >
                      {rate.storyTitle}
                      <ExternalLink className="size-3" />
                    </Link>
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1 font-bold text-amber-500 text-sm">
                      <Star className="size-4 fill-amber-400 text-amber-400" />
                      {rate.score}/5
                    </div>
                  </TableCell>

                  <TableCell className="max-w-xs text-sm text-muted-foreground">
                    {rate.review}
                  </TableCell>

                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" title="Xóa đánh giá">
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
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