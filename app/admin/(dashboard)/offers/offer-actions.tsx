"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/app/components/toast-provider";

type OfferActionsProps = {
  offer: {
    id: string;
    title: string;
    slug: string;
    subtitle: string | null;
    description: string | null;
    campaign_name: string | null;
    offer_type: string;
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
};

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

function createDuplicateSlug(slug: string) {
  return `${slug}-copy-${Date.now().toString(36)}`;
}

export default function OfferActions({ offer }: OfferActionsProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [duplicating, setDuplicating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  async function handleDuplicate() {
    if (duplicating || deleting) return;

    setDuplicating(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { data: duplicate, error } = await supabase
        .from("offers")
        .insert({
          title: `${offer.title} (Copy)`,
          slug: createDuplicateSlug(offer.slug),
          subtitle: offer.subtitle,
          description: offer.description,
          campaign_name: offer.campaign_name,
          offer_type: offer.offer_type,
          status: "draft",
          starts_at: offer.starts_at,
          ends_at: offer.ends_at,
          banner_image_url: offer.banner_image_url,
          mobile_banner_image_url: offer.mobile_banner_image_url,
          terms_conditions: offer.terms_conditions,
          show_on_homepage: false,
          show_on_offers_page: offer.show_on_offers_page,
          show_popup: false,
          priority: offer.priority,
          created_by: user.id,
        })
        .select("id")
        .single();

      if (error) throw error;

      showToast("Offer duplicated successfully!", "success");

      router.push(`/admin/offers/${duplicate.id}/edit`);
      router.refresh();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Unable to duplicate this offer.",
        "error",
      );

      setDuplicating(false);
    }
  }

  async function handleDelete() {
    if (deleting || duplicating) return;

    setDeleting(true);

    try {
      const supabase = createClient();

      const { data: existingOffer, error: fetchError } = await supabase
        .from("offers")
        .select("id, banner_image_url, mobile_banner_image_url")
        .eq("id", offer.id)
        .single();

      if (fetchError || !existingOffer) {
        throw fetchError ?? new Error("Offer not found.");
      }

      const { error: deleteError } = await supabase
        .from("offers")
        .delete()
        .eq("id", offer.id);

      if (deleteError) throw deleteError;

      // Check whether other offers still use these banner images.
      const { data: remainingOffers, error: referenceError } = await supabase
        .from("offers")
        .select("banner_image_url, mobile_banner_image_url");

      if (referenceError) {
        console.warn(
          "Offer image reference check failed. Storage cleanup skipped:",
          referenceError.message,
        );
      } else {
        const referencedUrls = new Set<string>();

        for (const remainingOffer of remainingOffers ?? []) {
          if (remainingOffer.banner_image_url) {
            referencedUrls.add(remainingOffer.banner_image_url);
          }

          if (remainingOffer.mobile_banner_image_url) {
            referencedUrls.add(remainingOffer.mobile_banner_image_url);
          }
        }

        const originalUrls = [
          existingOffer.banner_image_url,
          existingOffer.mobile_banner_image_url,
        ].filter((url): url is string => Boolean(url));

        const imagePaths = [
          ...new Set(
            originalUrls
              .filter((url) => !referencedUrls.has(url))
              .map(getStoragePath)
              .filter((path): path is string => Boolean(path)),
          ),
        ];

        if (imagePaths.length > 0) {
          const { error: cleanupError } = await supabase.storage
            .from("offer-banners")
            .remove(imagePaths);

          if (cleanupError) {
            console.warn("Offer image cleanup failed:", cleanupError.message);
          }
        }
      }

      showToast("Offer deleted successfully!", "success");

      setShowDeleteModal(false);
      router.refresh();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Unable to delete this offer.",
        "error",
      );

      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/admin/offers/${offer.id}/edit`}
          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#eadfd9] px-3 py-2 text-xs font-semibold text-[#80675d] transition hover:border-[#c58b9c] hover:bg-[#faf1f3]"
        >
          Edit
        </Link>

        <button
          type="button"
          onClick={handleDuplicate}
          disabled={duplicating || deleting}
          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#eadfd9] px-3 py-2 text-xs font-semibold text-[#80675d] transition hover:border-[#c58b9c] hover:bg-[#faf1f3] disabled:opacity-50"
        >
          {duplicating ? "Duplicating..." : "Duplicate"}
        </button>

        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          disabled={duplicating || deleting}
          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30221f]/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setShowDeleteModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-offer-title"
            className="w-full max-w-md rounded-2xl border border-[#eee3dc] bg-white p-6 shadow-2xl sm:p-7"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">
              !
            </div>

            <h2
              id="delete-offer-title"
              className="mt-5 text-xl font-semibold text-[#49372f]"
            >
              Delete this offer?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#947d72]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#70594e]">
                {offer.title}
              </span>
              ? This action cannot be undone. Banner images used by other offers
              will be preserved.
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="min-h-11 rounded-xl border border-[#eadfd9] px-5 py-2.5 text-sm font-semibold text-[#80675d] transition hover:bg-[#faf1f3] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-11 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Yes, Delete Offer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
