import { ArrowLeft, Save, Upload } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIES_LIST = ["Tiên Hiệp", "Huyền Huyễn", "Đô Thị", "Xuyên Không", "Hệ Thống", "Võ Lâm"];

export default function AdminCreateStoryPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const handleCategoryToggle = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Gọi API POST /api/v1/stories
    console.log({ title, author, description, selectedCategories });
    navigate("/admin/stories");
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button 
            variant="outline" 
            size="icon" 
            render={<Link to="/admin/stories" />}
            >
            <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Thêm Truyện Mới</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Tên truyện</label>
              <Input
                placeholder="Nhập tên truyện..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Tác giả</label>
              <Input
                placeholder="Tên tác giả..."
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Thể loại</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {CATEGORIES_LIST.map((cat) => {
                  const isSelected = selectedCategories.includes(cat);
                  return (
                    <Button
                      key={cat}
                      type="button"
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleCategoryToggle(cat)}
                    >
                      {cat}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Mô tả / Giới thiệu</label>
              <Textarea
                placeholder="Viết tóm tắt nội dung truyện..."
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Ảnh bìa (Cover URL)</label>
              <div className="flex gap-2 mt-1">
                <Input placeholder="https://domain.com/image.jpg" />
                <Button type="button" variant="outline" className="gap-2">
                  <Upload className="size-4" /> Tải lên
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" type="button" onClick={() => navigate("/admin/stories")}>
            Hủy
          </Button>
          <Button type="submit" className="gap-2">
            <Save className="size-4" /> Lưu Truyện
          </Button>
        </div>
      </form>
    </div>
  );
}