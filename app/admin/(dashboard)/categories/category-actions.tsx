"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  categoryId: string;
  categoryName: string;
};

const BUCKET = "product-images";

function getStoragePath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;

  try {
    const url = new URL(imageUrl);
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    return decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

export default function CategoryActions({ categoryId, categoryName }: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function handleDelete() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // Get the category image before deleting the database record.
      const { data: category, error: fetchError } = await supabase
        .from("categories")
        .select("image_url")
        .eq("id", categoryId)
        .single();

      if (fetchError) throw fetchError;

      // Check whether products are assigned to this category.
      const { count, error: checkError } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("category_id", categoryId);

      if (checkError) throw checkError;

      if (count && count > 0) {
        setError(
          `This category has ${count} assigned product(s). Please reassign them before deleting this category.`,
        );
        setLoading(false);
        return;
      }

      // Delete category from database first.
      const { error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryId);

      if (deleteError) throw deleteError;

      // Database deletion succeeded. Clean up its Storage image.
      const imagePath = getStoragePath(category.image_url);

      if (imagePath) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove([imagePath]);

        if (storageError) {
          console.warn("Category image cleanup failed:", storageError);
        }
      }

      setConfirmOpen(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this category.",
      );
      setLoading(false);
    }
  }

  function closeModal() {
    if (loading) return;
    setConfirmOpen(false);
    setError("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50"
      >
        Delete
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30221e]/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[#eee0d8] bg-[#fffdfb] shadow-2xl"
          >
            <div className="relative flex flex-col items-center px-6 pb-5 pt-8 text-center sm:px-8">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f9e9e8] text-3xl text-[#b96f6f]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-8 w-8"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"
                  />
                </svg>
              </div>

              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
                Category Management
              </p>

              <h2
                id="delete-category-title"
                className="mt-2 text-xl font-semibold text-[#49372f] sm:text-2xl"
              >
                Delete Category?
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#947d72]">
                Are you sure you want to delete this category?
              </p>

              <div className="mt-4 w-full rounded-xl border border-[#f0e4dd] bg-[#faf5f2] px-4 py-3">
                <p className="break-words text-sm font-semibold text-[#70594e]">
                  {categoryName}
                </p>
              </div>

              <p className="mt-4 text-xs leading-5 text-[#a18d82]">
                This action cannot be undone. Its stored category image will
                also be removed. Products assigned to this category must be
                reassigned before deletion.
              </p>
            </div>

            {error && (
              <div className="mx-6 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700 sm:mx-8">
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-[#f0e7e1] bg-[#fdf9f7] p-5 sm:flex-row sm:justify-center sm:px-8 sm:py-6">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="min-h-12 flex-1 rounded-xl border border-[#e8d9d0] bg-white px-5 py-3 text-sm font-semibold text-[#80685c] transition hover:bg-[#faf1ed] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="min-h-12 flex-1 rounded-xl bg-[#b96f6f] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a65c5c] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
