import { CheckCircle, Coins, Edit, Plus, Tag, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const MOCK_PLANS = [
  { id: "p1", name: "Gói Tân Thủ", coins: 100, bonusCoins: 10, price: 20000, isPopular: false },
  { id: "p2", name: "Gói Phổ Thông", coins: 500, bonusCoins: 70, price: 100000, isPopular: true },
  { id: "p3", name: "Gói Đại Gia", coins: 2000, bonusCoins: 400, price: 350000, isPopular: false },
];

export default function AdminPricingPlanPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản Lý Gói Nạp Xu</h1>
          <p className="text-sm text-muted-foreground">Cấu hình giá tiền, số lượng Xu và khuyến mãi cho độc giả</p>
        </div>
        <Button className="gap-2">
          <Plus className="size-4" /> Thêm Gói Mới
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {MOCK_PLANS.map((plan) => (
          <Card key={plan.id} className={`relative ${plan.isPopular ? "border-primary shadow-md" : ""}`}>
            {plan.isPopular && (
              <Badge className="absolute -top-3 right-4 bg-primary text-primary-foreground">
                <Tag className="size-3 mr-1" /> Bán chạy nhất
              </Badge>
            )}
            <CardHeader>
              <CardTitle className="text-lg">{plan.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <span className="text-3xl font-bold">{plan.price.toLocaleString()}</span>
                <span className="text-muted-foreground text-sm"> VNĐ</span>
              </div>

              <div className="space-y-2 text-sm border-t pt-3">
                <div className="flex items-center gap-2">
                  <Coins className="size-4 text-amber-500" />
                  <span>Xu nhận được: <strong>{plan.coins} Xu</strong></span>
                </div>
                {plan.bonusCoins > 0 && (
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="size-4" />
                    <span>Thưởng khuyến mãi: <strong>+{plan.bonusCoins} Xu</strong></span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <Button variant="outline" size="sm" className="w-full gap-1">
                  <Edit className="size-3.5" /> Sửa
                </Button>
                <Button variant="outline" size="sm" className="w-full gap-1 text-destructive hover:text-destructive">
                  <Trash2 className="size-3.5" /> Xóa
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}