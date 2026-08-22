import { CheckCircle2, Clock, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const MOCK_SCHEDULES = [
  {
    id: "sch1",
    storyTitle: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    chapterTitle: "Chương 246: Đại Chiến Đỉnh Thần Sơn",
    scheduledAt: "2026-08-21 18:00",
    status: "pending",
  },
  {
    id: "sch2",
    storyTitle: "Toàn Dân Lĩnh Chủ",
    chapterTitle: "Chương 113: Lĩnh Địa Cấp 5",
    scheduledAt: "2026-08-21 21:30",
    status: "pending",
  },
  {
    id: "sch3",
    storyTitle: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    chapterTitle: "Chương 245: Khởi Đầu Mới",
    scheduledAt: "2026-08-21 08:00",
    status: "published",
  },
];

export default function AdminSchedulePage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lịch Hẹn Đăng Chương</h1>
          <p className="text-sm text-muted-foreground">Tự động xuất bản chương mới theo khung giờ đã cài đặt</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" /> Lên Lịch Đăng Chương
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bộ truyện</TableHead>
                <TableHead>Tên chương</TableHead>
                <TableHead>Thời gian đăng dự kiến</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_SCHEDULES.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold text-sm">{item.storyTitle}</TableCell>
                  <TableCell className="text-sm">{item.chapterTitle}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Clock className="size-3.5 text-primary" />
                      {item.scheduledAt}
                    </div>
                  </TableCell>
                  <TableCell>
                    {item.status === "pending" ? (
                      <Badge className="bg-amber-500/10 text-amber-500 border-0 gap-1">
                        <Clock className="size-3" /> Chờ xuất bản
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-500/10 text-emerald-500 border-0 gap-1">
                        <CheckCircle2 className="size-3" /> Đã đăng
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" title="Hủy lịch">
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