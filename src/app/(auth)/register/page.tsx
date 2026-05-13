"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Leaf, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["BUYER", "FARMER"]),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<"BUYER" | "FARMER">("BUYER");

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: "BUYER" },
  });

  const handleRoleSelect = (role: "BUYER" | "FARMER") => {
    setSelectedRole(role);
    setValue("role", role);
  };

  const onSubmit = async (data: FormData) => {
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Registration failed");
      return;
    }

    // Auto sign in after registration
    await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    router.push(data.role === "FARMER" ? "/farmer/dashboard" : "/marketplace");
    router.refresh();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Join Bagimdan today</p>

      {/* Role selector */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleRoleSelect("BUYER")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors",
            selectedRole === "BUYER"
              ? "border-primary bg-primary/5 text-primary"
              : "border-border text-muted-foreground hover:border-primary/50"
          )}
        >
          <ShoppingBag className="size-6" />
          I want to buy
        </button>
        <button
          type="button"
          onClick={() => handleRoleSelect("FARMER")}
          className={cn(
            "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors",
            selectedRole === "FARMER"
              ? "border-primary bg-primary/5 text-primary"
              : "border-border text-muted-foreground hover:border-primary/50"
          )}
        >
          <Leaf className="size-6" />
          I am a farmer
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        {error && (
          <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <input type="hidden" {...register("role")} />

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Full name</label>
          <Input placeholder="John Doe" error={errors.name?.message} {...register("name")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Email</label>
          <Input type="email" placeholder="you@example.com" error={errors.email?.message} {...register("email")} />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Password</label>
          <Input type="password" placeholder="••••••••" error={errors.password?.message} {...register("password")} />
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
