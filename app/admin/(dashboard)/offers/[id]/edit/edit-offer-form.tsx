"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/app/components/toast-provider";
import OfferItemsEditor, {
  type OfferCategory,
  type OfferProduct,
  type OfferItemData,
} from "./offer-items-editor";

type OfferType =
  | "product_price"
  | "percentage_discount"
  | "fixed_discount"
  | "bundle"
  | "weight_based"
  | "free_delivery"
  | "custom";

type OfferStatus = "draft" | "published" | "archived";

type Offer = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  campaign_name: string | null;
  offer_type: OfferType;
  status: OfferStatus;
  starts_at: string | null;
  ends_at: string | null;
  banner_image_url: string | null;
  mobile_banner_image_url: string | null;
  terms_conditions: string | null;
  show_on_homepage: boolean;
  show_on_offers_page: boolean;
  show_popup: boolean;
  priority: number;
};

type UploadedImage = {
  file: File;
  preview: string;
};

type Props = {
  offer: Offer;
  products: OfferProduct[];
  categories: OfferCategory[];
  initialItems: OfferItemData[];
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

function toDateTimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
}

function getStoragePath(url: string | null) {
  if (!url) return null;

  try {
    const parsedUrl = new URL(url);
    const marker = "/storage/v1/object/public/offer-banners/";

    const index = parsedUrl.pathname.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(parsedUrl.pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export default function EditOfferForm({
  offer,
  products,
  categories,
  initialItems,
}: Props) {
  const router = useRouter();
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);

  const [offerItems, setOfferItems] = useState<OfferItemData[]>(initialItems);

  const [title, setTitle] = useState(offer.title);
  const [slug, setSlug] = useState(offer.slug);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(true);
  const [subtitle, setSubtitle] = useState(offer.subtitle ?? "");
  const [description, setDescription] = useState(offer.description ?? "");
  const [campaignName, setCampaignName] = useState(offer.campaign_name ?? "");

  const [offerType, setOfferType] = useState<OfferType>(offer.offer_type);

  const [status, setStatus] = useState<OfferStatus>(offer.status);

  const [startsAt, setStartsAt] = useState(toDateTimeLocal(offer.starts_at));

  const [endsAt, setEndsAt] = useState(toDateTimeLocal(offer.ends_at));

  const [terms, setTerms] = useState(offer.terms_conditions ?? "");

  const [priority, setPriority] = useState(String(offer.priority ?? 0));

  const [showHomepage, setShowHomepage] = useState(offer.show_on_homepage);

  const [showOffersPage, setShowOffersPage] = useState(
    offer.show_on_offers_page,
  );

  const [showPopup, setShowPopup] = useState(offer.show_popup);

  const [desktopImage, setDesktopImage] = useState<UploadedImage | null>(null);

  const [mobileImage, setMobileImage] = useState<UploadedImage | null>(null);

  const [removeDesktopImage, setRemoveDesktopImage] = useState(false);

  const [removeMobileImage, setRemoveMobileImage] = useState(false);

  const [imageError, setImageError] = useState("");

  useEffect(() => {
    return () => {
      if (desktopImage) {
        URL.revokeObjectURL(desktopImage.preview);
      }

      if (mobileImage) {
        URL.revokeObjectURL(mobileImage.preview);
      }
    };
  }, [desktopImage, mobileImage]);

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

      setRemoveDesktopImage(false);
    } else {
      setMobileImage((current) => {
        if (current) URL.revokeObjectURL(current.preview);
        return { file, preview };
      });

      setRemoveMobileImage(false);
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

  function validateOfferItems(items: OfferItemData[]) {
    const productIds = new Set<string>();

    for (const item of items) {
      if (!item.product_id || productIds.has(item.product_id)) {
        return "Each product can only be added once to an offer.";
      }
      productIds.add(item.product_id);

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
          return "Every pricing tier must have a valid offer price.";
        }

        if (
          tier.weight_grams !== null &&
          (!Number.isFinite(tier.weight_grams) || tier.weight_grams <= 0)
        ) {
          return "Weight must be greater than zero.";
        }

        if (
          tier.original_price !== null &&
          (!Number.isFinite(tier.original_price) || tier.original_price < 0)
        ) {
          return "Original prices must be valid non-negative numbers.";
        }
      }
    }

    return "";
  }

  async function saveOfferItems(supabase: ReturnType<typeof createClient>) {
    const initialItemIds = new Set(
      initialItems
        .map((item) => item.id)
        .filter((id): id is string => Boolean(id)),
    );
    const currentItemIds = new Set(
      offerItems
        .map((item) => item.id)
        .filter((id): id is string => Boolean(id)),
    );

    for (const item of offerItems) {
      let savedItemId = item.id;

      const itemPayload = {
        offer_id: offer.id,
        product_id: item.product_id,
        category_id: null,
        discount_type: item.discount_type,
        discount_value: item.discount_value,
      };

      if (savedItemId && initialItemIds.has(savedItemId)) {
        const { data, error } = await supabase
          .from("offer_items")
          .update(itemPayload)
          .eq("id", savedItemId)
          .eq("offer_id", offer.id)
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            "An existing offer item could not be verified. Please refresh and try again.",
          );
        }
      } else {
        const { data, error } = await supabase
          .from("offer_items")
          .insert(itemPayload)
          .select("id")
          .single();

        if (error) throw error;
        savedItemId = data.id;
      }

      if (!savedItemId) {
        throw new Error("Unable to save an offer product.");
      }

      const initialItem = initialItems.find((entry) => entry.id === item.id);
      const initialTierIds = new Set(
        (initialItem?.tiers ?? [])
          .map((tier) => tier.id)
          .filter((id): id is string => Boolean(id)),
      );
      const currentTierIds = new Set(
        item.tiers
          .map((tier) => tier.id)
          .filter((id): id is string => Boolean(id)),
      );

      for (let index = 0; index < item.tiers.length; index += 1) {
        const tier = item.tiers[index];
        const tierPayload = {
          offer_item_id: savedItemId,
          label: tier.label.trim(),
          weight_grams: tier.weight_grams,
          original_price: tier.original_price,
          offer_price: tier.offer_price,
          sort_order: index,
        };

        if (tier.id && initialTierIds.has(tier.id)) {
          const { data, error } = await supabase
            .from("offer_price_tiers")
            .update(tierPayload)
            .eq("id", tier.id)
            .eq("offer_item_id", savedItemId)
            .select("id")
            .maybeSingle();

          if (error) throw error;
          if (!data) {
            throw new Error(
              "An existing pricing tier could not be verified. Please refresh and try again.",
            );
          }
        } else {
          const { error } = await supabase
            .from("offer_price_tiers")
            .insert(tierPayload);

          if (error) throw error;
        }
      }

      const removedTierIds = [...initialTierIds].filter(
        (id) => !currentTierIds.has(id),
      );

      if (removedTierIds.length > 0) {
        const { error } = await supabase
          .from("offer_price_tiers")
          .delete()
          .eq("offer_item_id", savedItemId)
          .in("id", removedTierIds);

        if (error) throw error;
      }
    }

    const removedItemIds = [...initialItemIds].filter(
      (id) => !currentItemIds.has(id),
    );

    if (removedItemIds.length > 0) {
      const { error } = await supabase
        .from("offer_items")
        .delete()
        .eq("offer_id", offer.id)
        .in("id", removedItemIds);

      if (error) throw error;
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

    const offerItemsError = validateOfferItems(offerItems);

    if (offerItemsError) {
      showToast(offerItemsError, "error");
      return;
    }

    const parsedPriority = Number(priority);

    if (!Number.isInteger(parsedPriority) || parsedPriority < 0) {
      showToast("Priority must be a valid non-negative number.", "error");
      return;
    }

    setSaving(true);

    const uploadedPaths: string[] = [];

    try {
      const supabase = createClient();

      const desktopUpload = await uploadImage(
        supabase,
        desktopImage,
        "desktop",
      );

      if (desktopUpload) {
        uploadedPaths.push(desktopUpload.path);
      }

      const mobileUpload = await uploadImage(supabase, mobileImage, "mobile");

      if (mobileUpload) {
        uploadedPaths.push(mobileUpload.path);
      }

      const newDesktopUrl = desktopUpload?.url ?? null;
      const newMobileUrl = mobileUpload?.url ?? null;

      const desktopUrl = desktopUpload
        ? newDesktopUrl
        : removeDesktopImage
          ? null
          : offer.banner_image_url;

      const mobileUrl = mobileUpload
        ? newMobileUrl
        : removeMobileImage
          ? null
          : offer.mobile_banner_image_url;

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error } = await supabase
        .from("offers")
        .update({
          title: title.trim(),
          slug: slug.trim(),
          subtitle: subtitle.trim() || null,
          description: description.trim() || null,
          campaign_name: campaignName.trim() || null,
          offer_type: offerType,
          status,
          starts_at: startsAt ? new Date(startsAt).toISOString() : null,
          ends_at: endsAt ? new Date(endsAt).toISOString() : null,
          banner_image_url: desktopUrl,
          mobile_banner_image_url: mobileUrl,
          terms_conditions: terms.trim() || null,
          show_on_homepage: showHomepage,
          show_on_offers_page: showOffersPage,
          show_popup: showPopup,
          priority: parsedPriority,
          updated_at: new Date().toISOString(),
        })
        .eq("id", offer.id);

      if (error) throw error;

      await saveOfferItems(supabase);

      // Remove old images only after the database update succeeds.
      const oldPathsToRemove: string[] = [];

      if (desktopUpload || removeDesktopImage) {
        const oldPath = getStoragePath(offer.banner_image_url);

        if (oldPath) oldPathsToRemove.push(oldPath);
      }

      if (mobileUpload || removeMobileImage) {
        const oldPath = getStoragePath(offer.mobile_banner_image_url);

        if (oldPath) oldPathsToRemove.push(oldPath);
      }

      if (oldPathsToRemove.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("offer-banners")
          .remove(oldPathsToRemove);

        if (cleanupError) {
          console.warn("Old offer image cleanup failed:", cleanupError.message);
        }
      }

      showToast("Offer updated successfully!", "success");

      router.push("/admin/offers");
      router.refresh();
    } catch (error) {
      if (uploadedPaths.length > 0) {
        const supabase = createClient();

        const { error: cleanupError } = await supabase.storage
          .from("offer-banners")
          .remove(uploadedPaths);

        if (cleanupError) {
          console.warn("New offer image cleanup failed:", cleanupError.message);
        }
      }

      showToast(
        error instanceof Error ? error.message : "Unable to update this offer.",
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
            Update your promotional campaign details.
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
            <label className={labelClass}>Offer Status</label>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OfferStatus)}
              className={inputClass}
            >
              <option value="draft">Save as Draft</option>
              <option value="published">Publish Offer</option>
              <option value="archived">Archive Offer</option>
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

      {/* Offer Items & Pricing */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 03
          </p>

          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Offer Items & Pricing
          </h2>

          <p className="mt-1 text-sm text-[#947d72]">
            Select products and configure individual prices for each size or
            weight.
          </p>
        </div>

        <OfferItemsEditor
          products={products}
          categories={categories}
          initialItems={offerItems}
          onChange={setOfferItems}
        />
      </section>

      {/* Banner Images */}
      <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
            Step 03
          </p>

          <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
            Promotional Images
          </h2>

          <p className="mt-1 text-sm text-[#947d72]">
            Replace or remove your existing desktop and mobile banners.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Desktop Banner */}
          <div>
            <label className={labelClass}>Desktop Banner</label>

            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#e9d9d3] bg-[#fffdfb] p-4 text-center transition hover:border-[#c58b9c] hover:bg-[#fdf7f6]">
              {desktopImage ? (
                <img
                  src={desktopImage.preview}
                  alt="New desktop banner preview"
                  className="max-h-44 w-full rounded-xl object-contain"
                />
              ) : offer.banner_image_url && !removeDesktopImage ? (
                <img
                  src={offer.banner_image_url}
                  alt="Current desktop banner"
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

            {(desktopImage ||
              (offer.banner_image_url && !removeDesktopImage)) && (
              <button
                type="button"
                onClick={() => {
                  if (desktopImage) {
                    URL.revokeObjectURL(desktopImage.preview);
                    setDesktopImage(null);
                  }

                  setRemoveDesktopImage(true);
                }}
                className="mt-2 text-xs font-semibold text-red-600 hover:underline"
              >
                Remove Desktop Image
              </button>
            )}

            {removeDesktopImage && (
              <button
                type="button"
                onClick={() => setRemoveDesktopImage(false)}
                className="mt-2 block text-xs font-semibold text-[#a45f78] hover:underline"
              >
                Undo Removal
              </button>
            )}
          </div>

          {/* Mobile Banner */}
          <div>
            <label className={labelClass}>Mobile Banner</label>

            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#e9d9d3] bg-[#fffdfb] p-4 text-center transition hover:border-[#c58b9c] hover:bg-[#fdf7f6]">
              {mobileImage ? (
                <img
                  src={mobileImage.preview}
                  alt="New mobile banner preview"
                  className="max-h-44 w-full rounded-xl object-contain"
                />
              ) : offer.mobile_banner_image_url && !removeMobileImage ? (
                <img
                  src={offer.mobile_banner_image_url}
                  alt="Current mobile banner"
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

            {(mobileImage ||
              (offer.mobile_banner_image_url && !removeMobileImage)) && (
              <button
                type="button"
                onClick={() => {
                  if (mobileImage) {
                    URL.revokeObjectURL(mobileImage.preview);
                    setMobileImage(null);
                  }

                  setRemoveMobileImage(true);
                }}
                className="mt-2 text-xs font-semibold text-red-600 hover:underline"
              >
                Remove Mobile Image
              </button>
            )}

            {removeMobileImage && (
              <button
                type="button"
                onClick={() => setRemoveMobileImage(false)}
                className="mt-2 block text-xs font-semibold text-[#a45f78] hover:underline"
              >
                Undo Removal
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
            Step 04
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
            Step 05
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
          {saving ? "Updating Offer..." : "Update Offer"}
        </button>
      </div>
    </form>
  );
}
