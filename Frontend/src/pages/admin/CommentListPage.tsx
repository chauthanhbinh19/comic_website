import { ExternalLink, Search, Trash2 } from "lucide-react";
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

const MOCK_COMMENTS = [
  {
    id: "c1",
    user: {
      name: "Minh Tú",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MinhTu",
    },
    storyTitle: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    storySlug: "than-thoai-vo-lam",
    chapterTitle: "Chương 245",
    content: "Main bá khí quá, hóng chương mới từng giờ!",
    createdAt: "10 phút trước",
  },
  {
    id: "c2",
    user: {
      name: "Spammer123",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Spam",
    },
    storyTitle: "Toàn Dân Lĩnh Chủ",
    storySlug: "toan-dan-linh-chu",
    chapterTitle: "Chương 12",
    content: "Xem sex full hd tai bit.ly/abcxyz...",
    createdAt: "1 giờ trước",
  },
];

export default function AdminCommentListPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Quản Lý Bình Luận</h1>
        <p className="text-sm text-muted-foreground">
          Theo dõi và lọc bỏ các bình luận vi phạm hoặc spam
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm nội dung bình luận..."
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
                <TableHead>Người đăng</TableHead>
                <TableHead>Nội dung bình luận</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_COMMENTS.map((cmt) => (
                <TableRow key={cmt.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        <AvatarImage src={cmt.user.avatar} />
                        <AvatarFallback>{cmt.user.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-sm">{cmt.user.name}</span>
                    </div>
                  </TableCell>

                  <TableCell className="max-w-xs">
                    <p className="text-sm line-clamp-2">{cmt.content}</p>
                  </TableCell>

                  <TableCell>
                    <Link
                      to={`/story/${cmt.storySlug}`}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      {cmt.storyTitle}
                      <ExternalLink className="size-3" />
                    </Link>
                    <span className="text-[11px] text-muted-foreground">{cmt.chapterTitle}</span>
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {cmt.createdAt}
                  </TableCell>

                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" title="Xóa bình luận">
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