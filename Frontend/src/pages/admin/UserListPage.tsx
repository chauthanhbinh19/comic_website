import {
    Coins,
    Search,
    ShieldCheck,
    UserCheck,
    UserX
} from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

const MOCK_USERS = [
  {
    id: "u1",
    displayName: "Minh Tú",
    email: "minhtu@gmail.com",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MinhTu",
    role: "user",
    coins: 1500,
    status: "active",
    createdAt: "2026-01-15",
  },
  {
    id: "u2",
    displayName: "Binh Chau",
    email: "binhchau@gmail.com",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=BinhChau",
    role: "admin",
    coins: 99999,
    status: "active",
    createdAt: "2025-10-10",
  },
  {
    id: "u3",
    displayName: "Spammer123",
    email: "spam@gmail.com",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Spam",
    role: "user",
    coins: 0,
    status: "banned",
    createdAt: "2026-08-01",
  },
];

export default function AdminUserListPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Quản Lý Người Dùng</h1>
        <p className="text-sm text-muted-foreground">
          Quản lý tài khoản độc giả, phân quyền và điều chỉnh số dư xu
        </p>
      </div>

      {/* Tìm kiếm */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo tên hoặc email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Bảng danh sách */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người dùng</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead className="text-center">Số dư Xu</TableHead>
                <TableHead>Trạng thái</TableHead>

                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_USERS.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback>{user.displayName[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-sm">{user.displayName}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    {user.role === "admin" ? (
                      <Badge className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-0 gap-1">
                        <ShieldCheck className="size-3" /> Admin
                      </Badge>
                    ) : (
                      <Badge variant="outline">User</Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-center font-bold text-amber-500">
                    <div className="flex items-center justify-center gap-1">
                      <Coins className="size-4" />
                      {user.coins.toLocaleString()}
                    </div>
                  </TableCell>

                  <TableCell>
                    {user.status === "active" ? (
                      <Badge className="bg-emerald-500/10 text-emerald-500 border-0">Hoạt động</Badge>
                    ) : (
                      <Badge variant="destructive">Đã khóa</Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon" title="Cộng xu">
                        <Coins className="size-4 text-amber-500" />
                      </Button>
                      {user.status === "active" ? (
                        <Button variant="ghost" size="icon" title="Khóa tài khoản">
                          <UserX className="size-4 text-destructive" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" title="Mở khóa">
                          <UserCheck className="size-4 text-emerald-500" />
                        </Button>
                      )}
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