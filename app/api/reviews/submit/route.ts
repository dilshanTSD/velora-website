import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { getDb } from "@/lib/prisma";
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

    const now = new Date();

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const invitation = await prisma.review_invitations.findUnique({
      where: {
        token_hash: tokenHash,
      },
      select: {
        id: true,
        status: true,
        expires_at: true,
      },
    });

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

    if (invitation.expires_at <= now) {
      return NextResponse.json(
        { error: "This invitation has expired." },
        { status: 410 },
      );
    }

    // Upload the optional photo before the database transaction.
    // If the transaction fails, the uploaded object is removed below.
    if (photo) {
      const bytes = await photo.arrayBuffer();
      const storagePath = `${invitation.id}/${randomUUID()}.webp`;

      const supabaseAdmin = createAdminClient();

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

    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.review_invitations.updateMany({
        where: {
          id: invitation.id,
          status: "pending",
          expires_at: {
            gt: now,
          },
        },
        data: {
          status: "completed",
          completed_at: now,
        },
      });

      if (claimed.count !== 1) {
        throw new Error("INVITATION_ALREADY_USED");
      }

      const review = await tx.customer_reviews.create({
        data: {
          invitation_id: invitation.id,
          customer_name: (
            await tx.review_invitations.findUniqueOrThrow({
              where: { id: invitation.id },
              select: { customer_name: true },
            })
          ).customer_name,
          rating,
          review_text: reviewText,
          status: "published",
          submitted_at: now,
          updated_at: now,
          published_at: now,
        },
        select: {
          id: true,
          rating: true,
          submitted_at: true,
        },
      });

      if (uploadedPath) {
        await tx.customer_review_photos.create({
          data: {
            review_id: review.id,
            storage_path: uploadedPath,
            sort_order: 0,
          },
        });
      }

      return review;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Thank you for sharing your experience!",
        review: result,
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

    if (error instanceof Error) {
      if (error.message === "INVITATION_ALREADY_USED") {
        return NextResponse.json(
          { error: "This invitation has already been used." },
          { status: 409 },
        );
      }
    }

    console.error("Review submission error:", error);

    return NextResponse.json(
      { error: "Unable to submit your review. Please try again." },
      { status: 500 },
    );
  }
}
