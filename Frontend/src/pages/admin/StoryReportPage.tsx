import { Coins, ExternalLink, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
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

const MOCK_STORY_STATS = [
  {
    id: "s1",
    title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    slug: "than-thoai-vo-lam",
    cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=150&q=80",
    totalViews: 450000,
    monthlyViews: 125000,
    coinsEarned: 85200,
    retentionRate: "72%",
  },
  {
    id: "s2",
    title: "Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ",
    slug: "toan-dan-linh-chu",
    cover: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&q=80",
    totalViews: 310000,
    monthlyViews: 89000,
    coinsEarned: 54100,
    retentionRate: "68%",
  },
];

export default function AdminStoryReportPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Báo Cáo Truyện & Doanh Thu Chương</h1>
        <p className="text-sm text-muted-foreground">
          Đánh giá hiệu suất khai thác, lượt mở khóa chương VIP và độ thu hút của từng tác phẩm
        </p>
      </div>

      {/* Top 3 Truyện Mua Chương Nhiều Nhất */}
      <div className="grid gap-4 md:grid-cols-3">
        {MOCK_STORY_STATS.map((story, idx) => (
          <Card key={story.id} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center gap-3 pb-2">
              <div className="size-8 rounded-full bg-amber-500/10 text-amber-500 font-bold flex items-center justify-center shrink-0">
                #{idx + 1}
              </div>
              <div className="overflow-hidden">
                <CardTitle className="text-sm truncate">{story.title}</CardTitle>
                <p className="text-xs text-muted-foreground">Tỷ lệ đọc tiếp: {story.retentionRate}</p>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="flex justify-between items-end border-t pt-2">
                <div>
                  <p className="text-[11px] text-muted-foreground">Xu thu về</p>
                  <p className="text-lg font-bold text-amber-500">{story.coinsEarned.toLocaleString()} Xu</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground text-right">Lượt đọc tháng</p>
                  <p className="text-sm font-semibold text-right">{story.monthlyViews.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bảng chi tiết toàn bộ truyện */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle className="text-base">Thống kê chi tiết từng bộ truyện</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo tên truyện..."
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
                <TableHead>Truyện</TableHead>
                <TableHead className="text-center">Tổng lượt đọc</TableHead>
                <TableHead className="text-center">Lượt đọc tháng này</TableHead>
                <TableHead className="text-center">Doanh thu Xu</TableHead>
                <TableHead className="text-center">Tỷ lệ giữ chân</TableHead>
                <TableHead className="text-right">Chi tiết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_STORY_STATS.map((story) => (
                <TableRow key={story.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={story.cover}
                        alt={story.title}
                        className="size-10 rounded object-cover"
                      />
                      <p className="font-semibold text-sm line-clamp-1">{story.title}</p>
                    </div>
                  </TableCell>

                  <TableCell className="text-center font-medium">
                    {story.totalViews.toLocaleString()}
                  </TableCell>

                  <TableCell className="text-center font-medium text-blue-600 dark:text-blue-400">
                    {story.monthlyViews.toLocaleString()}
                  </TableCell>

                  <TableCell className="text-center font-bold text-amber-500">
                    <div className="flex items-center justify-center gap-1">
                      <Coins className="size-4" />
                      {story.coinsEarned.toLocaleString()}
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">
                      {story.retentionRate}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <Link
                      to={`/admin/stories/${story.id}/edit`}
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
                    >
                      Quản lý <ExternalLink className="size-3" />
                    </Link>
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