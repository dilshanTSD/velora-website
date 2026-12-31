"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  review: {
    id: string;
    customer_name: string;
    rating: number;
    review_text: string;
    status: "published" | "unpublished";
    submitted_at: string;
    photoUrl: string | null;
    photoAlt: string | null;
  };
};

type ApiResponse = {
  error?: string;
  message?: string;
  success?: boolean;
  photoCleanupSuccessful?: boolean;
};

const MAX_INPUT_SIZE = 15 * 1024 * 1024;
const MAX_OUTPUT_SIZE = 5 * 1024 * 1024;
const MAX_DIMENSION = 1600;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function isHeicFile(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    extension === "heic" ||
    extension === "heif"
  );
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to read selected image."));
    };

    image.src = url;
  });
}

function canvasToWebP(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to convert image to WebP."));
          return;
        }

        resolve(blob);
      },
      "image/webp",
      quality,
    );
  });
}

async function convertToWebP(file: File): Promise<File> {
  const image = await loadImage(file);

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
  );

  const width = Math.max(1, Math.round(image.naturalWidth * scale));

  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image processing is not supported by this browser.");
  }

  context.drawImage(image, 0, 0, width, height);

  let blob: Blob | null = null;

  for (const quality of [0.85, 0.75, 0.65, 0.55, 0.4]) {
    blob = await canvasToWebP(canvas, quality);

    if (blob.size <= MAX_OUTPUT_SIZE) {
      break;
    }
  }

  if (!blob || blob.size > MAX_OUTPUT_SIZE) {
    throw new Error(
      "Unable to optimize this image below 5 MB. Please select another photo.",
    );
  }

  const originalName = file.name.replace(/\.[^/.]+$/, "") || "review-photo";

  return new File([blob], `${originalName}.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

async function processSelectedPhoto(file: File): Promise<File> {
  const isHEIC = isHeicFile(file);

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!isHEIC && !allowedTypes.includes(file.type)) {
    throw new Error(
      "Unsupported image format. Select JPEG, PNG, WebP, HEIC or HEIF.",
    );
  }

  if (file.size > MAX_INPUT_SIZE) {
    throw new Error("Original photo size cannot exceed 15 MB.");
  }

  let imageFile = file;

  // Dynamically load heic2any only in the browser when needed.
  // This prevents the Next.js SSR window is not defined error.
  if (isHEIC) {
    const { default: heic2any } = await import("heic2any");

    const converted = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.9,
    });

    const jpegBlob = Array.isArray(converted) ? converted[0] : converted;

    if (!jpegBlob) {
      throw new Error("Unable to convert HEIC / HEIF photo.");
    }

    const originalName =
      file.name.replace(/\.(heic|heif)$/i, "") || "review-photo";

    imageFile = new File([jpegBlob], `${originalName}.jpg`, {
      type: "image/jpeg",
    });
  }

  return convertToWebP(imageFile);
}

export default function ReviewDetailsModal({ review }: Props) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState(review.customer_name);
  const [rating, setRating] = useState(review.rating);
  const [reviewText, setReviewText] = useState(review.review_text);

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (open) {
      setCustomerName(review.customer_name);
      setRating(review.rating);
      setReviewText(review.review_text);
      setSelectedPhoto(null);
      setRemovePhoto(false);
      setError("");
      setSuccess("");
    }
  }, [open, review]);

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedPhoto);

    setPhotoPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedPhoto]);

  function closeModal() {
    if (loading || processingPhoto) return;

    setOpen(false);
    setSelectedPhoto(null);
    setRemovePhoto(false);
    setError("");
    setSuccess("");
  }

  async function handlePhotoSelection(file: File | null) {
    setError("");
    setSuccess("");

    if (!file || loading || processingPhoto) return;

    setProcessingPhoto(true);

    try {
      const webpFile = await processSelectedPhoto(file);

      setSelectedPhoto(webpFile);
      setRemovePhoto(false);

      const originalMB = (file.size / 1024 / 1024).toFixed(2);
      const convertedMB = (webpFile.size / 1024 / 1024).toFixed(2);

      setSuccess(
        `Photo optimized successfully: ${originalMB} MB → ${convertedMB} MB (WebP).`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process selected photo.",
      );
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function saveChanges() {
    if (loading || processingPhoto) return;

    if (!customerName.trim()) {
      setError("Customer name is required.");
      return;
    }

    if (!reviewText.trim()) {
      setError("Review text is required.");
      return;
    }

    if (customerName.trim().length > 150) {
      setError("Customer name cannot exceed 150 characters.");
      return;
    }

    if (reviewText.trim().length > 5000) {
      setError("Review cannot exceed 5000 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("customer_name", customerName.trim());
      formData.append("rating", String(rating));
      formData.append("review_text", reviewText.trim());

      if (selectedPhoto) {
        formData.append("photoAction", "replace");
        formData.append("photo", selectedPhoto);
      } else if (removePhoto) {
        formData.append("photoAction", "remove");
      } else {
        formData.append("photoAction", "keep");
      }

      const response = await fetch(`/api/reviews/${review.id}`, {
        method: "PATCH",
        body: formData,
      });

      const result: ApiResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save review.");
      }

      setSuccess(
        result.photoCleanupSuccessful === false
          ? "Review saved. Old photo cleanup needs attention."
          : "Review updated successfully.",
      );

      router.refresh();

      window.setTimeout(() => {
        setOpen(false);
        setSelectedPhoto(null);
        setRemovePhoto(false);
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const hasVisiblePhoto =
    Boolean(selectedPhoto) || (!removePhoto && Boolean(review.photoUrl));

  const fileAccept =
    "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-9 rounded-lg border border-[#eadfd9] bg-white px-3 text-xs font-semibold text-[#896b57] transition hover:bg-[#faf4ef]"
      >
        View / Edit
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30221f]/50 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !loading &&
              !processingPhoto
            ) {
              closeModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#eadfd9] bg-[#fffdfb] shadow-2xl"
          >
            {/* HEADER */}
            <header className="flex items-center justify-between border-b border-[#f0e7e2] px-5 py-4 sm:px-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
                  Customer Experience
                </p>

                <h2
                  id="review-modal-title"
                  className="mt-1 font-serif text-xl text-[#59433f]"
                >
                  Review Details
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={loading || processingPhoto}
                aria-label="Close review details"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#eadfd9] text-xl text-[#896b57] transition hover:bg-[#faf1f3] disabled:opacity-50"
              >
                ×
              </button>
            </header>

            {/* CONTENT */}
            <div className="overflow-y-auto p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#a28d83]">Submitted on</p>

                  <p className="mt-1 text-sm font-medium text-[#806f68]">
                    {formatDate(review.submitted_at)}
                  </p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    review.status === "published"
                      ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                      : "border-orange-100 bg-orange-50 text-orange-700"
                  }`}
                >
                  {review.status === "published" ? "Published" : "Unpublished"}
                </span>
              </div>

              {/* CUSTOMER NAME */}
              <div>
                <label
                  htmlFor="review-customer-name"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#947d72]"
                >
                  Customer Name
                </label>

                <input
                  id="review-customer-name"
                  type="text"
                  maxLength={150}
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  disabled={loading}
                  className="min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 text-sm text-[#59433f] outline-none transition focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed] disabled:opacity-60"
                />
              </div>

              {/* RATING */}
              <div className="mt-6">
                <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-[#947d72]">
                  Customer Rating
                </label>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      disabled={loading}
                      onClick={() => setRating(star)}
                      aria-label={`Set rating to ${star} stars`}
                      aria-pressed={rating === star}
                      className="rounded-lg p-1 text-3xl transition hover:scale-110 disabled:opacity-60"
                    >
                      <span
                        className={
                          star <= rating ? "text-[#c69b45]" : "text-[#e9ded4]"
                        }
                      >
                        ★
                      </span>
                    </button>
                  ))}

                  <span className="ml-2 text-sm font-semibold text-[#806f68]">
                    {rating}/5
                  </span>
                </div>
              </div>

              {/* REVIEW TEXT */}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="review-text"
                    className="text-xs font-semibold uppercase tracking-wider text-[#947d72]"
                  >
                    Customer Review
                  </label>

                  <span className="text-[11px] text-[#a28d83]">
                    {reviewText.length}/5000
                  </span>
                </div>

                <textarea
                  id="review-text"
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  maxLength={5000}
                  rows={6}
                  disabled={loading}
                  className="w-full resize-y rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-sm leading-7 text-[#59433f] outline-none transition focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed] disabled:opacity-60"
                />
              </div>

              {/* PHOTO MANAGEMENT */}
              <div className="mt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#947d72]">
                  Customer Photo
                </p>

                {hasVisiblePhoto ? (
                  <div className="overflow-hidden rounded-2xl border border-[#eadfd9] bg-white p-3">
                    <div className="flex flex-wrap items-start gap-4">
                      <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#faf7f4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoPreview || review.photoUrl || ""}
                          alt={review.photoAlt || "Customer review photo"}
                          className="h-full w-full object-contain"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#59433f]">
                          {selectedPhoto
                            ? "Optimized WebP photo ready"
                            : "Current photo"}
                        </p>

                        {selectedPhoto && (
                          <p className="mt-1 break-all text-xs text-[#a28d83]">
                            {selectedPhoto.name}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-2">
                          <label className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[#eadfd9] bg-[#faf7f4] px-3 text-xs font-semibold text-[#896b57] transition hover:bg-[#f4ece5]">
                            Replace Photo
                            <input
                              type="file"
                              accept={fileAccept}
                              className="hidden"
                              disabled={loading || processingPhoto}
                              onChange={(event) => {
                                void handlePhotoSelection(
                                  event.target.files?.[0] ?? null,
                                );

                                event.target.value = "";
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            disabled={loading || processingPhoto}
                            onClick={() => {
                              setSelectedPhoto(null);
                              setRemovePhoto(true);
                              setError("");
                              setSuccess("");
                            }}
                            className="min-h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            Remove Photo
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#eadfd9] bg-[#faf7f4] p-5 text-center">
                    <p className="text-sm text-[#a28d83]">
                      {removePhoto
                        ? "Photo will be removed when you save changes."
                        : "No photo attached to this review."}
                    </p>

                    <label className="mt-4 inline-flex min-h-10 cursor-pointer items-center rounded-xl bg-[#8e7067] px-5 text-xs font-semibold text-white transition hover:bg-[#765950]">
                      Add Photo
                      <input
                        type="file"
                        accept={fileAccept}
                        className="hidden"
                        disabled={loading || processingPhoto}
                        onChange={(event) => {
                          void handlePhotoSelection(
                            event.target.files?.[0] ?? null,
                          );

                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}

                {processingPhoto && (
                  <p className="mt-3 text-xs font-medium text-[#98735e]">
                    Optimizing photo and converting to WebP...
                  </p>
                )}

                <p className="mt-2 text-[11px] leading-5 text-[#a28d83]">
                  JPEG / PNG / WebP / HEIC / HEIF · Automatically converted to
                  WebP · Maximum 1600px · Maximum 5 MB.
                </p>
              </div>

              {/* ERROR */}
              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              {/* SUCCESS */}
              {success && (
                <p
                  role="status"
                  className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700"
                >
                  {success}
                </p>
              )}
            </div>

            {/* FOOTER */}
            <footer className="flex flex-col-reverse gap-3 border-t border-[#f0e7e2] bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading || processingPhoto}
                className="min-h-11 rounded-xl border border-[#eadfd9] px-5 text-sm font-semibold text-[#896b57] transition hover:bg-[#faf4ef] disabled:opacity-50"
              >
                Close
              </button>

              <button
                type="button"
                onClick={saveChanges}
                disabled={loading || processingPhoto}
                className="min-h-11 rounded-xl bg-[#8e7067] px-6 text-sm font-semibold text-white transition hover:bg-[#765950] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processingPhoto
                  ? "Optimizing Photo..."
                  : loading
                    ? "Saving Changes..."
                    : "Save Changes"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
