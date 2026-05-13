"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ImageUpload from "@/components/shared/ImageUpload";

const schema = z.object({
  name: z.string().min(2, "Farm name is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  location: z.string().min(2, "Location is required"),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
});

type FormData = z.infer<typeof schema>;

interface Farm {
  id: string;
  name: string;
  description: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  imageUrl?: string | null;
  isApproved: boolean;
}

export default function FarmerProfilePage() {
  const [farm, setFarm] = useState<Farm | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageUrl, setImageUrl] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    fetch("/api/farmer/farm")
      .then((r) => r.json())
      .then((data: Farm | null) => {
        setFarm(data);
        if (data) {
          reset({
            name: data.name,
            description: data.description,
            location: data.location,
            latitude: data.latitude ?? undefined,
            longitude: data.longitude ?? undefined,
          });
          if (data.imageUrl) setImageUrl([data.imageUrl]);
        }
      })
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    setSuccess(false);

    const res = await fetch("/api/farmer/farm", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, imageUrl: imageUrl[0] ?? null }),
    });

    const json = await res.json();
    if (!res.ok) {
      setServerError(json.error ?? "Failed to save profile");
      return;
    }

    setFarm(json);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Farm Profile</h1>
        {farm?.isApproved ? (
          <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium">
            <CheckCircle className="size-4" /> Approved
          </span>
        ) : (
          <span className="text-sm text-yellow-600 font-medium">Pending Approval</span>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {serverError}
          </div>
        )}
        {success && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
            Farm profile saved successfully!
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Farm Name</label>
          <Input placeholder="Green Valley Farm" error={errors.name?.message} {...register("name")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Description</label>
          <Textarea placeholder="Tell buyers about your farm..." rows={4} {...register("description")} />
          {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Location</label>
          <Input placeholder="City, Region" error={errors.location?.message} {...register("location")} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Latitude (optional)</label>
            <Input type="number" step="any" placeholder="40.7128" {...register("latitude")} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Longitude (optional)</label>
            <Input type="number" step="any" placeholder="-74.0060" {...register("longitude")} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Farm Photo</label>
          <ImageUpload
            value={imageUrl[0]}
            onChange={(url) => setImageUrl([url])}
            onRemove={() => setImageUrl([])}
            folder="farms"
          />
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin mr-2" />}
          Save Profile
        </Button>
      </form>
    </div>
  );
}
