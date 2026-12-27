"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/app/components/toast-provider";
import OfferItemsEditor, {
  type OfferCategory,
  type OfferProduct,
  type OfferItemData,
} from "../[id]/edit/offer-items-editor";

type OfferType =
  | "product_price"
  | "percentage_discount"
  | "fixed_discount"
  | "bundle"
  | "weight_based"
  | "free_delivery"
  | "custom";

type UploadedImage = {
  file: File;
  preview: string;
};

type Props = {
  products: OfferProduct[];
  categories: OfferCategory[];
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function validateImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Only JPG, PNG, WEBP and AVIF images are allowed.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "Image size must be 5 MB or less.";
  }

  return "";
}

function getExtension(file: File) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  };

  return extensions[file.type] ?? "jpg";
}

function validateOfferItems(items: OfferItemData[]) {
  for (const item of items) {
    if (!item.product_id) {
      return "Please select a valid product.";
    }

    if (
      item.discount_value !== null &&
      (!Number.isFinite(item.discount_value) || item.discount_value < 0)
    ) {
      return "Discount values must be valid non-negative numbers.";
    }

    for (const tier of item.tiers) {
      if (!tier.label.trim()) {
        return "Please enter a label for every pricing tier.";
      }

      if (!Number.isFinite(tier.offer_price) || tier.offer_price < 0) {
        return "Offer prices must be valid non-negative numbers.";
      }

      if (
        tier.original_price === null ||
        !Number.isFinite(tier.original_price) ||
        tier.original_price < 0
      ) {
        return "Please enter a valid original price for every pricing tier.";
      }

      if (
        tier.weight_grams !== null &&
        (!Number.isFinite(tier.weight_grams) || tier.weight_grams <= 0)
      ) {
        return "Pricing tier weights must be greater than zero.";
      }
    }
  }

  return "";
}

