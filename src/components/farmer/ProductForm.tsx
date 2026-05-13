"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ImageUpload from "@/components/shared/ImageUpload";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  price: z.coerce.number().positive("Price must be positive"),
  unit: z.string().min(1, "Unit is required"),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  categoryId: z.string().min(1, "Category is required"),
  isActive: z.boolean().optional(),
});

type FormData = z.infer<typeof schema>;

interface Category { id: string; name: string }
interface Product extends FormData { id: string; images: string[] }

interface ProductFormProps {
  product?: Product;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ProductForm({ product, onSuccess, onCancel }: ProductFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/categories").then((r) => r.json()).then(setCategories);
  }, []);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: product ?? {},
  });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    const url = product ? `/api/farmer/products/${product.id}` : "/api/farmer/products";
    const method = product ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, images }),
    });

    const json = await res.json();
    if (!res.ok) {
      setServerError(json.error ?? "Failed to save product");
      return;
    }

    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {serverError && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
          {serverError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 space-y-1.5">
          <label className="text-sm font-medium">Product Name</label>
          <Input placeholder="e.g. Organic Tomatoes" error={errors.name?.message} {...register("name")} />
        </div>

        <div className="sm:col-span-2 space-y-1.5">
          <label className="text-sm font-medium">Description</label>
          <Textarea placeholder="Describe your product..." rows={3} {...register("description")} />
          {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Price</label>
          <Input type="number" step="0.01" placeholder="0.00" error={errors.price?.message} {...register("price")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Unit</label>
          <Input placeholder="e.g. kg, bunch, piece" error={errors.unit?.message} {...register("unit")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Stock</label>
          <Input type="number" placeholder="0" error={errors.stock?.message} {...register("stock")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Category</label>
          <select
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            {...register("categoryId")}
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {errors.categoryId && <p className="text-xs text-destructive">{errors.categoryId.message}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Product Images (up to 4)</label>
        <div className="flex flex-wrap gap-3">
          {images.map((img, i) => (
            <ImageUpload
              key={i}
              value={img}
              onChange={(url) => setImages((prev) => prev.map((v, idx) => idx === i ? url : v))}
              onRemove={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
              folder="products"
            />
          ))}
          {images.length < 4 && (
            <ImageUpload
              onChange={(url) => setImages((prev) => [...prev, url])}
              folder="products"
            />
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input type="checkbox" id="isActive" {...register("isActive")} className="size-4" />
        <label htmlFor="isActive" className="text-sm">Active (visible to buyers)</label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin mr-2" />}
          {product ? "Update Product" : "Create Product"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        )}
      </div>
    </form>
  );
}
