import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/prisma";
import { requireAdmin, AdminAuthError } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

type ReviewUpdateData = {
  customer_name?: string;
  review_text?: string;
  rating?: number;
  status?: "published" | "unpublished";
  published_at?: Date | null;
};

const PHOTO_BUCKET = "review-photos";
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

function errorResponse(error: unknown) {
  if (error instanceof AdminAuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error("Review API error:", error);

  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 },
  );
}

async function getReviewId(context: Context) {
  const { id } = await context.params;

  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return null;
  }

  return id;
}

function validateReviewFields(payload: Record<string, unknown>) {
  const data: ReviewUpdateData = {};

  if (payload.customer_name !== undefined) {
    if (
      typeof payload.customer_name !== "string" ||
      !payload.customer_name.trim() ||
      payload.customer_name.trim().length > 150
    ) {
      throw new Error("Invalid customer name.");
    }

    data.customer_name = payload.customer_name.trim();
  }

  if (payload.review_text !== undefined) {
    if (
      typeof payload.review_text !== "string" ||
      !payload.review_text.trim() ||
      payload.review_text.trim().length > 5000
    ) {
      throw new Error("Review must contain between 1 and 5000 characters.");
    }

    data.review_text = payload.review_text.trim();
  }

  if (payload.rating !== undefined) {
    if (
      typeof payload.rating !== "number" ||
      !Number.isInteger(payload.rating) ||
      payload.rating < 1 ||
      payload.rating > 5
    ) {
      throw new Error("Rating must be between 1 and 5.");
    }

    data.rating = payload.rating;
  }

  if (payload.status !== undefined) {
    if (payload.status !== "published" && payload.status !== "unpublished") {
      throw new Error("Invalid review status.");
    }

    data.status = payload.status;
  }

  return data;
}

async function validatePhoto(file: File) {
  if (!file.size || file.size > MAX_PHOTO_SIZE) {
    throw new Error("Photo must be between 1 byte and 5 MB.");
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPEG, PNG and WebP photos are supported.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const isWebp =
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    throw new Error("The selected file is not a valid supported image.");
  }

  if (
    (file.type === "image/jpeg" && !isJpeg) ||
    (file.type === "image/png" && !isPng) ||
    (file.type === "image/webp" && !isWebp)
  ) {
    throw new Error("Photo file type does not match its image content.");
  }

  const extension =
    file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : "webp";

  return { bytes, extension };
}

