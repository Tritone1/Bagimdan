import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";

const features = [
  { icon: "🌱", title: "Locally Sourced", description: "Fresh produce grown by verified local farmers in your region." },
  { icon: "🚜", title: "Direct from Farm", description: "No middlemen — buy directly and support the farming community." },
  { icon: "🔒", title: "Secure Payments", description: "Powered by Stripe for safe, reliable checkout every time." },
  { icon: "📦", title: "Track Your Order", description: "Get real-time updates from farm to your front door." },
];

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100 py-24 px-4 sm:px-6">
          <div className="mx-auto max-w-4xl text-center space-y-6">
            <span className="inline-block rounded-full bg-green-100 px-4 py-1 text-sm font-medium text-green-700 ring-1 ring-green-200">
              Farm-to-table marketplace
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl text-gray-900">
              Fresh from the farm,<br />
              <span className="text-green-600">right to your door.</span>
            </h1>
            <p className="mx-auto max-w-xl text-lg text-gray-600">
              Bagimdan connects you with local farmers. Buy seasonal, organic produce with just a few clicks.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <Link href="/marketplace">
                <Button size="lg" className="w-full sm:w-auto">Shop Now</Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">Sell Your Produce</Button>
              </Link>
            </div>
          </div>

          {/* Decorative circles */}
          <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-green-200/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-emerald-200/30 blur-3xl" />
        </section>

        {/* Features */}
        <section className="py-20 px-4 sm:px-6 bg-white">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl font-bold mb-12">Why Bagimdan?</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <div key={f.title} className="rounded-xl border border-border p-5 space-y-3">
                  <span className="text-3xl">{f.icon}</span>
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-4 sm:px-6 bg-green-600">
          <div className="mx-auto max-w-2xl text-center space-y-5">
            <h2 className="text-3xl font-bold text-white">Ready to start shopping?</h2>
            <p className="text-green-100">Join thousands of customers who support local farmers every week.</p>
            <Link href="/marketplace">
              <Button size="lg" variant="secondary" className="mt-2">
                Browse Products
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
