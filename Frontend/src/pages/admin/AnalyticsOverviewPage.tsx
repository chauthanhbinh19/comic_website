import {
    ArrowDownRight,
    ArrowUpRight,
    BookOpen,
    Calendar,
    Coins,
    Eye,
    Users
} from "lucide-react";
import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminAnalyticsOverviewPage() {
  const [timeRange, setTimeRange] = useState<string>("30days");

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Thống Kê Tổng Quan</h1>
          <p className="text-sm text-muted-foreground">
            Báo cáo lưu lượng truy cập, tương tác độc giả và tốc độ tăng trưởng
          </p>
        </div>

        {/* Bộ lọc thời gian */}
        <Select value={timeRange} onValueChange={(val) => setTimeRange(val ?? "30days")}>
          <SelectTrigger className="w-[180px]">
            <Calendar className="size-4 mr-2" />
            <SelectValue placeholder="Chọn thời gian" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7days">7 ngày qua</SelectItem>
            <SelectItem value="30days">30 ngày qua</SelectItem>
            <SelectItem value="90days">3 tháng qua</SelectItem>
            <SelectItem value="year">Năm nay</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid Chỉ số KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Lượt Xem (Views)</CardTitle>
            <Eye className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,420,500</div>
            <p className="text-xs text-emerald-500 flex items-center gap-1 mt-1 font-medium">
              <ArrowUpRight className="size-3" /> +18.2% so với tháng trước
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Độc Giả Mới</CardTitle>
            <Users className="size-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+3,840</div>
            <p className="text-xs text-emerald-500 flex items-center gap-1 mt-1 font-medium">
              <ArrowUpRight className="size-3" /> +12.4% tăng trưởng
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tổng Xu Tiêu Dùng</CardTitle>
            <Coins className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">185,400 Xu</div>
            <p className="text-xs text-emerald-500 flex items-center gap-1 mt-1 font-medium">
              <ArrowUpRight className="size-3" /> +8.5% từ khóa chương VIP
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Thời Gian Đọc TB</CardTitle>
            <BookOpen className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24 phút/người</div>
            <p className="text-xs text-rose-500 flex items-center gap-1 mt-1 font-medium">
              <ArrowDownRight className="size-3" /> -2.1% so với tuần trước
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Biểu đồ giả lập và Phân tích chi tiết */}
      <div className="grid gap-6 md:grid-cols-7">
        {/* Biểu đồ chính */}
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Lưu Lượng Truy Cập Độc Giả</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] flex items-end justify-between gap-2 pt-6 px-2 border-b">
              {/* Giả lập các cột biểu đồ */}
              {[40, 55, 35, 70, 85, 60, 95, 100, 75, 90, 110, 125].map((val, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <div 
                    className="w-full bg-primary/20 group-hover:bg-primary transition-all rounded-t" 
                    style={{ height: `${val}px` }} 
                  />
                  <span className="text-[10px] text-muted-foreground">T{idx + 1}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center text-xs text-muted-foreground mt-4">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" /> Lượt đọc chương
              </span>
              <span>Đơn vị: Nghìn lượt</span>
            </div>
          </CardContent>
        </Card>

        {/* Thống kê thiết bị & Khung giờ hot */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Thiết Bị & Khung Giờ Đọc</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-xs font-semibold mb-2">Thiết bị truy cập</p>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Mobile (iOS/Android)</span>
                    <span className="font-bold">78%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 w-[78%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Máy tính (Desktop)</span>
                    <span className="font-bold">22%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 w-[22%]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t">
              <p className="text-xs font-semibold mb-2">Khung giờ hoạt động cao điểm</p>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2 rounded bg-muted/50">
                  <p className="text-muted-foreground">Buổi trưa</p>
                  <p className="font-bold text-primary mt-0.5">11:30 - 13:30</p>
                </div>
                <div className="p-2 rounded bg-muted/50">
                  <p className="text-muted-foreground">Buổi tối</p>
                  <p className="font-bold text-primary mt-0.5">20:00 - 23:00</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}