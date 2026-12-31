"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReviewPhotoUpload from "./review-photo-upload";

type ReviewItem = {
  product_name_snapshot: string;
  product_variant: string | null;
};

type InvitationData = {
  customer_name: string;
  items: ReviewItem[];
};

type ValidateResponse = {
  valid: true;
  invitation: {
    customer_name: string;
    products: {
      name: string;
      variant: string | null;
    }[];
  };
};

function isValidateResponse(value: unknown): value is ValidateResponse {
  if (!value || typeof value !== "object") return false;

  const data = value as Record<string, unknown>;

  if (
    data.valid !== true ||
    !data.invitation ||
    typeof data.invitation !== "object"
  ) {
    return false;
  }

  const invitation = data.invitation as Record<string, unknown>;

  return (
    typeof invitation.customer_name === "string" &&
    Array.isArray(invitation.products) &&
    invitation.products.every((item: unknown) => {
      if (!item || typeof item !== "object") return false;

      const product = item as Record<string, unknown>;

      return (
        typeof product.name === "string" &&
        (product.variant === null || typeof product.variant === "string")
      );
    })
  );
}

function getApiError(value: unknown, fallback: string): string {
  if (
    value &&
    typeof value === "object" &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }

  return fallback;
}

function getRatingLabel(rating: number): string {
  const labels: Record<number, string> = {
    1: "Poor",
    2: "Fair",
    3: "Good",
    4: "Very Good",
    5: "Excellent!",
  };

  return labels[rating] ?? "Select your star rating";
}

