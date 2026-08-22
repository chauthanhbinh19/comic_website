import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Trash2
} from "lucide-react";
import React, { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface BookItem {
  id: string;
  title: string;
  author: string;
  cover: string;
  category: string;
  status: "reading" | "completed" | "plan_to_read";
  progressChapter: string;
}

const INITIAL_BOOKS: BookItem[] = [
  {
    id: "1",
    title: "Thần Thoại Võ Lâm: Trở Lại Tuổi 18",
    author: "Thiên Sách",
    cover: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&q=80",
    category: "Tiên Hiệp",
    status: "reading",
    progressChapter: "Chương 45 / 245",
  },
  {
    id: "2",
    title: "Toàn Dân Lĩnh Chủ: Trồng Chọt Bá Chủ",
    author: "Cửu Trọng Thiên",
    cover: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=300&q=80",
    category: "Hệ Thống",
    status: "plan_to_read",
    progressChapter: "Chương 0 / 112",
  },
  {
    id: "3",
    title: "Đại Phụng Đả Canh Nhân",
    author: "Mại Báo Tiểu Lang Quân",
    cover: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300&q=80",
    category: "Huyền Huyễn",
    status: "completed",
    progressChapter: "Chương 1205 / 1205",
  },
];

export default function LibraryPage() {
  const [books, setBooks] = useState<BookItem[]>(INITIAL_BOOKS);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isOpen, setIsOpen] = useState(false);

  // Form State cho sách mới
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newCategory, setNewCategory] = useState("Tiên Hiệp");
  const [newCover, setNewCover] = useState("");
  const [newStatus, setNewStatus] = useState<"reading" | "completed" | "plan_to_read">("reading");
  const [newProgress, setNewProgress] = useState("");

  // Thêm sách mới vào danh sách
  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newBook: BookItem = {
      id: Date.now().toString(),
      title: newTitle,
      author: newAuthor || "Chưa rõ",
      category: newCategory,
      cover: newCover.trim() || "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=300&q=80",
      status: newStatus,
      progressChapter: newProgress || "Chương 1",
    };

    setBooks([newBook, ...books]);

    // Reset Form
    setNewTitle("");
    setNewAuthor("");
    setNewCover("");
    setNewProgress("");
    setIsOpen(false);
  };

  // Xóa sách
  const handleRemoveBook = (id: string) => {
    setBooks(books.filter((b) => b.id !== id));
  };

  // Lọc sách theo trạng thái
  const filteredBooks = books.filter((b) => {
    if (filterStatus === "all") return true;
    return b.status === filterStatus;
  });

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-7xl px-4">
        
        {/* Header & Action Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <BookMarked className="size-6 text-primary" />
              Tủ Sách Cá Nhân
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Quản lý các bộ truyện bạn tự thêm và đang theo dõi ({books.length} cuốn)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Lọc danh sách */}
            <Select 
              value={filterStatus} 
              onValueChange={(val) => setFilterStatus(val ?? "all")}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="reading">Đang đọc</SelectItem>
                <SelectItem value="plan_to_read">Muốn đọc</SelectItem>
                <SelectItem value="completed">Đã xong</SelectItem>
              </SelectContent>
            </Select>

            {/* Dialog Thêm Sách Mới */}
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger
                render={
                  <Button className="gap-2 font-semibold">
                    <Plus className="size-4" /> Thêm Sách
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Sparkles className="size-5 text-primary" />
                    Thêm Truyện Vào Tủ Sách
                  </DialogTitle>
                  <DialogDescription>
                    Điền thông tin bộ truyện/sách bạn muốn lưu trữ cá nhân.
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleAddBook} className="space-y-4 py-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Tên sách / Truyện *</label>
                    <Input
                      placeholder="Nhập tên truyện..."
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground">Tác giả</label>
                      <Input
                        placeholder="Tên tác giả..."
                        value={newAuthor}
                        onChange={(e) => setNewAuthor(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground">Thể loại</label>
                      <Input
                        placeholder="Tiên hiệp, Đô thị..."
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">Link Ảnh Bìa (URL)</label>
                    <Input
                      placeholder="https://example.com/image.jpg"
                      value={newCover}
                      onChange={(e) => setNewCover(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground">Trạng thái</label>
                      <Select value={newStatus} onValueChange={(v: any) => setNewStatus(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="reading">Đang đọc</SelectItem>
                          <SelectItem value="plan_to_read">Muốn đọc</SelectItem>
                          <SelectItem value="completed">Đã hoàn thành</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground">Tiến độ (VD: Chương 10)</label>
                      <Input
                        placeholder="Chương đã đọc..."
                        value={newProgress}
                        onChange={(e) => setNewProgress(e.target.value)}
                      />
                    </div>
                  </div>

                  <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                      Hủy
                    </Button>
                    <Button type="submit">Lưu Vào Tủ</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Danh Sách Sách Trong Tủ */}
        {filteredBooks.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 md:gap-6">
            {filteredBooks.map((book) => (
              <Card key={book.id} className="group relative overflow-hidden border-muted/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                
                {/* Badge Trạng Thái */}
                <div className="absolute top-2 left-2 z-10">
                  {book.status === "reading" && (
                    <span className="flex items-center gap-1 rounded-md bg-sky-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      <Clock className="size-3" /> Đang đọc
                    </span>
                  )}
                  {book.status === "completed" && (
                    <span className="flex items-center gap-1 rounded-md bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      <CheckCircle2 className="size-3" /> Xong
                    </span>
                  )}
                  {book.status === "plan_to_read" && (
                    <span className="flex items-center gap-1 rounded-md bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      Muốn đọc
                    </span>
                  )}
                </div>

                {/* Nút Xóa */}
                <button
                  onClick={() => handleRemoveBook(book.id)}
                  title="Xóa khỏi tủ sách"
                  className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>

                {/* Ảnh bìa */}
                <div className="relative aspect-[3/4] overflow-hidden bg-muted">
                  <img
                    src={book.cover}
                    alt={book.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <CardContent className="p-3">
                  <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{book.category}</span>
                  <h3 className="line-clamp-1 text-sm font-semibold group-hover:text-primary mt-0.5">
                    {book.title}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">{book.author}</p>
                  
                  <div className="mt-3 flex items-center justify-between border-t pt-2 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">{book.progressChapter}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Empty State khi tủ sách trống */
          <div className="mt-16 flex flex-col items-center justify-center text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
              <BookOpen className="size-8" />
            </div>
            <h2 className="text-xl font-bold">Chưa có cuốn sách nào</h2>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              Tủ sách của bạn chưa có thông tin. Hãy nhấn nút "Thêm Sách" để bổ sung bộ truyện đầu tiên nhé!
            </p>
            <Button onClick={() => setIsOpen(true)} className="mt-6 gap-2">
              <Plus className="size-4" /> Thêm sách ngay
            </Button>
          </div>
        )}

      </div>
    </div>
  );
}