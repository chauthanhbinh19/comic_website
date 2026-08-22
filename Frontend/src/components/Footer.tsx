import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

export default function Footer() {
  return (
    <footer className="border-t bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BookOpen className="size-4" />
              </div>
              <span className="font-bold text-lg">Tiendetruyen</span>
            </div>
            <p className="mt-3 max-w-sm text-sm text-muted-foreground leading-relaxed">
              Nền tảng đọc truyện trực tuyến chất lượng cao, cập nhật liên tục các bộ truyện hot nhất.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Khám phá</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/search?sort=new" className="hover:text-foreground">Truyện mới cập nhật</Link></li>
              <li><Link to="/search?sort=hot" className="hover:text-foreground">Bảng xếp hạng Hot</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Cá nhân</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/lich-su" className="hover:text-foreground">Lịch sử đọc</Link></li>
              <li><Link to="/yeu-thich" className="hover:text-foreground">Truyện theo dõi</Link></li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Lacatruyen. All rights reserved.
        </p>
      </div>
    </footer>
  );
}