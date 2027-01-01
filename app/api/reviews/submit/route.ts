import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const PHOTO_BUCKET = "review-photos";

function isWebP(bytes: Uint8Array) {
  return (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}

function rpcErrorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("INVITATION_NOT_FOUND")) {
    return NextResponse.json(
      { error: "Invitation not found." },
      { status: 404 },
    );
  }

  if (message.includes("INVITATION_ALREADY_USED")) {
    return NextResponse.json(
      { error: "This invitation has already been used." },
      { status: 409 },
    );
  }

  if (message.includes("INVITATION_EXPIRED")) {
    return NextResponse.json(
      { error: "This invitation has expired." },
      { status: 410 },
    );
  }

  if (
    message.includes("INVALID_INVITATION") ||
    message.includes("INVALID_RATING") ||
    message.includes("INVALID_REVIEW_TEXT") ||
    message.includes("INVALID_PHOTO_PATH")
  ) {
    return NextResponse.json(
      { error: "Invalid review submission." },
      { status: 400 },
    );
  }

  console.error("Review submission RPC error:", error);

  return NextResponse.json(
    { error: "Unable to submit your review. Please try again." },
    { status: 500 },
  );
}

export async function POST(request: NextRequest) {
  let uploadedPath: string | null = null;

  try {
    const formData = await request.formData();

    const tokenValue = formData.get("token");
    const ratingValue = formData.get("rating");
    const reviewTextValue = formData.get("review_text");
    const orderConfirmedValue = formData.get("order_confirmed");
    const photoValue = formData.get("photo");

    const token = typeof tokenValue === "string" ? tokenValue.trim() : "";

    const rating = typeof ratingValue === "string" ? Number(ratingValue) : NaN;

    const reviewText =
      typeof reviewTextValue === "string" ? reviewTextValue.trim() : "";

    const orderConfirmed = orderConfirmedValue === "true";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: "Invalid invitation link." },
        { status: 400 },
      );
    }

    if (!orderConfirmed) {
      return NextResponse.json(
        { error: "Please confirm your order before submitting." },
        { status: 400 },
      );
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please select a rating between 1 and 5." },
        { status: 400 },
      );
    }

    if (reviewText.length < 1 || reviewText.length > 5000) {
      return NextResponse.json(
        {
          error: "Review must contain between 1 and 5000 characters.",
        },
        { status: 400 },
      );
    }

    let photo: File | null = null;

    if (photoValue !== null) {
      if (typeof photoValue === "string" || !(photoValue instanceof File)) {
        return NextResponse.json(
          { error: "Invalid photo upload." },
          { status: 400 },
        );
      }

      if (photoValue.size < 1 || photoValue.size > MAX_PHOTO_SIZE) {
        return NextResponse.json(
          { error: "Photo must be between 1 byte and 5 MB." },
          { status: 400 },
        );
      }

      if (photoValue.type !== "image/webp") {
        return NextResponse.json(
          { error: "Only optimized WebP photos are accepted." },
          { status: 400 },
        );
      }

      const photoBytes = new Uint8Array(await photoValue.arrayBuffer());

      if (!isWebP(photoBytes)) {
        return NextResponse.json(
          { error: "The uploaded photo is not a valid WebP image." },
          { status: 400 },
        );
      }

      photo = photoValue;
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");

    const supabaseAdmin = createAdminClient();

    // Find the invitation using only the hashed token.
    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from("review_invitations")
      .select("id, status, expires_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (invitationError) {
      throw invitationError;
    }

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 },
      );
    }

    if (invitation.status !== "pending") {
      return NextResponse.json(
        { error: "This invitation has already been used." },
        { status: 409 },
      );
    }

    if (new Date(invitation.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "This invitation has expired." },
        { status: 410 },
      );
    }

    // Upload optional photo before the database transaction.
    // If the RPC fails, cleanup removes this uploaded object.
    if (photo) {
      const storagePath = `${invitation.id}/${randomUUID()}.webp`;

      const bytes = await photo.arrayBuffer();

      const { error: uploadError } = await supabaseAdmin.storage
        .from(PHOTO_BUCKET)
        .upload(storagePath, bytes, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) {
        console.error("Review photo upload error:", uploadError);

        return NextResponse.json(
          { error: "Unable to upload your photo. Please try again." },
          { status: 500 },
        );
      }

      uploadedPath = storagePath;
    }

    // The RPC locks and validates the invitation and performs
    // all database writes in one transaction.
    const { data: review, error: submissionError } = await supabaseAdmin.rpc(
      "submit_customer_review",
      {
        p_token_hash: tokenHash,
        p_rating: rating,
        p_review_text: reviewText,
        p_photo_path: uploadedPath,
      },
    );

    if (submissionError) {
      throw submissionError;
    }

    if (!review || typeof review !== "object") {
      throw new Error("Invalid review submission response.");
    }

    // Database transaction succeeded. Do not remove the photo.
    uploadedPath = null;

    return NextResponse.json(
      {
        success: true,
        message: "Thank you for sharing your experience!",
        review,
      },
      { status: 201 },
    );
  } catch (error) {
    // Remove uploaded photo if the database operation failed.
    if (uploadedPath) {
      try {
        const supabaseAdmin = createAdminClient();

        const { error: cleanupError } = await supabaseAdmin.storage
          .from(PHOTO_BUCKET)
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Review photo cleanup error:", cleanupError);
        }
      } catch (cleanupError) {
        console.error("Review photo cleanup failed:", cleanupError);
      }
    }

    return rpcErrorResponse(error);
  }
}
