"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ProductPricingEditor, {
  type ProductPricingMode,
  type ProductPricingTier,
} from "../../product-pricing-editor";

type Category = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  price: number;
  pricing_mode: ProductPricingMode;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  is_active: boolean;
};

type ExistingTier = {
  id: string;
  label: string;
  weight_grams: number | null;
  price: number;
  sort_order: number;
};

type Props = {
  product: Product;
  categories: Category[];
  pricingTiers: ExistingTier[];
};

export default function EditProductForm({
  product,
  categories,
  pricingTiers: initialTiers,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState(product.name);
  const [slug, setSlug] = useState(product.slug);
  const [description, setDescription] = useState(product.description ?? "");
  const [categoryId, setCategoryId] = useState(product.category_id ?? "");

  const [pricingMode, setPricingMode] = useState<ProductPricingMode>(
    product.pricing_mode ?? "fixed",
  );

  const [basePrice, setBasePrice] = useState(
    product.pricing_mode === "fixed" ? String(product.price) : "",
  );

  const [pricingTiers, setPricingTiers] = useState<ProductPricingTier[]>(
    initialTiers.map((tier) => ({
      label: tier.label,
      weight_grams: tier.weight_grams === null ? "" : String(tier.weight_grams),
      price: String(tier.price),
    })),
  );

  const [image, setImage] = useState<File | null>(null);
  const [available, setAvailable] = useState(product.is_available);
  const [featured, setFeatured] = useState(product.is_featured);
  const [active, setActive] = useState(product.is_active);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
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
    setSuccessMessage("");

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

    if (
      image &&
      (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
        image.type,
      ) ||
        image.size > 5 * 1024 * 1024)
    ) {
      setErrorMessage(
        "Please select a JPG, PNG, WEBP or AVIF image under 5 MB.",
      );
      return;
    }

    setLoading(true);

    let uploadedImagePath: string | null = null;

    try {
      let imageUrl = product.image_url;

      // Upload replacement image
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

      // Update product information and pricing mode
      const { error: updateError } = await supabase
        .from("products")
        .update({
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
        .eq("id", product.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      // Remove previous pricing tiers
      const { error: deleteTiersError } = await supabase
        .from("product_price_tiers")
        .delete()
        .eq("product_id", product.id);

      if (deleteTiersError) {
        throw new Error(deleteTiersError.message);
      }

      // Save new pricing tiers
      if (pricingMode === "tiers") {
        const { error: insertTiersError } = await supabase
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

        if (insertTiersError) {
          throw new Error(insertTiersError.message);
        }
      }

      setSuccessMessage("Product updated successfully!");

      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      if (uploadedImagePath) {
        await supabase.storage
          .from("product-images")
          .remove([uploadedImagePath]);
      }

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating the product.",
      );

      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-sm text-[#59433f] outline-none transition focus:border-[#a68b68] focus:ring-2 focus:ring-[#a68b68]/10";

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {/* Product Information */}
      <section className="rounded-3xl border border-[#eadfd9] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-[#59433f]">
          Product Information
        </h2>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-[#705951]">
              Product Name *
            </label>

            <input
              className={inputClass}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(generateSlug(e.target.value));
              }}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-[#705951]">
              Product Slug *
            </label>

            <input
              className={inputClass}
              value={slug}
              onChange={(e) => setSlug(generateSlug(e.target.value))}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-[#705951]">
              Description
            </label>

            <textarea
              className={inputClass}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[#705951]">
              Category *
            </label>

            <select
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
      <section className="rounded-3xl border border-[#eadfd9] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-[#59433f]">Product Pricing</h2>

        <p className="mt-2 text-sm text-[#a28d83]">
          Update your product pricing method and prices.
        </p>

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
      <section className="rounded-3xl border border-[#eadfd9] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-[#59433f]">
          Product Photograph
        </h2>

        {product.image_url && (
          <div className="mt-5">
            <p className="mb-3 text-xs text-[#a28d83]">Current product image</p>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image_url}
              alt={product.name}
              className="h-48 w-48 rounded-2xl border border-[#eadfd9] object-cover"
            />
          </div>
        )}

        <div className="mt-5">
          <label className="text-sm font-medium text-[#705951]">
            Replace Product Image
          </label>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => handleImageChange(e.target.files?.[0] ?? null)}
            className="mt-2 block w-full text-sm text-[#80675d] file:mr-4 file:rounded-xl file:border-0 file:bg-[#f8efed] file:px-5 file:py-3 file:text-sm file:font-semibold file:text-[#80675d]"
          />

          <p className="mt-2 text-xs text-[#ad9990]">
            Leave empty to keep the current image. Maximum 5 MB.
          </p>

          {image && (
            <p className="mt-2 text-xs text-[#8e7067]">
              Selected: {image.name}
            </p>
          )}
        </div>
      </section>

      {/* Product Settings */}
      <section className="rounded-3xl border border-[#eadfd9] bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-[#59433f]">Product Settings</h2>

        <div className="mt-6 space-y-5">
          {[
            {
              label: "Available for Purchase",
              description: "Customers can order this product.",
              value: available,
              setter: setAvailable,
            },
            {
              label: "Featured Product",
              description: "Highlight this product on your website.",
              value: featured,
              setter: setFeatured,
            },
            {
              label: "Active Product",
              description: "Show this product in the active catalogue.",
              value: active,
              setter: setActive,
            },
          ].map((item) => (
            <label
              key={item.label}
              className="flex items-center justify-between gap-4"
            >
              <span>
                <span className="block text-sm font-medium text-[#705951]">
                  {item.label}
                </span>

                <span className="mt-1 block text-xs text-[#a28d83]">
                  {item.description}
                </span>
              </span>

              <input
                type="checkbox"
                checked={item.value}
                onChange={(e) => item.setter(e.target.checked)}
                className="h-5 w-5 accent-[#8e7067]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Messages */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          disabled={loading}
          className="rounded-xl border border-[#eadfd9] bg-white px-6 py-3 text-sm font-semibold text-[#80675d] disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={loading || categories.length === 0}
          className="rounded-xl bg-[#8e7067] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#765950] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Updating Product..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
