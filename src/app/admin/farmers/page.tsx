"use client";

import { useEffect, useState } from "react";
import { Loader2, CheckCircle, XCircle, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface FarmerUser {
  id: string;
  name: string | null;
  email: string;
  createdAt: string;
  farm: {
    id: string;
    name: string;
    location: string;
    isApproved: boolean;
    description: string;
  } | null;
}

export default function AdminFarmersPage() {
  const [farmers, setFarmers] = useState<FarmerUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/farmers")
      .then((r) => r.json())
      .then(setFarmers)
      .finally(() => setLoading(false));
  }, []);

  const toggleApproval = async (farmId: string, isApproved: boolean) => {
    setUpdating(farmId);
    const res = await fetch(`/api/admin/farmers/${farmId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isApproved }),
    });

    if (res.ok) {
      setFarmers((prev) =>
        prev.map((f) =>
          f.farm?.id === farmId ? { ...f, farm: { ...f.farm!, isApproved } } : f
        )
      );
    }
    setUpdating(null);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Farmers</h1>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
      ) : farmers.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">No registered farmers</p>
      ) : (
        <div className="space-y-3">
          {farmers.map((farmer) => (
            <div key={farmer.id} className="rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{farmer.name ?? farmer.email}</span>
                    {farmer.email !== farmer.name && (
                      <span className="text-sm text-muted-foreground">{farmer.email}</span>
                    )}
                    {farmer.farm ? (
                      <Badge variant={farmer.farm.isApproved ? "success" : "warning"}>
                        {farmer.farm.isApproved ? "Approved" : "Pending"}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">No farm</Badge>
                    )}
                  </div>

                  {farmer.farm && (
                    <div>
                      <p className="text-sm font-medium">{farmer.farm.name}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="size-3" />{farmer.farm.location}
                      </p>
                      {farmer.farm.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{farmer.farm.description}</p>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Joined {new Date(farmer.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
                  </p>
                </div>

                {farmer.farm && (
                  <div className="flex gap-2 shrink-0">
                    {!farmer.farm.isApproved ? (
                      <Button
                        size="sm"
                        onClick={() => toggleApproval(farmer.farm!.id, true)}
                        disabled={updating === farmer.farm.id}
                        className="gap-1.5"
                      >
                        {updating === farmer.farm.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <CheckCircle className="size-3.5" />
                        )}
                        Approve
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleApproval(farmer.farm!.id, false)}
                        disabled={updating === farmer.farm.id}
                        className="gap-1.5 text-destructive hover:text-destructive"
                      >
                        {updating === farmer.farm.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <XCircle className="size-3.5" />
                        )}
                        Revoke
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
