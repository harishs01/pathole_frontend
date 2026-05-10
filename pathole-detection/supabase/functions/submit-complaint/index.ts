// Simulated complaint submission to a municipal portal.
// This is a DEMO endpoint — it generates a realistic-looking complaint ID
// and stores the result. Swap with a real API integration later.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function generateComplaintId(): string {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MC-${ymd}-${rand}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { address, latitude, longitude } = body ?? {};

    if (!address && (latitude == null || longitude == null)) {
      return new Response(
        JSON.stringify({ error: "Location is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Simulate network latency to a portal
    await new Promise((r) => setTimeout(r, 1200));

    const complaintId = generateComplaintId();

    return new Response(
      JSON.stringify({
        success: true,
        complaint_id: complaintId,
        status: "submitted",
        message:
          "Complaint registered with the municipal portal (simulated). You will be notified when a crew is dispatched.",
        portal: "City Roads & Infrastructure Dept.",
        submitted_at: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    console.error("submit-complaint error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
