import { Bell, CheckCircle2, Send } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const MOCK_NOTIFICATIONS = [
  {
    id: "n1",
    title: "Bảo trì hệ thống nạp Xu",
    message: "Hệ thống nạp Momo sẽ tạm bảo trì từ 00:00 đến 02:00 ngày mai.",
    target: "Tất cả độc giả",
    sentAt: "2026-08-20 15:30",
    status: "sent",
  },
  {
    id: "n2",
    title: "Thưởng Xu độc giả VIP",
    message: "Tặng 100 Xu tri ân các tài khoản VIP có hoạt động trong tháng.",
    target: "Thành viên VIP",
    sentAt: "2026-08-15 10:00",
    status: "sent",
  },
];

export default function AdminNotificationsPage() {
  const [targetGroup, setTargetGroup] = useState<string>("all");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thông Báo Hệ Thống</h1>
        <p className="text-sm text-muted-foreground">Gửi thông báo Push hoặc Popup thông tin sự kiện đến người dùng</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Form gửi thông báo */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="size-4 text-primary" /> Soạn Thông Báo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Đối tượng nhận</label>
              <Select value={targetGroup} onValueChange={(val) => setTargetGroup(val ?? "all")}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn đối tượng" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả độc giả</SelectItem>
                  <SelectItem value="vip">Chỉ độc giả VIP</SelectItem>
                  <SelectItem value="authors">Chỉ Tác giả / Dịch giả</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Tiêu đề thông báo</label>
              <Input placeholder="Nhập tiêu đề..." />
            </div>

            <div>
              <label className="text-sm font-medium">Nội dung chi tiết</label>
              <Textarea rows={4} placeholder="Nhập nội dung thông báo..." />
            </div>

            <Button className="w-full gap-2">
              <Send className="size-4" /> Phát Thông Báo
            </Button>
          </CardContent>
        </Card>

        {/* Lịch sử phát thông báo */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Lịch sử thông báo đã gửi</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tiêu đề & Nội dung</TableHead>
                  <TableHead>Đối tượng</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_NOTIFICATIONS.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-semibold text-sm">{item.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{item.message}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.target}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.sentAt}</TableCell>
                    <TableCell className="text-right">
                      <Badge className="bg-emerald-500/10 text-emerald-500 border-0 gap-1">
                        <CheckCircle2 className="size-3" /> Đã gửi
                      </Badge>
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