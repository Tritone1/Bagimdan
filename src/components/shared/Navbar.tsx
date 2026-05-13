"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { ShoppingCart, Leaf, Menu, X, User, LogOut, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const { data: session } = useSession();
  const totalItems = useCart((s) => s.totalItems);
  const [menuOpen, setMenuOpen] = useState(false);

  const role = session?.user?.role;

  const dashboardHref =
    role === "FARMER" ? "/farmer/dashboard" :
    role === "ADMIN" ? "/admin/dashboard" :
    "/marketplace";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary">
          <Leaf className="size-5" />
          Bagimdan
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/marketplace" className="text-muted-foreground hover:text-foreground transition-colors">
            Marketplace
          </Link>
          {role === "FARMER" && (
            <Link href="/farmer/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
              My Farm
            </Link>
          )}
          {role === "ADMIN" && (
            <Link href="/admin/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
              Admin
            </Link>
          )}
        </nav>

        {/* Desktop Right */}
        <div className="hidden md:flex items-center gap-3">
          {/* Cart – only for buyers / guests */}
          {role !== "FARMER" && role !== "ADMIN" && (
            <Link href="/cart" className="relative">
              <Button variant="ghost" size="icon">
                <ShoppingCart className="size-5" />
                {totalItems() > 0 && (
                  <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {totalItems()}
                  </span>
                )}
              </Button>
            </Link>
          )}

          {session ? (
            <div className="flex items-center gap-2">
              <Link href={dashboardHref}>
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LayoutDashboard className="size-4" />
                  Dashboard
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="size-4" />
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get started</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 py-4 flex flex-col gap-3 text-sm font-medium">
          <Link href="/marketplace" onClick={() => setMenuOpen(false)} className="text-muted-foreground">Marketplace</Link>
          {role === "FARMER" && <Link href="/farmer/dashboard" onClick={() => setMenuOpen(false)} className="text-muted-foreground">My Farm</Link>}
          {role === "ADMIN" && <Link href="/admin/dashboard" onClick={() => setMenuOpen(false)} className="text-muted-foreground">Admin</Link>}
          {role !== "FARMER" && role !== "ADMIN" && (
            <Link href="/cart" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 text-muted-foreground">
              <ShoppingCart className="size-4" />Cart {totalItems() > 0 && `(${totalItems()})`}
            </Link>
          )}
          {session ? (
            <button onClick={() => signOut({ callbackUrl: "/" })} className="flex items-center gap-2 text-muted-foreground">
              <LogOut className="size-4" />Sign out
            </button>
          ) : (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
              <Link href="/register" onClick={() => setMenuOpen(false)}>Get started</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
