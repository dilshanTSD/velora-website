"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ProductPricingEditor, {
  type ProductPricingMode,
  type ProductPricingTier,
} from "../product-pricing-editor";

type Category = {
  id: string;
  name: string;
};

type Props = {
  categories: Category[];
};

export default function AddProductForm({ categories }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [pricingMode, setPricingMode] = useState<ProductPricingMode>("fixed");

  const [basePrice, setBasePrice] = useState("");
  const [pricingTiers, setPricingTiers] = useState<ProductPricingTier[]>([]);

  const [image, setImage] = useState<File | null>(null);
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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

  function handleImageChange(file: File | null) {
    setErrorMessage("");

    if (!file) {
      setImage(null);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setImage(null);
      setErrorMessage("Please select a JPG, PNG, WEBP or AVIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImage(null);
      setErrorMessage("Image size must be under 5 MB.");
      return;
    }

    setImage(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!name.trim() || !slug.trim() || !categoryId) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    let numericPrice = 0;

    if (pricingMode === "fixed") {
      numericPrice = Number(basePrice);

      if (
        !basePrice.trim() ||
        !Number.isFinite(numericPrice) ||
        numericPrice <= 0
      ) {
        setErrorMessage("Please enter a valid product price.");
        return;
      }
    }

    const formattedTiers: {
      label: string;
      weight_grams: number | null;
      price: number;
      sort_order: number;
    }[] = [];

    if (pricingMode === "tiers") {
      if (pricingTiers.length === 0) {
        setErrorMessage("Please add at least one pricing tier.");
        return;
      }

      for (const [index, tier] of pricingTiers.entries()) {
        const tierPrice = Number(tier.price);
        const weight = tier.weight_grams.trim()
          ? Number(tier.weight_grams)
          : null;

        if (!tier.label.trim()) {
          setErrorMessage(
            `Please enter a label for pricing tier ${index + 1}.`,
          );
          return;
        }

        if (
          !tier.price.trim() ||
          !Number.isFinite(tierPrice) ||
          tierPrice <= 0
        ) {
          setErrorMessage(`Please enter a valid price for tier ${index + 1}.`);
          return;
        }

        if (weight !== null && (!Number.isInteger(weight) || weight <= 0)) {
          setErrorMessage(
            `Please enter a valid weight in grams for tier ${index + 1}.`,
          );
          return;
        }

        formattedTiers.push({
          label: tier.label.trim(),
          weight_grams: weight,
          price: tierPrice,
          sort_order: index,
        });
      }

      numericPrice = Math.min(...formattedTiers.map((tier) => tier.price));
    }

    // Custom pricing uses zero as the database placeholder.
    // Public product UI must display "Price on Request", not Rs. 0.
    if (pricingMode === "custom") {
      numericPrice = 0;
    }

    setLoading(true);

    let uploadedImagePath: string | null = null;
    let createdProductId: string | null = null;

    try {
      let imageUrl: string | null = null;

      // Upload product image
      if (image) {
        const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";

        uploadedImagePath = `products/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(uploadedImagePath, image, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const { data: publicUrlData } = supabase.storage
          .from("product-images")
          .getPublicUrl(uploadedImagePath);

        imageUrl = publicUrlData.publicUrl;
      }

      // Create product
      const { data: product, error: insertError } = await supabase
        .from("products")
        .insert({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          category_id: categoryId,
          price: numericPrice,
          pricing_mode: pricingMode,
          image_url: imageUrl,
          is_available: available,
          is_featured: featured,
          is_active: active,
        })
        .select("id")
        .single();

      if (insertError) {
        throw new Error(insertError.message);
      }

      if (!product) {
        throw new Error("Unable to create the product.");
      }

      createdProductId = product.id;

      // Save pricing tiers
      if (pricingMode === "tiers") {
        const { error: tierError } = await supabase
          .from("product_price_tiers")
          .insert(
            formattedTiers.map((tier) => ({
              product_id: product.id,
              label: tier.label,
              weight_grams: tier.weight_grams,
              price: tier.price,
              sort_order: tier.sort_order,
            })),
          );

        if (tierError) {
          throw new Error(tierError.message);
        }
      }

      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      // Remove partially created product if saving failed
      if (createdProductId) {
        await supabase.from("products").delete().eq("id", createdProductId);
      }

      // Remove uploaded image if saving failed
      if (uploadedImagePath) {
        await supabase.storage
          .from("product-images")
          .remove([uploadedImagePath]);
      }

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the product.",
      );

      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none transition placeholder:text-[#c1aea5] focus:border-[#a68b68] focus:ring-2 focus:ring-[#a68b68]/10 sm:text-sm";

  const sectionClass =
    "rounded-2xl border border-[#eadfd9] bg-white p-4 sm:rounded-3xl sm:p-6 lg:p-8";

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5 sm:space-y-7">
      {/* Product Information */}
      <section className={sectionClass}>
        <div>
          <h2 className="font-serif text-xl text-[#59433f] sm:text-2xl">
            Product Information
          </h2>

          <p className="mt-1 text-xs leading-5 text-[#a28d83] sm:text-sm">
            Basic details about your bakery product.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-7 sm:grid-cols-2 sm:gap-6">
          <div className="sm:col-span-2">
            <label
              htmlFor="product-name"
              className="text-sm font-medium text-[#705951]"
            >
              Product Name *
            </label>

            <input
              id="product-name"
              className={inputClass}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Chocolate Fudge Cake"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="product-slug"
              className="text-sm font-medium text-[#705951]"
            >
              Product Slug *
            </label>

            <input
              id="product-slug"
              className={inputClass}
              value={slug}
              onChange={(e) => setSlug(generateSlug(e.target.value))}
              placeholder="chocolate-fudge-cake"
              required
            />

            <p className="mt-2 text-xs leading-5 text-[#ad9990]">
              Automatically generated from the product name. You can edit it.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="product-description"
              className="text-sm font-medium text-[#705951]"
            >
              Description
            </label>

            <textarea
              id="product-description"
              className={`${inputClass} min-h-28 resize-y`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your delicious creation..."
              rows={4}
            />
          </div>

          <div>
            <label
              htmlFor="product-category"
              className="text-sm font-medium text-[#705951]"
            >
              Category *
            </label>

            <select
              id="product-category"
              className={inputClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Select a category</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Product Pricing */}
      <section className={sectionClass}>
        <div>
          <h2 className="font-serif text-xl text-[#59433f] sm:text-2xl">
            Product Pricing
          </h2>

          <p className="mt-1 text-xs leading-5 text-[#a28d83] sm:text-sm">
            Choose how customers will be charged for this product.
          </p>
        </div>

        <div className="mt-6">
          <ProductPricingEditor
            pricingMode={pricingMode}
            basePrice={basePrice}
            tiers={pricingTiers}
            onPricingModeChange={setPricingMode}
            onBasePriceChange={setBasePrice}
            onTiersChange={setPricingTiers}
          />
        </div>
      </section>

      {/* Product Photograph */}
      <section className={sectionClass}>
        <h2 className="font-serif text-xl text-[#59433f] sm:text-2xl">
          Product Photograph
        </h2>

        <p className="mt-1 text-xs leading-5 text-[#a28d83] sm:text-sm">
          Upload a high-quality product image. JPG, PNG, WEBP or AVIF. Maximum 5
          MB.
        </p>

        <div className="mt-5 rounded-2xl border-2 border-dashed border-[#eadfd9] bg-[#fdfaf8] p-4 sm:mt-6 sm:p-6">
          <label
            htmlFor="product-image"
            className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl text-center transition hover:bg-[#faf1f3]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5e5e9] text-2xl text-[#a45f78]">
              ↑
            </span>

            <span className="mt-3 text-sm font-semibold text-[#705951]">
              Choose Product Image
            </span>

            <span className="mt-1 text-xs text-[#a28d83]">
              Tap here to browse images
            </span>

            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => handleImageChange(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {image && (
            <div className="mt-4 flex min-w-0 items-center gap-3 rounded-xl border border-[#eadfd9] bg-white p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f5e5e9] text-lg text-[#a45f78]">
                ✓
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#705951]">
                  {image.name}
                </p>

                <p className="mt-1 text-xs text-[#a28d83]">
                  {(image.size / (1024 * 1024)).toFixed(2)} MB · Selected
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setImage(null);

                  const fileInput = document.getElementById(
                    "product-image",
                  ) as HTMLInputElement | null;

                  if (fileInput) fileInput.value = "";
                }}
                className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-[#a45f78] hover:bg-[#faf1f3]"
              >
                Remove
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Product Settings */}
      <section className={sectionClass}>
        <h2 className="font-serif text-xl text-[#59433f] sm:text-2xl">
          Product Settings
        </h2>

        <p className="mt-1 text-xs text-[#a28d83] sm:text-sm">
          Control how this product appears in your catalogue.
        </p>

        <div className="mt-5 divide-y divide-[#f0e7e2] sm:mt-6">
          <label className="flex min-h-20 cursor-pointer items-center justify-between gap-4 py-4">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#705951]">
                Available for Purchase
              </span>

              <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
                Customers can order this product.
              </span>
            </span>

            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-[#a45f78]"
            />
          </label>

          <label className="flex min-h-20 cursor-pointer items-center justify-between gap-4 py-4">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#705951]">
                Featured Product
              </span>

              <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
                Highlight this product on your website.
              </span>
            </span>

            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-[#a45f78]"
            />
          </label>

          <label className="flex min-h-20 cursor-pointer items-center justify-between gap-4 py-4">
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#705951]">
                Active Product
              </span>

              <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
                Make this product visible in the active catalogue.
              </span>
            </span>

            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-[#a45f78]"
            />
          </label>
        </div>
      </section>

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Form Actions */}
      <div className="flex flex-col-reverse gap-3 pb-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          disabled={loading}
          className="min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-6 py-3 text-sm font-semibold text-[#80675d] transition hover:bg-[#fcf8f6] disabled:opacity-50 sm:w-auto"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading || categories.length === 0}
          className="min-h-12 w-full rounded-xl bg-[#8e7067] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#765950] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {loading ? "Saving Product..." : "Save Product"}
        </button>
      </div>

      {categories.length === 0 && (
        <p className="text-center text-xs text-red-600 sm:text-right">
          No active categories available. Please create a category first.
        </p>
      )}
    </form>
  );
}
