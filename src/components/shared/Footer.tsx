import Link from "next/link";
import { Leaf } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary">
              <Leaf className="size-5" />
              Bagimdan
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              Fresh produce directly from local farmers to your table.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-3">Shop</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/marketplace" className="hover:text-foreground transition-colors">Marketplace</Link></li>
              <li><Link href="/marketplace?category=vegetables" className="hover:text-foreground transition-colors">Vegetables</Link></li>
              <li><Link href="/marketplace?category=fruits" className="hover:text-foreground transition-colors">Fruits</Link></li>
              <li><Link href="/marketplace?category=dairy" className="hover:text-foreground transition-colors">Dairy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-3">Sell</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/register?role=FARMER" className="hover:text-foreground transition-colors">Become a Farmer</Link></li>
              <li><Link href="/farmer/dashboard" className="hover:text-foreground transition-colors">Farmer Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/login" className="hover:text-foreground transition-colors">Sign In</Link></li>
              <li><Link href="/register" className="hover:text-foreground transition-colors">Register</Link></li>
              <li><Link href="/orders" className="hover:text-foreground transition-colors">My Orders</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Bagimdan. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