export default function CustomerReviewPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [invitation, setInvitation] = useState<InvitationData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function validateInvitation() {
      try {
        const response = await fetch("/api/reviews/validate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
          cache: "no-store",
        });

        const result: unknown = await response.json();

        if (!response.ok) {
          throw new Error(getApiError(result, "Invalid invitation."));
        }

        if (!isValidateResponse(result)) {
          throw new Error("Invalid invitation response.");
        }

        const normalizedInvitation: InvitationData = {
          customer_name: result.invitation.customer_name,
          items: result.invitation.products.map((product) => ({
            product_name_snapshot: product.name,
            product_variant: product.variant,
          })),
        };

        if (active) {
          setInvitation(normalizedInvitation);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to verify your invitation.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (token) {
      validateInvitation();
    } else {
      setError("Invalid invitation link.");
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit() {
    if (
      !orderConfirmed ||
      rating < 1 ||
      reviewText.trim().length < 1 ||
      submitting
    ) {
      return;
    }

    if (photo && photo.size > 5 * 1024 * 1024) {
      setError("Your optimized photo must be 5 MB or smaller.");
      return;
    }

    if (photo && photo.type !== "image/webp") {
      setError("Please select a valid optimized WebP photo.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("token", token);
      formData.append("order_confirmed", "true");
      formData.append("rating", String(rating));
      formData.append("review_text", reviewText.trim());

      if (photo) {
        formData.append("photo", photo, photo.name);
      }

      const response = await fetch("/api/reviews/submit", {
        method: "POST",
        body: formData,
      });

      const result: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getApiError(result, "Unable to submit your review."));
      }

      setSuccess(true);
      setPhoto(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#faf7f3] px-4 py-10 text-[#51443f] sm:py-16">
      <div className="mx-auto flex min-h-[75vh] w-full max-w-xl items-center justify-center">
        <section className="w-full rounded-3xl border border-[#eadfd5] bg-white px-6 py-10 shadow-[0_15px_60px_rgba(90,65,50,0.07)] sm:px-10">
          {/* BRAND HEADER */}
          <header className="mb-9 text-center">
            <p className="text-xs font-medium tracking-[0.35em] text-[#b18b66]">
              BAKERY & PATISSERIE
            </p>

            <h1 className="mt-3 font-serif text-4xl tracking-wide text-[#8d6656]">
              Ve’ Lora
            </h1>

            <div className="mx-auto mt-4 h-px w-16 bg-[#d6b58e]" />

            <p className="mt-4 text-sm tracking-wide text-[#99877c]">
              A World of Taste & Delight.
            </p>
          </header>

          {/* LOADING */}
          {loading && (
            <div className="py-12 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#e8d9ca] border-t-[#aa8065]" />

              <p className="mt-4 text-sm text-[#99877c]">
                Verifying your invitation...
              </p>
            </div>
          )}

          {/* INVITATION ERROR */}
          {!loading && error && !invitation && !success && (
            <div className="rounded-2xl bg-[#fff5f2] p-6 text-center">
              <p className="font-medium text-[#a65d50]">
                Invitation unavailable
              </p>

              <p className="mt-2 text-sm text-[#8e7770]">{error}</p>
            </div>
          )}

          {/* INVITATION CONTENT */}
          {!loading && invitation && !success && (
            <>
              {/* CUSTOMER GREETING */}
              <div className="text-center">
                <h2 className="font-serif text-2xl text-[#76594c]">
                  {showReviewForm
                    ? "Share Your Experience"
                    : "A Little Thank You"}
                </h2>

                <p className="mt-4 text-sm text-[#99877c]">
                  {showReviewForm
                    ? "We would love to hear from you,"
                    : "A warm welcome to"}
                </p>

                <div className="mt-2 inline-flex max-w-full items-center justify-center rounded-full border border-[#ead9c8] bg-[#fbf5ef] px-6 py-3 shadow-sm">
                  <span className="break-words font-serif text-xl font-semibold tracking-wide text-[#98735e] sm:text-2xl">
                    {invitation.customer_name}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-7 text-[#88776e]">
                  {showReviewForm
                    ? "Thank you for choosing Ve’ Lora. Your feedback means a lot to us."
                    : "Thank you for choosing Ve’ Lora. We hope you enjoyed your order!"}
                </p>
              </div>

              {/* ORDER CONFIRMATION */}
              {!showReviewForm && (
                <div className="mt-8">
                  <h3 className="mb-4 text-center text-sm font-semibold tracking-wide text-[#8d6b5b]">
                    YOUR ORDER
                  </h3>

                  <div className="space-y-3 rounded-2xl border border-[#eee4dc] bg-[#fdfbf9] p-5">
                    {invitation.items.length > 0 ? (
                      invitation.items.map((item, index) => (
                        <div
                          key={`${item.product_name_snapshot}-${index}`}
                          className="flex items-start gap-3 text-sm"
                        >
                          <span className="mt-0.5 text-[#b18b66]">✦</span>

                          <div>
                            <p className="font-medium text-[#6e574b]">
                              {item.product_name_snapshot}
                            </p>

                            {item.product_variant && (
                              <p className="mt-1 text-xs text-[#a18d80]">
                                {item.product_variant}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-sm text-[#99877c]">
                        No order items were provided.
                      </p>
                    )}
                  </div>

                  <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl bg-[#faf7f3] p-4 text-sm leading-6">
                    <input
                      type="checkbox"
                      checked={orderConfirmed}
                      onChange={(event) =>
                        setOrderConfirmed(event.target.checked)
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-[#a77d61]"
                    />

                    <span>
                      I confirm that the order details shown above are correct.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!orderConfirmed}
                    onClick={() => {
                      setError("");
                      setShowReviewForm(true);
                    }}
                    className="mt-5 w-full rounded-full bg-[#98735e] px-6 py-4 text-sm font-medium tracking-wide text-white transition hover:bg-[#795a49] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Continue to Review
                  </button>
                </div>
              )}

              {/* REVIEW FORM */}
              {showReviewForm && (
                <div className="mt-8">
                  {/* STAR RATING */}
                  <div className="rounded-2xl border border-[#eee4dc] bg-[#fdfbf9] p-5 text-center sm:p-6">
                    <h3 className="font-serif text-xl text-[#76594c]">
                      Rate Your Experience
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-[#99877c]">
                      Tap a star below to rate your experience with Ve’ Lora.
                    </p>

                    <div
                      className="mt-5 flex justify-center gap-2 sm:gap-3"
                      role="group"
                      aria-label="Choose your rating from 1 to 5 stars"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`${star} out of 5 stars`}
                          aria-pressed={rating === star}
                          className={`flex h-12 w-12 items-center justify-center rounded-xl text-3xl transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#c49a59] sm:h-14 sm:w-14 sm:text-4xl ${
                            rating >= star
                              ? "bg-[#f8eddc] text-[#c49a59]"
                              : "bg-white text-[#d8cec5] hover:bg-[#f8eddc] hover:text-[#c49a59]"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 min-h-7" aria-live="polite">
                      {rating === 0 ? (
                        <p className="text-xs font-medium text-[#a18d80]">
                          Select your star rating
                        </p>
                      ) : (
                        <p className="font-semibold tracking-wide text-[#98735e]">
                          {getRatingLabel(rating)}
                        </p>
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-[#b1a196]">
                      1 Star – Poor · 5 Stars – Excellent
                    </p>
                  </div>

                  {/* REVIEW TEXT */}
                  <label
                    htmlFor="reviewText"
                    className="mt-8 block text-sm font-medium text-[#76594c]"
                  >
                    Your Review
                  </label>

                  <p className="mt-2 text-xs leading-6 text-[#99877c]">
                    Tell us what you loved about your experience with Ve’ Lora.
                  </p>

                  <textarea
                    id="reviewText"
                    value={reviewText}
                    onChange={(event) => setReviewText(event.target.value)}
                    maxLength={5000}
                    rows={5}
                    disabled={submitting}
                    placeholder="Share your thoughts with us..."
                    className="mt-3 w-full resize-y rounded-2xl border border-[#e8ded5] bg-[#fdfbf9] p-4 text-sm outline-none transition placeholder:text-[#b7aaa0] focus:border-[#b18b66] focus:ring-2 focus:ring-[#f8eddc] disabled:opacity-60"
                  />

                  <p className="mt-2 text-right text-xs text-[#a18d80]">
                    {reviewText.length}/5000
                  </p>

                  {/* PHOTO UPLOAD */}
                  <ReviewPhotoUpload
                    onPhotoChange={setPhoto}
                    disabled={submitting}
                  />

                  {/* SUBMISSION ERROR */}
                  {error && (
                    <p
                      role="alert"
                      className="mt-4 rounded-xl bg-[#fff5f2] p-3 text-sm text-[#a65d50]"
                    >
                      {error}
                    </p>
                  )}

                  {/* SUBMIT */}
                  <button
                    type="button"
                    disabled={
                      submitting ||
                      rating === 0 ||
                      reviewText.trim().length === 0
                    }
                    onClick={handleSubmit}
                    className="mt-5 w-full rounded-full bg-[#98735e] px-6 py-4 text-sm font-medium tracking-wide text-white transition hover:bg-[#795a49] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {submitting
                      ? "Submitting Your Review..."
                      : "Submit My Review"}
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setShowReviewForm(false);
                      setError("");
                    }}
                    className="mt-4 w-full py-2 text-sm text-[#98735e] transition hover:text-[#795a49] disabled:opacity-50"
                  >
                    ← Back to Order Details
                  </button>

                  <p className="mt-5 text-center text-xs leading-6 text-[#aa998e]">
                    Thank you for taking a moment to share your experience with
                    us.
                  </p>
                </div>
              )}
            </>
          )}

          {/* SUCCESS */}
          {success && (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f4eee7] text-3xl text-[#a77d61]">
                ✓
              </div>

              <h2 className="mt-6 font-serif text-2xl text-[#76594c]">
                Thank You!
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#88776e]">
                Your review means so much to us. Thank you for being a part of
                the Ve’ Lora experience.
              </p>

              <p className="mt-6 font-serif text-lg italic text-[#a77d61]">
                With love, Ve’ Lora ♡
              </p>
            </div>
          )}

          {/* FOOTER */}
          <footer className="mt-10 border-t border-[#eee5de] pt-6 text-center">
            <p className="text-[10px] tracking-[0.2em] text-[#b1a196]">
              MADE WITH LOVE BY VE’ LORA
            </p>
          </footer>
        </section>
      </div>
    </main>
  );
}
