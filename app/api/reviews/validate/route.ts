import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { valid: false, error: "Invalid request." },
        { status: 400 },
      );
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json(
        { valid: false, error: "Invalid request." },
        { status: 400 },
      );
    }

    const payload = body as Record<string, unknown>;
    const token = payload.token;

    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { valid: false, error: "Invalid invitation link." },
        { status: 400 },
      );
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");

    const supabaseAdmin = createAdminClient();

    // Find invitation using the hashed token only.
    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from("review_invitations")
      .select("id, customer_name, status, expires_at, completed_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (invitationError) {
      throw invitationError;
    }

    if (!invitation) {
      return NextResponse.json(
        { valid: false, error: "Invitation not found." },
        { status: 404 },
      );
    }

    if (invitation.status !== "pending") {
      return NextResponse.json(
        {
          valid: false,
          error:
            invitation.status === "completed"
              ? "This review has already been submitted."
              : "This invitation has expired or is no longer available.",
        },
        { status: 410 },
      );
    }

    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        {
          valid: false,
          error: "This invitation has expired or is no longer available.",
        },
        { status: 410 },
      );
    }

    // Fetch only the product information needed by the review page.
    const { data: items, error: itemsError } = await supabaseAdmin
      .from("review_invitation_items")
      .select("product_name_snapshot, product_variant")
      .eq("invitation_id", invitation.id)
      .order("created_at", { ascending: true });

    if (itemsError) {
      throw itemsError;
    }

    return NextResponse.json({
      valid: true,
      invitation: {
        customer_name: invitation.customer_name,
        products: (items ?? []).map((item) => ({
          name: item.product_name_snapshot,
          variant: item.product_variant,
        })),
      },
    });
  } catch (error) {
    console.error("Invitation validation error:", error);

    return NextResponse.json(
      {
        valid: false,
        error: "Unable to validate invitation.",
      },
      { status: 500 },
    );
  }
}
