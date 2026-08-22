import { Edit3, Link as LinkIcon, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const MOCK_BANNERS = [
  {
    id: "b1",
    title: "Sự kiện Nạp Xu x2 Tháng 8",
    image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500&q=80",
    position: "Hero Carousel",
    link: "/su-kien/x2-nap-xu",
    isActive: true,
  },
  {
    id: "b2",
    title: "Banner Cột Phải - Thần Thoại Võ Lâm",
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80",
    position: "Sidebar Right",
    link: "/truyen/than-thoai-vo-lam",
    isActive: false,
  },
];

export default function AdminBannersPage() {
//   const [positionFilter, setPositionFilter] = useState<string>("all");

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản Lý Banner & Quảng Cáo</h1>
          <p className="text-sm text-muted-foreground">Cấu hình hình ảnh khuyến mãi và vị trí hiển thị trên website</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" /> Thêm Banner Mới
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Xem trước</TableHead>
                <TableHead>Tiêu đề Banner</TableHead>
                <TableHead>Vị trí hiển thị</TableHead>
                <TableHead>Đường dẫn liên kết</TableHead>
                <TableHead className="text-center">Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_BANNERS.map((banner) => (
                <TableRow key={banner.id}>
                  <TableCell>
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="w-24 h-12 rounded object-cover border"
                    />
                  </TableCell>
                  <TableCell className="font-semibold text-sm">{banner.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{banner.position}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                    <span className="flex items-center gap-1">
                      <LinkIcon className="size-3 shrink-0" />
                      {banner.link}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch checked={banner.isActive} />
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