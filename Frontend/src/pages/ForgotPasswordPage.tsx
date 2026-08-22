import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Mail, ArrowLeft, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      // Xử lý gửi email khôi phục ở đây
      console.log("Send reset email to:", email);
      setIsSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-12 relative overflow-hidden">
      {/* Nút quay lại đăng nhập */}
      <Link 
        to="/login" 
        className="absolute top-6 left-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-4" /> Quay lại Đăng nhập
      </Link>

      <Card className="w-full max-w-md shadow-xl border-muted/60">
        {!isSubmitted ? (
          <>
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md mb-2">
                <BookOpen className="size-6" />
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight">Quên mật khẩu?</CardTitle>
              <CardDescription>
                Nhập địa chỉ email của bạn, chúng tôi sẽ gửi liên kết để đặt lại mật khẩu.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Email đăng ký</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="name@example.com"
                      className="pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full font-semibold h-10 mt-2">
                  Gửi Yêu Cầu
                </Button>
              </form>
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 shadow-xs mb-2">
                <CheckCircle2 className="size-8" />
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight">Kiểm tra Email</CardTitle>
              <CardDescription>
                Chúng tôi đã gửi hướng dẫn khôi phục mật khẩu đến địa chỉ email <strong className="text-foreground">{email}</strong>.
              </CardDescription>
            </CardHeader>

            <CardContent className="text-center text-xs text-muted-foreground space-y-3">
              <p>Nếu không thấy email trong Hộp thư đến, vui lòng kiểm tra thư mục Rác (Spam).</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsSubmitted(false)}
                className="mt-2"
              >
                Gửi lại yêu cầu
              </Button>
            </CardContent>
          </>
        )}

        <CardFooter className="justify-center border-t py-4 text-xs text-muted-foreground">
          Đã nhớ mật khẩu?{" "}
          <Link to="/login" className="ml-1 font-semibold text-primary hover:underline">
            Đăng nhập ngay
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}