"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AddCategoryForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function handleNameChange(value: string) {
    setName(value);
    setSlug(generateSlug(value));
  }

  function handleImageChange(file: File | undefined) {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, WEBP or AVIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter a category name.");
      return;
    }

    if (!slug.trim()) {
      setError("Please enter a valid category slug.");
      return;
    }

    const order = Number(sortOrder);

    if (!Number.isInteger(order) || order < 0) {
      setError("Sort order must be a non-negative whole number.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    let imageUrl: string | null = null;

    try {
      if (image) {
        const extension = image.name.split(".").pop()?.toLowerCase();

        if (!extension) {
          throw new Error("Invalid image file.");
        }

        const filePath = `categories/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, image, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);

        imageUrl = publicUrlData.publicUrl;
      }

      const { error: insertError } = await supabase.from("categories").insert({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
        image_url: imageUrl,
        sort_order: order,
        is_active: isActive,
      });

      if (insertError) throw insertError;

      router.push("/admin/categories");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the category.",
      );
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-[#eee2dc] bg-white p-5 shadow-sm sm:p-8"
    >
      <div>
        <h2 className="text-lg font-semibold text-[#49372f]">
          Category Information
        </h2>
        <p className="mt-1 text-sm text-[#a08b80]">
          Enter the basic details of your new category.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[#70594e]">
          Category Name *
        </label>
        <input
          required
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          placeholder="e.g. Celebration Cakes"
          className="min-h-12 w-full rounded-xl border border-[#eadbd3] px-4 text-sm text-[#49372f] outline-none transition focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[#70594e]">
          Category Slug *
        </label>
        <input
          required
          value={slug}
          onChange={(e) => setSlug(generateSlug(e.target.value))}
          placeholder="celebration-cakes"
          className="min-h-12 w-full rounded-xl border border-[#eadbd3] px-4 text-sm text-[#49372f] outline-none focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
        />
        <p className="text-xs text-[#a08b80]">
          Used to identify the category in your website URL.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[#70594e]">
          Description
        </label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Write a short description about this category..."
          className="w-full rounded-xl border border-[#eadbd3] p-4 text-sm text-[#49372f] outline-none focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
        />
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium text-[#70594e]">
          Category Image
        </label>

        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e8d6cc] bg-[#fdfaf8] p-5 text-center transition hover:bg-[#faf1ed]">
          <span className="text-3xl text-[#b58b78]">＋</span>
          <span className="mt-2 text-sm font-medium text-[#70594e]">
            Choose an image
          </span>
          <span className="mt-1 text-xs text-[#a08b80]">
            JPG, PNG, WEBP or AVIF · Maximum 5 MB
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(e) => handleImageChange(e.target.files?.[0])}
          />
        </label>

        {preview && (
          <div className="flex items-center gap-4 rounded-xl border border-[#eee2dc] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Category preview"
              className="h-20 w-20 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#49372f]">
                {image?.name}
              </p>
              <p className="mt-1 text-xs text-[#a08b80]">
                {image ? `${(image.size / 1024 / 1024).toFixed(2)} MB` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setImage(null);
                setPreview("");
              }}
              className="rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[#70594e]">Sort Order</label>
        <input
          type="number"
          min="0"
          step="1"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="min-h-12 w-full rounded-xl border border-[#eadbd3] px-4 text-sm text-[#49372f] outline-none focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
        />
        <p className="text-xs text-[#a08b80]">Smaller numbers appear first.</p>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#fdf8f5] p-4">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-5 w-5 accent-[#a77b68]"
        />
        <span>
          <span className="block text-sm font-medium text-[#49372f]">
            Active Category
          </span>
          <span className="mt-1 block text-xs text-[#a08b80]">
            Active categories can be displayed on the website.
          </span>
        </span>
      </label>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-[#f1e8e3] pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.push("/admin/categories")}
          disabled={loading}
          className="min-h-12 rounded-xl border border-[#eadbd3] px-6 py-3 text-sm font-medium text-[#8f6655] hover:bg-[#faf1ed] disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-xl bg-[#a77b68] px-7 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#8f6655] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating Category..." : "Create Category"}
        </button>
      </div>
    </form>
  );
}
