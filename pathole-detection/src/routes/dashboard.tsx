import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, MapPin, Plus, XCircle } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

interface Complaint {
  id: string;
  image_url: string;
  address: string | null;
  detection_result: string;
  detection_confidence: number | null;
  complaint_id: string | null;
  status: string;
  created_at: string;
}

function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[] | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/login" });
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    void supabase
      .from("complaints")
      .select("id, image_url, address, detection_result, detection_confidence, complaint_id, status, created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => setComplaints(data ?? []));
  }, [user]);

  const submitted = complaints?.filter((c) => c.status === "submitted").length ?? 0;
  const pending = complaints?.filter((c) => c.status === "pending").length ?? 0;
  const total = complaints?.length ?? 0;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              Your reports
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track every pothole you've helped fix.
            </p>
          </div>
          <Link to="/report">
            <Button className="gradient-amber text-primary-foreground border-0 hover:opacity-90 gap-2 h-11">
              <Plus className="h-4 w-4" />
              New report
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total reports" value={total} icon={AlertTriangle} accent="warning" />
          <StatCard label="Submitted" value={submitted} icon={CheckCircle2} accent="success" />
          <StatCard label="Pending" value={pending} icon={Clock} accent="muted" />
        </div>

        {/* List */}
        <div className="mt-10">
          <h2 className="mb-4 font-display text-xl font-semibold">Recent reports</h2>

          {complaints === null ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : complaints.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/30 px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning/10 text-warning">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">No reports yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Spotted a pothole? File your first report — it takes 30 seconds.
              </p>
              <Link to="/report">
                <Button className="mt-6 gradient-amber text-primary-foreground border-0 hover:opacity-90">
                  Report a pothole
                </Button>
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {complaints.map((c) => (
                <ComplaintRow key={c.id} c={c} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accent: "warning" | "success" | "muted";
}) {
  const accentClass =
    accent === "warning"
      ? "bg-warning/10 text-warning"
      : accent === "success"
        ? "bg-success/10 text-success"
        : "bg-muted text-muted-foreground";
  return (
    <div className="rounded-2xl border border-border gradient-card p-5 shadow-elegant">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${accentClass}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 font-display text-3xl font-bold tracking-tight">{value}</div>
    </div>
  );
}

function ComplaintRow({ c }: { c: Complaint }) {
  const detected = c.detection_result === "pothole";
  const submitted = c.status === "submitted";
  return (
    <li className="group flex flex-col gap-4 rounded-xl border border-border gradient-card p-4 shadow-elegant transition-colors hover:border-warning/40 sm:flex-row sm:items-center">
      <img
        src={c.image_url}
        alt="Pothole report"
        className="h-24 w-full rounded-lg object-cover sm:w-32"
        loading="lazy"
      />
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {detected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-medium text-warning">
              <AlertTriangle className="h-3 w-3" /> Pothole
            </span>
          ) : c.detection_result === "no_pothole" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              <XCircle className="h-3 w-3" /> No pothole
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              <Clock className="h-3 w-3" /> Pending
            </span>
          )}
          {submitted && c.complaint_id && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 font-mono text-xs font-medium text-success">
              <CheckCircle2 className="h-3 w-3" /> {c.complaint_id}
            </span>
          )}
        </div>
        {c.address && (
          <p className="mt-1.5 line-clamp-1 flex items-start gap-1.5 text-sm text-foreground/80">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            {c.address}
          </p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">
          {new Date(c.created_at).toLocaleString()}
        </p>
      </div>
    </li>
  );
}
