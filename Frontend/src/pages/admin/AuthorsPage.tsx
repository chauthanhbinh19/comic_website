import { Edit3, Plus, Search, Trash2 } from "lucide-react";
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

const MOCK_AUTHORS = [
  { id: "a1", name: "Cổ Long", type: "author", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=CoLong", storiesCount: 14, status: "active" },
  { id: "a2", name: "Mực Thích Lặn Nước", type: "author", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=MucThichLanNuoc", storiesCount: 8, status: "active" },
  { id: "a3", name: "Nhóm Dịch Bạch Ngọc Đường", type: "translator", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=BachNgocDuong", storiesCount: 25, status: "active" },
];

export default function AdminAuthorsPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản Lý Tác Giả & Dịch Giả</h1>
          <p className="text-sm text-muted-foreground">Thông tin các tác giả nguyên tác và nhóm dịch thuật</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" /> Thêm Tác Giả / Dịch Giả
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm tác giả hoặc dịch giả..."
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
                <TableHead>Tên / Nhóm</TableHead>
                <TableHead>Phân loại</TableHead>
                <TableHead className="text-center">Số tác phẩm</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_AUTHORS.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={item.avatar} />
                        <AvatarFallback>{item.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-sm">{item.name}</span>
                    </div>
                  </TableCell>

                  <TableCell>
                    {item.type === "author" ? (
                      <Badge variant="outline" className="border-blue-500/30 text-blue-500">Tác giả</Badge>
                    ) : (
                      <Badge variant="outline" className="border-purple-500/30 text-purple-500">Dịch giả / Nhóm dịch</Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-center font-medium">
                    {item.storiesCount} tác phẩm
                  </TableCell>

                  <TableCell>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-0">Hoạt động</Badge>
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
  );
}