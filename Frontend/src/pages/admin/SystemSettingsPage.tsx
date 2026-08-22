import { Globe, Save, Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export default function AdminSystemSettingsPage() {
  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cấu Hình Website</h1>
          <p className="text-sm text-muted-foreground">Quản lý tên miền, thông tin liên hệ, SEO và chế độ hệ thống</p>
        </div>
        <Button className="gap-2">
          <Save className="size-4" /> Lưu Thay Đổi
        </Button>
      </div>

      <div className="space-y-6">
        {/* Thông tin chung & SEO */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="size-4 text-primary" /> Thông Tin Căn Bản & SEO
            </CardTitle>
            <CardDescription>Cấu hình hiển thị trên thẻ Google Search và mạng xã hội</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Tên Website</label>
                <Input defaultValue="Mê Truyện Chữ - Đọc Truyện Online" />
              </div>
              <div>
                <label className="text-sm font-medium">Hotline Hỗ Trợ</label>
                <Input defaultValue="1900 6789" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Email Liên Hệ / CSKH</label>
              <Input defaultValue="support@metruyenchu.com" />
            </div>

            <div>
              <label className="text-sm font-medium">Mô tả SEO Trang Chủ (Meta Description)</label>
              <Textarea
                rows={3}
                defaultValue="Website đọc truyện chữ online hay nhất, cập nhật liên tục các bộ truyện Tiên Hiệp, Huyền Huyễn, Đô Thị mượt mà nhất."
              />
            </div>
          </CardContent>
        </Card>

        {/* Trạng thái hệ thống */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wrench className="size-4 text-amber-500" /> Trạng Thái Hệ Thống
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-semibold text-sm">Chế độ Bảo Trì (Maintenance Mode)</p>
                <p className="text-xs text-muted-foreground">
                  Khi bật, chỉ Admin mới có thể truy cập website. Độc giả sẽ thấy trang thông báo bảo trì.
                </p>
              </div>
              <Switch />
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-semibold text-sm">Cho phép đăng ký tài khoản mới</p>
                <p className="text-xs text-muted-foreground">Tắt tính năng này nếu hệ thống đang bị spam tài khoản ảo.</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}