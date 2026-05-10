import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Brain, Camera, MapPin, ShieldCheck, Zap } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <AppHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-6 pt-24 pb-32 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-warning/30 bg-warning/10 px-4 py-1.5 text-xs font-medium text-warning">
            <AlertTriangle className="h-3.5 w-3.5" />
            AI-powered civic reporting
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-bold tracking-tight text-balance md:text-7xl">
            Spot a pothole.{" "}
            <span className="bg-clip-text text-transparent gradient-amber">
              Fix the city.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground text-balance">
            Snap a photo, let our AI verify the road damage, and we'll file a
            geo-tagged complaint with your municipal portal — all in under 30
            seconds.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/login" search={{ mode: "signup" }}>
              <Button size="lg" className="gradient-amber text-primary-foreground border-0 hover:opacity-90 shadow-glow h-12 px-8">
                Report a pothole
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="ghost" className="h-12 px-8">
                I already have an account →
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <h2 className="text-center text-3xl font-bold tracking-tight md:text-4xl">
          How it works
        </h2>
        <p className="mt-3 text-center text-muted-foreground">
          Four steps. No paperwork. No phone calls.
        </p>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Camera, title: "1. Snap", body: "Upload a photo of the pothole from any device." },
            { icon: Brain, title: "2. Verify", body: "Vision AI confirms it's a genuine road defect." },
            { icon: MapPin, title: "3. Locate", body: "Your GPS coords become a precise street address." },
            { icon: ShieldCheck, title: "4. File", body: "We submit a complaint and return your tracking ID." },
          ].map((step) => (
            <div
              key={step.title}
              className="group relative overflow-hidden rounded-xl border border-border gradient-card p-6 shadow-elegant transition-all hover:border-warning/40 hover:shadow-glow"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-warning/10 text-warning">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA strip */}
      <section className="border-t border-border bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-12 md:flex-row">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg gradient-amber shadow-glow">
              <Zap className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold">Ready to clean up your streets?</h3>
              <p className="text-sm text-muted-foreground">Free to use. Takes 30 seconds.</p>
            </div>
          </div>
          <Link to="/login" search={{ mode: "signup" }}>
            <Button size="lg" className="gradient-amber text-primary-foreground border-0 hover:opacity-90">
              Get started free
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        PotholeWatch · Civic-tech demo · Powered by OpenStreetMap
      </footer>
    </div>
  );
}
