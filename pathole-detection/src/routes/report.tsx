import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MapPin,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { LocationMap } from "@/components/LocationMap";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentPosition, reverseGeocode } from "@/lib/geo";

export const Route = createFileRoute("/report")({
  component: ReportPage,
});

type Step = "idle" | "uploading" | "detecting" | "submitting" | "done";

interface DetectionResult {
  is_pothole: boolean;
  confidence: number;
  severity: "none" | "minor" | "moderate" | "severe";
  description: string;
}

interface SubmissionResult {
  complaint_id: string;
  message: string;
}

function ReportPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("idle");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [user, loading, navigate]);

  // Auto-fetch location on mount
  useEffect(() => {
    void detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function detectLocation() {
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      setCoords({ lat: pos.latitude, lng: pos.longitude });
      const addr = await reverseGeocode(pos.latitude, pos.longitude);
      setAddress(addr);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not access your location");
    } finally {
      setLocating(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/jpg"].includes(f.type)) {
      toast.error("Only JPG and PNG are accepted");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10 MB");
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setDetection(null);
    setSubmission(null);
    setUploadedImageUrl(null);
  }

  async function handleAnalyze() {
    if (!file || !user) {
      toast.error("Pick an image first");
      return;
    }
    if (!coords) {
      toast.error("Location is required. Please allow location access.");
      return;
    }

    try {
      // 1. Upload image to storage
      setStep("uploading");
      const ext = file.name.split(".").pop() || "jpg";
      const filename = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("pothole-images")
        .upload(filename, file, { contentType: file.type });
      if (upErr) throw new Error(upErr.message);

      const { data: pub } = supabase.storage
        .from("pothole-images")
        .getPublicUrl(filename);
      const imageUrl = pub.publicUrl;
      setUploadedImageUrl(imageUrl);

      // 2. Detect via edge function
      setStep("detecting");
      const { data: detData, error: detErr } = await supabase.functions.invoke(
        "detect-pothole",
        { body: { imageUrl } },
      );
      if (detErr) {
        // Try to surface specific status messages
        const msg = (detData as { error?: string })?.error || detErr.message;
        if (msg.toLowerCase().includes("rate limit")) {
          toast.error("Too many requests. Please wait a moment.");
        } else if (msg.toLowerCase().includes("credits")) {
          toast.error("AI credits exhausted. Add funds in workspace settings.");
        } else {
          toast.error(msg);
        }
        setStep("idle");
        return;
      }
      const result = detData as DetectionResult;
      setDetection(result);

      // 3. Save complaint record (always, regardless of detection)
      const baseInsert = {
        user_id: user.id,
        image_path: filename,
        image_url: imageUrl,
        latitude: coords.lat,
        longitude: coords.lng,
        address,
        detection_result: result.is_pothole ? "pothole" : "no_pothole",
        detection_confidence: result.confidence,
        detection_description: result.description,
      };

      if (!result.is_pothole) {
        await supabase.from("complaints").insert({ ...baseInsert, status: "pending" });
        setStep("done");
        toast.info("No pothole detected — no complaint filed.");
        return;
      }

      // 4. Submit complaint (AUTOMATION)
      setStep("submitting");

      console.log("🚀 Sending data:", {
        name: user?.email,
        location: address,
        image: imageUrl,
      });

      console.log("📤 Sending image:", imageUrl);

      try {
        // 🔥 use imageUrl directly
        const res = await fetch("http://localhost:5000/submit-complaint", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: user?.email || "Harish",
            location: address || "Chennai",
            image: imageUrl,   // ✅ FIXED HERE
            description: result.description  
          }),
        });

        const data = await res.json();

        console.log("🔥 Backend response:", data);

        if (!res.ok || data.status !== "success") {
          await supabase.from("complaints").insert({
            ...baseInsert,
            status: "failed",
          });

          toast.error(data.error || "Automation failed");
          setStep("done");
          return;
        }

        // ✅ SUCCESS
        setSubmission({
          complaint_id: data.complaint_id,
          message: "Submitted via automation",
        });

        await supabase.from("complaints").insert({
          ...baseInsert,
          status: "submitted",
          complaint_id: data.complaint_id,
        });

        setStep("done");
        toast.success(`Complaint filed: ${data.complaint_id}`);

      } catch (err) {
        console.error("❌ Frontend error:", err);

        await supabase.from("complaints").insert({
          ...baseInsert,
          status: "failed",
        });

        toast.error("Automation failed");
        setStep("done");
      }

    } catch (error) {
      console.error("Error in handleAnalyze:", error);
      toast.error(error instanceof Error ? error.message : "An unexpected error occurred");
      setStep("idle");
    }
  }

  const isWorking = step === "uploading" || step === "detecting" || step === "submitting";

  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold tracking-tight">Report a pothole</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a photo. We'll verify it, geo-tag it, and file the complaint for you.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: Upload */}
          <div className="rounded-2xl border border-border gradient-card p-6 shadow-elegant">
            <h2 className="font-display text-lg font-semibold">1. Image</h2>
            <p className="text-sm text-muted-foreground">JPG or PNG, max 10 MB.</p>

            <div className="mt-4">
              {previewUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-border">
                  <img src={previewUrl} alt="Preview" className="h-64 w-full object-cover" />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isWorking}
                    className="absolute bottom-3 right-3 rounded-md bg-background/80 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:bg-background"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-64 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-background/40 transition-colors hover:border-warning/50 hover:bg-warning/5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning/10 text-warning">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium">Click to upload</p>
                    <p className="text-xs text-muted-foreground">JPG or PNG</p>
                  </div>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                hidden
                onChange={handleFileChange}
              />
            </div>
          </div>

          {/* Right: Location */}
          <div className="rounded-2xl border border-border gradient-card p-6 shadow-elegant">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">2. Location</h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={detectLocation}
                disabled={locating || isWorking}
                className="gap-2"
              >
                {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                Re-detect
              </Button>
            </div>

            {locating && !coords ? (
              <div className="mt-4 flex h-64 items-center justify-center rounded-xl border border-dashed border-border bg-background/40 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Detecting your location…
              </div>
            ) : coords ? (
              <div className="mt-4 space-y-3">
                <LocationMap
                  latitude={coords.lat}
                  longitude={coords.lng}
                  address={address}
                  height="220px"
                />
                <div className="flex items-start gap-2 rounded-lg bg-background/50 p-3 text-sm">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span className="text-foreground/90">
                    {address ?? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-background/40 text-center text-sm text-muted-foreground">
                <MapPin className="h-6 w-6" />
                Allow location access to continue.
              </div>
            )}
          </div>
        </div>

        {/* Action */}
        <div className="mt-6 flex justify-end">
          <Button
            size="lg"
            onClick={handleAnalyze}
            disabled={!file || !coords || isWorking || step === "done"}
            className="gradient-amber text-primary-foreground border-0 hover:opacity-90 shadow-glow gap-2 h-12 px-8"
          >
            {isWorking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {step === "uploading" && "Uploading…"}
                {step === "detecting" && "Analyzing image…"}
                {step === "submitting" && "Filing complaint…"}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Analyze & file complaint
              </>
            )}
          </Button>
        </div>

        {/* Result */}
        {detection && (
          <div className="mt-8">
            <ResultPanel
              detection={detection}
              submission={submission}
              imageUrl={uploadedImageUrl}
              address={address}
            />
            <div className="mt-6 flex justify-center">
              <Button variant="ghost" onClick={() => navigate({ to: "/dashboard" })}>
                View all reports →
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultPanel({
  detection,
  submission,
  imageUrl,
  address,
}: {
  detection: DetectionResult;
  submission: SubmissionResult | null;
  imageUrl: string | null;
  address: string | null;
}) {
  const detected = detection.is_pothole;
  const accentBorder = detected ? "border-warning/40" : "border-border";
  const headerBg = detected ? "bg-warning/10" : "bg-muted";
  const headerColor = detected ? "text-warning" : "text-muted-foreground";

  return (
    <div className={`overflow-hidden rounded-2xl border ${accentBorder} gradient-card shadow-elegant`}>
      <div className={`flex items-center gap-3 border-b border-border ${headerBg} px-6 py-4`}>
        {detected ? (
          <AlertTriangle className={`h-5 w-5 ${headerColor}`} />
        ) : (
          <XCircle className={`h-5 w-5 ${headerColor}`} />
        )}
        <h2 className={`font-display text-lg font-semibold ${headerColor}`}>
          {detected ? "Pothole detected" : "No pothole detected"}
        </h2>
        <span className="ml-auto rounded-full bg-background/60 px-2.5 py-0.5 font-mono text-xs">
          {Math.round(detection.confidence * 100)}% confidence
        </span>
      </div>

      <div className="grid gap-6 p-6 md:grid-cols-[200px_1fr]">
        {imageUrl && (
          <img
            src={imageUrl}
            alt="Analyzed"
            className="h-40 w-full rounded-lg border border-border object-cover md:h-full"
          />
        )}
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              AI analysis
            </h3>
            <p className="mt-1 text-sm">{detection.description}</p>
            {detected && (
              <p className="mt-1 text-xs text-muted-foreground">
                Severity: <span className="font-medium text-foreground">{detection.severity}</span>
              </p>
            )}
          </div>

          {address && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Location
              </h3>
              <p className="mt-1 text-sm">{address}</p>
            </div>
          )}

          {submission && (
            <div className="rounded-xl border border-success/30 bg-success/10 p-4">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-display font-semibold">Complaint filed</span>
              </div>
              <p className="mt-2 text-sm text-foreground/90">{submission.message}</p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-background/60 px-3 py-1.5 font-mono text-sm">
                <span className="text-muted-foreground">ID:</span>
                <span className="font-semibold text-success">{submission.complaint_id}</span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Note: this demo simulates submission to a municipal portal.
              </p>
            </div>
          )}

          {!detected && (
            <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              No complaint was filed. If you believe this is a real pothole, try a clearer photo with the damage centered.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}