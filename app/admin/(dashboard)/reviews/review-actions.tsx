"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  reviewId: string;
  status: "published" | "unpublished";
};

type ApiResponse = {
  success?: boolean;
  error?: string;
  message?: string;
  photoCleanupSuccessful?: boolean;
};

async function readApiResponse(response: Response): Promise<ApiResponse> {
  try {
    const result: unknown = await response.json();

    if (
      typeof result === "object" &&
      result !== null &&
      !Array.isArray(result)
    ) {
      return result as ApiResponse;
    }
  } catch {
    // Invalid JSON response.
  }

  return {};
}

export default function ReviewActions({ reviewId, status }: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  async function updateStatus() {
    if (loading) return;

    const nextStatus = status === "published" ? "unpublished" : "published";

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = await readApiResponse(response);

      if (!response.ok) {
        throw new Error(result.error || "Unable to update review.");
      }

      setMessage(
        nextStatus === "published"
          ? "Review published successfully."
          : "Review unpublished successfully.",
      );
      setMessageType("success");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  async function deleteReview() {
    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      const result = await readApiResponse(response);

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete review.");
      }

      setConfirmDelete(false);

      setMessage(
        result.photoCleanupSuccessful === false
          ? "Review deleted, but photo cleanup needs attention."
          : "Review deleted successfully.",
      );
      setMessageType(
        result.photoCleanupSuccessful === false ? "error" : "success",
      );

      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex min-w-36 flex-col items-start gap-2">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={updateStatus}
            disabled={loading}
            className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition disabled:opacity-50 ${
              status === "published"
                ? "border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {loading
              ? "Please wait..."
              : status === "published"
                ? "Unpublish"
                : "Publish"}
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={loading}
            className="min-h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            Delete
          </button>
        </div>

        {message && (
          <p
            role="status"
            className={`max-w-52 text-right text-[11px] leading-5 ${
              messageType === "success" ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {message}
          </p>
        )}
      </div>

      {confirmDelete && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#30221f]/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) {
              setConfirmDelete(false);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-review-title"
            aria-describedby="delete-review-description"
            className="w-full max-w-md rounded-3xl border border-[#eadfd9] bg-[#fffdfb] p-6 shadow-2xl sm:p-7"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-600">
              !
            </div>

            <h2
              id="delete-review-title"
              className="mt-5 text-center font-serif text-xl text-[#59433f]"
            >
              Delete this review?
            </h2>

            <p
              id="delete-review-description"
              className="mt-3 text-center text-sm leading-6 text-[#947d72]"
            >
              This review and its associated customer photo will be permanently
              deleted. This action cannot be undone.
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmDelete(false)}
                className="min-h-11 flex-1 rounded-xl border border-[#eadfd9] px-4 text-sm font-semibold text-[#896b57] transition hover:bg-[#faf4ef] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={deleteReview}
                className="min-h-11 flex-1 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
