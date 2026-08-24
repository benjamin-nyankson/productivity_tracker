import { NextResponse, type NextRequest } from "next/server";
import {
  isRecentDelivery,
  parsePushPayload,
  storePushCommits,
  verifyWebhookSignature,
} from "@/services/github/github-webhook.service";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  // Never process unverified webhook requests.
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  if (!isRecentDelivery(request.headers.get("x-github-delivery"))) {
    return NextResponse.json({ ok: true, skipped: "stale_delivery" });
  }

  const eventType = request.headers.get("x-github-event");

  if (eventType !== "push") {
    return NextResponse.json({ ok: true, ignored: eventType ?? "unknown" });
  }

  try {
    const payload = parsePushPayload(rawBody);
    const storedCount = await storePushCommits(payload);

    return NextResponse.json({ ok: true, storedCommits: storedCount });
  } catch (error) {
    console.error("Webhook processing failed", error);
    // Return 200 to prevent endless redelivery loops for malformed payloads;
    // GitHub will retry genuine transient failures via normal delivery policy.
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
