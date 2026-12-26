"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
};

type Props = {
  category: Category;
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

export default function EditCategoryForm({ category }: Props) {
  const router = useRouter();

  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [description, setDescription] = useState(category.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(category.sort_order));
  const [isActive, setIsActive] = useState(category.is_active);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState(category.image_url ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!image) {
      setPreview(category.image_url ?? "");
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image, category.image_url]);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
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
    let newImagePath: string | null = null;

    try {
      let imageUrl = category.image_url;

      // Upload replacement image first.
      if (image) {
        const extension = image.name.split(".").pop()?.toLowerCase();

        if (!extension) {
          throw new Error("Invalid image file.");
        }

        newImagePath = `categories/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(newImagePath, image, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) {
          newImagePath = null;
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage
          .from(BUCKET)
          .getPublicUrl(newImagePath);

        imageUrl = publicUrlData.publicUrl;
      }

      // Update category record.
      const { error: updateError } = await supabase
        .from("categories")
        .update({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          image_url: imageUrl,
          sort_order: order,
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", category.id);

      if (updateError) {
        throw updateError;
      }

      // Database update succeeded. Now remove the old image.
      if (newImagePath && category.image_url) {
        const oldImagePath = getStoragePath(category.image_url);

        if (oldImagePath && oldImagePath !== newImagePath) {
          const { error: cleanupError } = await supabase.storage
            .from(BUCKET)
            .remove([oldImagePath]);

          if (cleanupError) {
            console.warn("Old category image cleanup failed:", cleanupError);
          }
        }
      }

      router.push("/admin/categories");
      router.refresh();
    } catch (err) {
      // If the database update failed, clean up the newly uploaded image.
      if (newImagePath) {
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove([newImagePath]);

        if (cleanupError) {
          console.warn("New category image cleanup failed:", cleanupError);
        }
      }

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the category.",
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
          Update the details of this category.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[#70594e]">
          Category Name *
        </label>
        <input
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(generateSlug(e.target.value));
          }}
          className="min-h-12 w-full rounded-xl border border-[#eadbd3] px-4 text-sm text-[#49372f] outline-none focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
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
          placeholder="Write a short description..."
          className="w-full rounded-xl border border-[#eadbd3] p-4 text-sm text-[#49372f] outline-none focus:border-[#b58b78] focus:ring-2 focus:ring-[#b58b78]/15"
        />
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium text-[#70594e]">
          Category Image
        </label>

        {preview && (
          <div className="rounded-xl border border-[#eee2dc] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Category preview"
              className="h-48 w-full rounded-lg object-cover sm:w-64"
            />
            <p className="mt-2 text-xs text-[#a08b80]">
              {image ? "New image selected" : "Current category image"}
            </p>
          </div>
        )}

        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e8d6cc] bg-[#fdfaf8] p-5 text-center hover:bg-[#faf1ed]">
          <span className="text-2xl text-[#b58b78]">＋</span>
          <span className="mt-2 text-sm font-medium text-[#70594e]">
            Choose a replacement image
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

        {image && (
          <button
            type="button"
            onClick={() => setImage(null)}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            Remove selected replacement
          </button>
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
          {loading ? "Saving Changes..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