async function removeStorageFiles(paths: string[]) {
  const validPaths = [...new Set(paths)].filter(
    (path) => typeof path === "string" && path.length > 0,
  );

  if (!validPaths.length) return true;

  try {
    const supabase = createAdminClient();

    const { error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .remove(validPaths);

    if (error) {
      console.error("Review photo cleanup failed:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Review photo cleanup error:", error);
    return false;
  }
}

/**
 * UPDATE REVIEW
 * Supports JSON updates and multipart photo add / replace / remove.
 */
export async function PATCH(request: NextRequest, context: Context) {
  let newlyUploadedPath: string | null = null;

  try {
    await requireAdmin();

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const id = await getReviewId(context);

    if (!id) {
      return NextResponse.json(
        { error: "Invalid review ID." },
        { status: 400 },
      );
    }

    const existingReview = await prisma.customer_reviews.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        published_at: true,
        customer_review_photos: {
          select: { storage_path: true },
        },
      },
    });

    if (!existingReview) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    let payload: Record<string, unknown>;
    let photoAction: "keep" | "remove" | "replace" = "keep";
    let photoFile: File | null = null;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      payload = {
        customer_name: formData.get("customer_name"),
        review_text: formData.get("review_text"),
        rating: Number(formData.get("rating")),
      };

      photoAction =
        formData.get("photoAction") === "remove"
          ? "remove"
          : formData.get("photoAction") === "replace"
            ? "replace"
            : "keep";

      const uploadedFile = formData.get("photo");

      if (uploadedFile instanceof File && uploadedFile.size > 0) {
        photoFile = uploadedFile;
      }

      if (photoAction === "replace" && !photoFile) {
        return NextResponse.json(
          { error: "Please select a replacement photo." },
          { status: 400 },
        );
      }
    } else {
      let body: unknown;

      try {
        body = await request.json();
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON request body." },
          { status: 400 },
        );
      }

      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return NextResponse.json(
          { error: "Invalid request body." },
          { status: 400 },
        );
      }

      payload = body as Record<string, unknown>;
    }

    let data: ReviewUpdateData;

    try {
      data = validateReviewFields(payload);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error ? error.message : "Invalid review details.",
        },
        { status: 400 },
      );
    }

    if (data.status === "published") {
      data.published_at =
        existingReview.status === "published"
          ? (existingReview.published_at ?? new Date())
          : new Date();
    } else if (data.status === "unpublished") {
      data.published_at = null;
    }

    const oldPaths = existingReview.customer_review_photos.map(
      (photo) => photo.storage_path,
    );

    // Upload replacement first. Never delete the old photo before upload succeeds.
    if (photoAction === "replace" && photoFile) {
      const { bytes, extension } = await validatePhoto(photoFile);
      const storagePath = `${id}/${randomUUID()}.${extension}`;

      const supabase = createAdminClient();

      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(storagePath, bytes, {
          contentType: photoFile.type,
          upsert: false,
          cacheControl: "3600",
        });

      if (uploadError) {
        console.error("Review photo upload failed:", uploadError);

        return NextResponse.json(
          { error: "Unable to upload the replacement photo." },
          { status: 500 },
        );
      }

      newlyUploadedPath = storagePath;
    }

    const shouldChangePhoto =
      photoAction === "remove" || photoAction === "replace";

    try {
      await prisma.$transaction(async (tx) => {
        if (Object.keys(data).length > 0) {
          await tx.customer_reviews.update({
            where: { id },
            data,
          });
        }

        if (shouldChangePhoto) {
          await tx.customer_review_photos.deleteMany({
            where: { review_id: id },
          });

          if (photoAction === "replace" && newlyUploadedPath) {
            await tx.customer_review_photos.create({
              data: {
                review_id: id,
                storage_path: newlyUploadedPath,
                alt_text: null,
                sort_order: 0,
              },
            });
          }
        }
      });
    } catch (databaseError) {
      // Keep the old photo and clean up only the newly uploaded file.
      if (newlyUploadedPath) {
        await removeStorageFiles([newlyUploadedPath]);
      }

      throw databaseError;
    }

    let photoCleanupSuccessful = true;

    if (shouldChangePhoto && oldPaths.length > 0) {
      photoCleanupSuccessful = await removeStorageFiles(oldPaths);
    }

    return NextResponse.json({
      success: true,
      message: "Review updated successfully.",
      photoCleanupSuccessful,
    });
  } catch (error) {
    if (newlyUploadedPath) {
      // Best-effort cleanup if an error happened after upload.
      await removeStorageFiles([newlyUploadedPath]);
    }

    if (error instanceof Error && error.message.startsWith("Photo")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (
      error instanceof Error &&
      (error.message.includes("supported") ||
        error.message.includes("selected file"))
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return errorResponse(error);
  }
}

/**
 * DELETE REVIEW AND ASSOCIATED PHOTOS
 */
export async function DELETE(_request: NextRequest, context: Context) {
  try {
    await requireAdmin();

    // Initialize Prisma using Cloudflare Hyperdrive.
    const prisma = getDb();

    const id = await getReviewId(context);

    if (!id) {
      return NextResponse.json(
        { error: "Invalid review ID." },
        { status: 400 },
      );
    }

    const existingReview = await prisma.customer_reviews.findUnique({
      where: { id },
      select: {
        id: true,
        customer_review_photos: {
          select: { storage_path: true },
        },
      },
    });

    if (!existingReview) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    const storagePaths = existingReview.customer_review_photos.map(
      (photo) => photo.storage_path,
    );

    await prisma.customer_reviews.delete({
      where: { id },
    });

    const photoCleanupSuccessful = await removeStorageFiles(storagePaths);

    return NextResponse.json({
      success: true,
      message: "Review deleted successfully.",
      photoCleanupSuccessful,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
