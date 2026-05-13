import type { ReactNode } from "react";
import { Leaf } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Left panel – branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-primary-foreground">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Leaf className="size-6" />
          Bagimdan
        </Link>
        <div>
          <h2 className="text-3xl font-bold leading-tight">
            Fresh produce, straight from the farm to your door.
          </h2>
          <p className="mt-4 text-primary-foreground/80">
            Connect with local farmers, support sustainable agriculture, and enjoy the freshest ingredients.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/60">© {new Date().getFullYear()} Bagimdan</p>
      </div>

      {/* Right panel – form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="lg:hidden flex items-center gap-2 font-bold text-lg text-primary mb-8">
            <Leaf className="size-5" />
            Bagimdan
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
