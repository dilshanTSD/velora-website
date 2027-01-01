import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getDb } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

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

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const invitation = await prisma.review_invitations.findUnique({
      where: {
        token_hash: tokenHash,
      },
      select: {
        id: true,
        customer_name: true,
        status: true,
        expires_at: true,
        completed_at: true,
        review_invitation_items: {
          select: {
            product_name_snapshot: true,
            product_variant: true,
          },
          orderBy: {
            created_at: "asc",
          },
        },
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { valid: false, error: "Invitation not found." },
        { status: 404 },
      );
    }

    if (
      invitation.status !== "pending" ||
      invitation.expires_at <= new Date()
    ) {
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

    return NextResponse.json({
      valid: true,
      invitation: {
        customer_name: invitation.customer_name,
        products: invitation.review_invitation_items.map((item) => ({
          name: item.product_name_snapshot,
          variant: item.product_variant,
        })),
      },
    });
  } catch (error) {
    console.error("Invitation validation error:", error);

    return NextResponse.json(
      { valid: false, error: "Unable to validate invitation." },
      { status: 500 },
    );
  }
}
