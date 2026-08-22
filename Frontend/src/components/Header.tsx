import { BookOpen, Flame, Heart, History, Menu, Search, Sparkles, User } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        
        {/* Mobile Menu & Logo */}
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <BookOpen className="size-4" />
                    </div>
                    <span className="font-bold">Tiendetruyen</span>
                  </SheetTitle>
                </SheetHeader>

                <form onSubmit={handleSearch} className="mt-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Tìm truyện..."
                      className="pl-9"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </form>

                <nav className="mt-6 flex flex-col gap-1">
                  <Button asChild variant="ghost" className="justify-start gap-3">
                    <Link to="/"><BookOpen className="size-4" />Trang chủ</Link>
                  </Button>
                  <Button asChild variant="ghost" className="justify-start gap-3">
                    <Link to="/search?sort=new"><Sparkles className="size-4" />Truyện mới</Link>
                  </Button>
                  <Button asChild variant="ghost" className="justify-start gap-3">
                    <Link to="/search?sort=hot"><Flame className="size-4" />Truyện hot</Link>
                  </Button>
                  <Separator className="my-2" />
                  <Button asChild variant="ghost" className="justify-start gap-3">
                    <Link to="/lich-su"><History className="size-4" />Lịch sử đọc</Link>
                  </Button>
                  <Button asChild variant="ghost" className="justify-start gap-3">
                    <Link to="/yeu-thich"><Heart className="size-4" />Tủ truyện yêu thích</Link>
                  </Button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>

          <Link to="/" className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <BookOpen className="size-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">Tiendetruyen</span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost">
            <Link to="/">Trang chủ</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/search?sort=new">Truyện mới</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/search?sort=hot">Truyện hot</Link>
          </Button>
        </nav>

        {/* Desktop Search Bar */}
        <form onSubmit={handleSearch} className="hidden flex-1 max-w-sm md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm tên truyện, tác giả..."
              className="h-9 rounded-full pl-9 pr-4 bg-muted/50 focus-visible:bg-background"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>

        {/* User Profile / Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <User className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem asChild>
              <Link to="/profile"><User className="mr-2 size-4" />Trang cá nhân</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/lich-su"><History className="mr-2 size-4" />Lịch sử đọc</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/yeu-thich"><Heart className="mr-2 size-4" />Yêu thích</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/login">Đăng nhập / Đăng ký</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}