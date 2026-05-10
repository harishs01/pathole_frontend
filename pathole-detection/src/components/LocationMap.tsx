import { lazy, Suspense, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const InnerMap = lazy(() =>
  import("./LocationMapInner").then((m) => ({ default: m.LocationMapInner })),
);

interface LocationMapProps {
  latitude: number;
  longitude: number;
  address?: string | null;
  height?: string;
}

export function LocationMap(props: LocationMapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const fallback = (
    <div
      className="flex items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground"
      style={{ height: props.height ?? "320px" }}
    >
      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading map…
    </div>
  );

  if (!mounted) return fallback;
  return (
    <Suspense fallback={fallback}>
      <InnerMap {...props} />
    </Suspense>
  );
}
