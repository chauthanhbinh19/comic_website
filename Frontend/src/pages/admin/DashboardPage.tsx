import { Coins, CreditCard, DollarSign, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const MOCK_RECENT_TRANSACTIONS = [
  { id: "tx101", user: "Minh Tú", plan: "Gói 500 Xu", amount: "100.000 VNĐ", method: "Momo", time: "5 phút trước" },
  { id: "tx102", user: "Binh Chau", plan: "Gói 2000 Xu", amount: "350.000 VNĐ", method: "Banking", time: "20 phút trước" },
];

export default function AdminDashboardPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thống Kê Doanh Thu</h1>
        <p className="text-sm text-muted-foreground">Tổng quan chỉ số tài chính và các giao dịch gần đây</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Doanh thu tháng này</CardTitle>
            <DollarSign className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">45.250.000 VNĐ</div>
            <p className="text-xs text-emerald-500 flex items-center gap-0.5 mt-1">
              <TrendingUp className="size-3" /> +12.5% so với tháng trước
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tổng Xu đã bán</CardTitle>
            <Coins className="size-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">250.000 Xu</div>
            <p className="text-xs text-muted-foreground mt-1">Trung bình 8.300 Xu/ngày</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Giao dịch thành công</CardTitle>
            <CreditCard className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,240</div>
            <p className="text-xs text-muted-foreground mt-1">Tỷ lệ thành công 98.2%</p>
          </CardContent>
        </Card>
      </div>

      {/* Bảng giao dịch mới nhất */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Giao dịch vừa phát sinh</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã GD</TableHead>
                <TableHead>Người nạp</TableHead>
                <TableHead>Gói mua</TableHead>
                <TableHead>Số tiền</TableHead>
                <TableHead>Cổng thanh toán</TableHead>
                <TableHead className="text-right">Thời gian</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_RECENT_TRANSACTIONS.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="font-mono text-xs">{tx.id}</TableCell>
                  <TableCell className="font-medium">{tx.user}</TableCell>
                  <TableCell>{tx.plan}</TableCell>
                  <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">{tx.amount}</TableCell>
                  <TableCell><Badge variant="outline">{tx.method}</Badge></TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{tx.time}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}