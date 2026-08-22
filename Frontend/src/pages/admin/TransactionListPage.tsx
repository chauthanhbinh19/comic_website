import { CheckCircle2, Clock, Search, XCircle } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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

const MOCK_TRANSACTIONS = [
  { id: "TX-9901", user: "Minh Tú", amount: 100000, coins: 570, method: "Momo", status: "completed", createdAt: "2026-08-21 09:15" },
  { id: "TX-9902", user: "Spammer123", amount: 20000, coins: 110, method: "VNPay", status: "pending", createdAt: "2026-08-21 08:30" },
  { id: "TX-9903", user: "ThienLong", amount: 350000, coins: 2400, method: "Banking", status: "failed", createdAt: "2026-08-20 14:00" },
];

export default function AdminTransactionListPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Lịch Sử Giao Dịch</h1>
        <p className="text-sm text-muted-foreground">Theo dõi toàn bộ lệnh nạp tiền và trạng thái thanh toán</p>
      </div>

      <Card>
        <CardContent className="pt-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo Mã GD hoặc tên độc giả..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={filterStatus} onValueChange={(val) => setFilterStatus(val ?? "all")}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="completed">Thành công</SelectItem>
              <SelectItem value="pending">Đang xử lý</SelectItem>
              <SelectItem value="failed">Thất bại</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã GD</TableHead>
                <TableHead>Độc giả</TableHead>
                <TableHead>Số tiền</TableHead>
                <TableHead className="text-center">Xu cộng</TableHead>
                <TableHead>Phương thức</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thời gian</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_TRANSACTIONS.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="font-mono text-xs font-semibold">{tx.id}</TableCell>
                  <TableCell className="font-medium">{tx.user}</TableCell>
                  <TableCell className="font-semibold">{tx.amount.toLocaleString()} VNĐ</TableCell>
                  <TableCell className="text-center font-bold text-amber-500">+{tx.coins}</TableCell>
                  <TableCell><Badge variant="outline">{tx.method}</Badge></TableCell>
                  <TableCell>
                    {tx.status === "completed" && (
                      <Badge className="bg-emerald-500/10 text-emerald-500 border-0 gap-1">
                        <CheckCircle2 className="size-3" /> Thành công
                      </Badge>
                    )}
                    {tx.status === "pending" && (
                      <Badge className="bg-amber-500/10 text-amber-500 border-0 gap-1">
                        <Clock className="size-3" /> Chờ xử lý
                      </Badge>
                    )}
                    {tx.status === "failed" && (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="size-3" /> Thất bại
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">{tx.createdAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}