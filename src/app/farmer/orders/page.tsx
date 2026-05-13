"use client";

import { useEffect, useState } from "react";
import { Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

interface Order {
  id: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  shippingAddress: string;
  buyer: { id: string; name: string | null; email: string };
  items: { id: string; quantity: number; priceAtPurchase: number; product: { id: string; name: string } }[];
}

const statusColors: Record<OrderStatus, "default" | "success" | "warning" | "destructive"> = {
  PENDING: "warning",
  CONFIRMED: "default",
  SHIPPED: "default",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

const nextStatuses: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
};

export default function FarmerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchOrders = () => {
    setLoading(true);
    fetch("/api/farmer/orders")
      .then((r) => r.json())
      .then(setOrders)
      .finally(() => setLoading(false));
  };

  useEffect(fetchOrders, []);

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    setUpdating(orderId);
    const res = await fetch(`/api/farmer/orders/${orderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
    }
    setUpdating(null);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders</h1>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
          No orders yet
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="rounded-xl border border-border overflow-hidden">
              {/* Header */}
              <button
                className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors text-left"
                onClick={() => setExpanded(expanded === order.id ? null : order.id)}
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm text-muted-foreground">#{order.id.slice(-8).toUpperCase()}</span>
                  <Badge variant={statusColors[order.status]}>{order.status}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {order.buyer.name ?? order.buyer.email}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-semibold">{formatPrice(order.total)}</span>
                  <ChevronDown className={`size-4 text-muted-foreground transition-transform ${expanded === order.id ? "rotate-180" : ""}`} />
                </div>
              </button>

              {/* Expanded */}
              {expanded === order.id && (
                <div className="border-t border-border p-4 space-y-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Items</p>
                    <div className="space-y-1">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span>{item.product.name} ×{item.quantity}</span>
                          <span className="text-muted-foreground">{formatPrice(item.priceAtPurchase * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Shipping to</p>
                    <p className="text-sm">{order.shippingAddress}</p>
                  </div>

                  {nextStatuses[order.status] && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Update Status</p>
                      <div className="flex gap-2 flex-wrap">
                        {nextStatuses[order.status]!.map((s) => (
                          <Button
                            key={s}
                            size="sm"
                            variant={s === "CANCELLED" ? "destructive" : "default"}
                            disabled={updating === order.id}
                            onClick={() => updateStatus(order.id, s)}
                          >
                            {updating === order.id ? <Loader2 className="size-3 animate-spin mr-1" /> : null}
                            Mark as {s}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