export default function AddOfferForm({ products, categories }: Props) {
  const router = useRouter();
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);
  const [offerItems, setOfferItems] = useState<OfferItemData[]>([]);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [offerType, setOfferType] = useState<OfferType>("custom");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [terms, setTerms] = useState("");
  const [priority, setPriority] = useState("0");

  const [showHomepage, setShowHomepage] = useState(false);
  const [showOffersPage, setShowOffersPage] = useState(true);
  const [showPopup, setShowPopup] = useState(false);

  const [desktopImage, setDesktopImage] = useState<UploadedImage | null>(null);
  const [mobileImage, setMobileImage] = useState<UploadedImage | null>(null);
  const [imageError, setImageError] = useState("");

  function handleTitleChange(value: string) {
    setTitle(value);

    if (!slugManuallyEdited) {
      setSlug(createSlug(value));
    }
  }

  function handleImageChange(
    file: File | undefined,
    type: "desktop" | "mobile",
  ) {
    if (!file) return;

    const validationError = validateImage(file);

    if (validationError) {
      setImageError(validationError);
      showToast(validationError, "error");
      return;
    }

    setImageError("");

    const preview = URL.createObjectURL(file);

    if (type === "desktop") {
      setDesktopImage((current) => {
        if (current) URL.revokeObjectURL(current.preview);
        return { file, preview };
      });
    } else {
      setMobileImage((current) => {
        if (current) URL.revokeObjectURL(current.preview);
        return { file, preview };
      });
    }
  }

  async function uploadImage(
    supabase: ReturnType<typeof createClient>,
    image: UploadedImage | null,
    folder: string,
  ) {
    if (!image) return null;

    const path = `${folder}/${crypto.randomUUID()}.${getExtension(image.file)}`;

    const { error } = await supabase.storage
      .from("offer-banners")
      .upload(path, image.file, {
        contentType: image.file.type,
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage.from("offer-banners").getPublicUrl(path);

    return {
      path,
      url: data.publicUrl,
    };
  }

  async function saveOfferItems(
    supabase: ReturnType<typeof createClient>,
    offerId: string,
  ) {
    if (offerItems.length === 0) return;

    const itemRows = offerItems.map((item) => ({
      offer_id: offerId,
      product_id: item.product_id,
      discount_type: item.discount_type,
      discount_value: item.discount_value,
    }));

    const { data: insertedItems, error: itemError } = await supabase
      .from("offer_items")
      .insert(itemRows)
      .select("id, product_id");

    if (itemError) throw itemError;

    if (!insertedItems) {
      throw new Error("Unable to save offer products.");
    }

    const tierRows = offerItems.flatMap((item) => {
      const savedItem = insertedItems.find(
        (entry) => entry.product_id === item.product_id,
      );

      if (!savedItem) {
        throw new Error("Unable to match a saved offer product.");
      }

      return item.tiers.map((tier, index) => ({
        offer_item_id: savedItem.id,
        label: tier.label.trim(),
        weight_grams: tier.weight_grams,
        original_price: tier.original_price,
        offer_price: tier.offer_price,
        sort_order: index,
      }));
    });

    if (tierRows.length > 0) {
      const { error: tierError } = await supabase
        .from("offer_price_tiers")
        .insert(tierRows);

      if (tierError) throw tierError;
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (!title.trim() || !slug.trim()) {
      showToast("Please enter an offer title and slug.", "error");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      showToast(
        "Slug can only contain lowercase letters, numbers and hyphens.",
        "error",
      );
      return;
    }

    if (startsAt && endsAt) {
      if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
        showToast("End date must be after the start date.", "error");
        return;
      }
    }

    const parsedPriority = Number(priority);

    if (!Number.isInteger(parsedPriority) || parsedPriority < 0) {
      showToast("Priority must be a valid non-negative number.", "error");
      return;
    }

    const itemValidationError = validateOfferItems(offerItems);

    if (itemValidationError) {
      showToast(itemValidationError, "error");
      return;
    }

    setSaving(true);

    const uploadedPaths: string[] = [];
    let createdOfferId: string | null = null;
    let createdOfferItemIds: string[] = [];

    const supabase = createClient();

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const desktopUpload = await uploadImage(
        supabase,
        desktopImage,
        "desktop",
      );

      if (desktopUpload) uploadedPaths.push(desktopUpload.path);

      const mobileUpload = await uploadImage(supabase, mobileImage, "mobile");

      if (mobileUpload) uploadedPaths.push(mobileUpload.path);

      const { data: createdOffer, error: offerError } = await supabase
        .from("offers")
        .insert({
          title: title.trim(),
          slug: slug.trim(),
          subtitle: subtitle.trim() || null,
          description: description.trim() || null,
          campaign_name: campaignName.trim() || null,
          offer_type: offerType,
          status,
          starts_at: startsAt ? new Date(startsAt).toISOString() : null,
          ends_at: endsAt ? new Date(endsAt).toISOString() : null,
          banner_image_url: desktopUpload?.url ?? null,
          mobile_banner_image_url: mobileUpload?.url ?? null,
          terms_conditions: terms.trim() || null,
          show_on_homepage: showHomepage,
          show_on_offers_page: showOffersPage,
          show_popup: showPopup,
          priority: parsedPriority,
          created_by: user.id,
        })
        .select("id")
        .single();

      if (offerError) throw offerError;
      if (!createdOffer) throw new Error("Unable to create the offer.");

      createdOfferId = createdOffer.id;

      await saveOfferItems(supabase, createdOffer.id);

      if (offerItems.length > 0) {
        const { data: savedItems, error: savedItemsError } = await supabase
          .from("offer_items")
          .select("id")
          .eq("offer_id", createdOffer.id);

        if (savedItemsError) throw savedItemsError;

        createdOfferItemIds = (savedItems ?? []).map((item) => item.id);
      }

      showToast("Offer created successfully!", "success");
      router.push("/admin/offers");
      router.refresh();
    } catch (error) {
      console.error("Offer creation failed:", error);

      if (createdOfferId) {
        if (createdOfferItemIds.length > 0) {
          await supabase
            .from("offer_price_tiers")
            .delete()
            .in("offer_item_id", createdOfferItemIds);
        }

        await supabase
          .from("offer_items")
          .delete()
          .eq("offer_id", createdOfferId);

        await supabase.from("offers").delete().eq("id", createdOfferId);
      }

      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("offer-banners")
          .remove(uploadedPaths);

        if (cleanupError) {
          console.warn("Offer image cleanup failed:", cleanupError.message);
        }
      }

      showToast(
        error instanceof Error ? error.message : "Unable to create this offer.",
        "error",
      );

      setSaving(false);
    }
  }

  const inputClass =
    "min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-sm text-[#49372f] outline-none transition placeholder:text-[#b19b91] focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed]";

  const labelClass = "mb-2 block text-sm font-semibold text-[#70594e]";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 01
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Basic Information
          </h2>
          <p className="mt-1 text-sm text-[#947d72]">
            Give your promotional campaign a name and description.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Offer Title *</label>
            <input
              required
              maxLength={120}
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. New Year Special Offers"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Offer URL Slug *</label>
            <input
              required
              maxLength={150}
              value={slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                setSlug(createSlug(e.target.value));
              }}
              placeholder="new-year-special-offers"
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#a28d83]">
              Website URL: /offers/{slug || "your-offer-slug"}
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Subtitle</label>
            <input
              maxLength={180}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="A little extra sweetness this season..."
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Campaign Name</label>
            <input
              maxLength={120}
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. New Year 2027"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Description</label>
            <textarea
              rows={5}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your special offer..."
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </section>

      {/* Offer Configuration */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 02
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Offer Configuration
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Offer Type *</label>
            <select
              value={offerType}
              onChange={(e) => setOfferType(e.target.value as OfferType)}
              className={inputClass}
            >
              <option value="custom">Custom Promotional Offer</option>
              <option value="product_price">Product Price Offer</option>
              <option value="percentage_discount">Percentage Discount</option>
              <option value="fixed_discount">Fixed Amount Discount</option>
              <option value="bundle">Special Package / Bundle</option>
              <option value="weight_based">Weight-based Pricing</option>
              <option value="free_delivery">Free Delivery Offer</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Initial Status</label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "draft" | "published")
              }
              className={inputClass}
            >
              <option value="draft">Save as Draft</option>
              <option value="published">Publish Offer</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Start Date & Time</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#a28d83]">
              Leave empty to start without a scheduled start date.
            </p>
          </div>

          <div>
            <label className={labelClass}>End Date & Time</label>
            <input
              type="datetime-local"
              value={endsAt}
              min={startsAt || undefined}
              onChange={(e) => setEndsAt(e.target.value)}
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#a28d83]">
              Leave empty for no scheduled expiry.
            </p>
          </div>
        </div>
      </section>

      {/* Offer Products and Pricing */}
      <OfferItemsEditor
        products={products}
        categories={categories}
        onChange={setOfferItems}
      />

      {/* Banner Images */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 04
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Promotional Images
          </h2>
          <p className="mt-1 text-sm text-[#947d72]">
            Upload your desktop and mobile promotional banners.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Desktop Banner</label>
            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#e9d9d3] bg-[#fffdfb] p-4 text-center transition hover:border-[#c58b9c] hover:bg-[#fdf7f6]">
              {desktopImage ? (
                <img
                  src={desktopImage.preview}
                  alt="Desktop banner preview"
                  className="max-h-44 w-full rounded-xl object-contain"
                />
              ) : (
                <>
                  <span className="text-3xl text-[#c49a9e]">↑</span>
                  <span className="mt-2 text-sm font-semibold text-[#80675d]">
                    Upload Desktop Banner
                  </span>
                  <span className="mt-1 text-xs text-[#a28d83]">
                    JPG, PNG, WEBP or AVIF · Max 5 MB
                  </span>
                </>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) =>
                  handleImageChange(e.target.files?.[0], "desktop")
                }
              />
            </label>

            {desktopImage && (
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(desktopImage.preview);
                  setDesktopImage(null);
                }}
                className="mt-2 text-xs font-semibold text-red-600 hover:underline"
              >
                Remove Desktop Image
              </button>
            )}
          </div>

          <div>
            <label className={labelClass}>Mobile Banner</label>
            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#e9d9d3] bg-[#fffdfb] p-4 text-center transition hover:border-[#c58b9c] hover:bg-[#fdf7f6]">
              {mobileImage ? (
                <img
                  src={mobileImage.preview}
                  alt="Mobile banner preview"
                  className="max-h-44 w-full rounded-xl object-contain"
                />
              ) : (
                <>
                  <span className="text-3xl text-[#c49a9e]">↑</span>
                  <span className="mt-2 text-sm font-semibold text-[#80675d]">
                    Upload Mobile Banner
                  </span>
                  <span className="mt-1 text-xs text-[#a28d83]">
                    JPG, PNG, WEBP or AVIF · Max 5 MB
                  </span>
                </>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) =>
                  handleImageChange(e.target.files?.[0], "mobile")
                }
              />
            </label>

            {mobileImage && (
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(mobileImage.preview);
                  setMobileImage(null);
                }}
                className="mt-2 text-xs font-semibold text-red-600 hover:underline"
              >
                Remove Mobile Image
              </button>
            )}
          </div>
        </div>

        {imageError && (
          <p className="mt-4 text-sm text-red-600">{imageError}</p>
        )}
      </section>

      {/* Display Settings */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 05
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Website Display Settings
          </h2>
          <p className="mt-1 text-sm text-[#947d72]">
            Choose where this offer should appear.
          </p>
        </div>

        <div className="space-y-4">
          {[
            {
              label: "Feature on Homepage",
              description:
                "Display this offer in the homepage promotional section.",
              value: showHomepage,
              setter: setShowHomepage,
            },
            {
              label: "Show on Offers Page",
              description: "Make this offer visible on the public offers page.",
              value: showOffersPage,
              setter: setShowOffersPage,
            },
            {
              label: "Enable Promotional Popup",
              description:
                "Allow this offer to appear in the website popup area.",
              value: showPopup,
              setter: setShowPopup,
            },
          ].map((item) => (
            <label
              key={item.label}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#f0e7e2] bg-[#fffdfb] p-4 transition hover:bg-[#faf5f2]"
            >
              <input
                type="checkbox"
                checked={item.value}
                onChange={(e) => item.setter(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#b96f7f]"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#70594e]">
                  {item.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
                  {item.description}
                </span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-6 max-w-xs">
          <label className={labelClass}>Display Priority</label>
          <input
            type="number"
            min="0"
            step="1"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className={inputClass}
          />
          <p className="mt-2 text-xs text-[#a28d83]">
            Higher numbers can be displayed before lower-priority offers.
          </p>
        </div>
      </section>

      {/* Terms */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 06
          </p>
          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Terms & Conditions
          </h2>
        </div>

        <textarea
          rows={5}
          maxLength={5000}
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          placeholder="Enter offer terms, conditions and restrictions..."
          className={`${inputClass} resize-y`}
        />
      </section>

      {/* Actions */}
      <div className="sticky bottom-3 z-20 flex flex-col-reverse gap-3 rounded-2xl border border-[#eee3dc] bg-white/95 p-4 shadow-xl backdrop-blur sm:flex-row sm:justify-end">
        <Link
          href="/admin/offers"
          className="flex min-h-12 items-center justify-center rounded-xl border border-[#eadfd9] px-6 py-3 text-sm font-semibold text-[#80675d] transition hover:bg-[#faf1f3]"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={saving}
          className="min-h-12 rounded-xl bg-[#b96f7f] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a45f78] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving Offer..." : "Save Offer"}
        </button>
      </div>
    </form>
  );
}
