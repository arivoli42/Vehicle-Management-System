/**
 * Supabase Edge Function: insurance-expiry-alerts
 * Daily job: in-app (SQL) + Email (Resend) + WhatsApp (Twilio)
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
      Deno.env.get("SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: runResult, error: runError } = await supabase.rpc(
      "run_insurance_expiry_alerts",
    );
    if (runError) console.error("SQL run error", runError);

    const today = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const addDays = (n: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + n);
      return iso(d);
    };

    const { data: policies, error: polError } = await supabase
      .from("insurance")
      .select(
        `id, policy_number, insurance_company, expiry_date, status,
         vehicle:vehicle_id ( vehicle_number, vehicle_name )`,
      )
      .in("expiry_date", [addDays(1), addDays(2), addDays(3)]);

    if (polError) throw polError;

    const emailTo = (Deno.env.get("ALERT_EMAIL_TO") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const whatsappTo = Deno.env.get("ALERT_WHATSAPP_TO") || "";
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const emailFrom =
      Deno.env.get("ALERT_EMAIL_FROM") || "onboarding@resend.dev";
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioFrom = Deno.env.get("TWILIO_WHATSAPP_FROM");

    const results: Record<string, unknown>[] = [];
    const todayIso = iso(today);

    for (const p of policies || []) {
      const exp = String(p.expiry_date);
      const daysLeft = Math.round(
        (new Date(exp + "T00:00:00").getTime() -
          new Date(todayIso + "T00:00:00").getTime()) /
          (1000 * 60 * 60 * 24),
      );
      if (![1, 2, 3].includes(daysLeft)) continue;

      const vehicle =
        (p as { vehicle?: { vehicle_number?: string; vehicle_name?: string } })
          .vehicle?.vehicle_number ||
        (p as { vehicle?: { vehicle_name?: string } }).vehicle?.vehicle_name ||
        "Vehicle";

      const subject =
        daysLeft === 1
          ? `Insurance expires tomorrow — ${vehicle}`
          : `Insurance expires in ${daysLeft} days — ${vehicle}`;

      const body = [
        `Vehicle: ${vehicle}`,
        `Policy: ${p.policy_number || "—"}`,
        `Company: ${p.insurance_company || "—"}`,
        `Expiry date: ${exp}`,
        `Days left: ${daysLeft}`,
        "",
        "Please renew this policy to avoid coverage lapse.",
      ].join("\n");

      if (resendKey && emailTo.length) {
        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: emailFrom,
            to: emailTo,
            subject,
            text: body,
          }),
        });
        results.push({
          id: p.id,
          channel: "email",
          status: emailRes.status,
          ok: emailRes.ok,
        });
      }

      if (twilioSid && twilioToken && twilioFrom && whatsappTo) {
        const form = new URLSearchParams();
        form.set("From", twilioFrom);
        form.set("To", whatsappTo);
        form.set("Body", subject + "\n\n" + body);

        const waRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: "Basic " + btoa(`${twilioSid}:${twilioToken}`),
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: form,
          },
        );
        results.push({
          id: p.id,
          channel: "whatsapp",
          status: waRes.status,
          ok: waRes.ok,
        });
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        sql: runResult,
        external: results,
        policies_checked: (policies || []).length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});