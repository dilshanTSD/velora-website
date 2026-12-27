"use client";

import Image from "next/image";
import { useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  pricing_mode: "fixed" | "tiers" | "custom";
  image_url: string | null;
  is_available: boolean;
  is_active: boolean;
  is_featured: boolean;
};

type Tier = {
  id: string;
  product_id: string;
  label: string;
  weight_grams: number | null;
  price: number;
  sort_order: number;
};

type OfferTier = {
  offer_item_id: string;
  label: string;
  weight_grams: number | null;
  original_price: number | null;
  offer_price: number;
  sort_order: number;
};

type ProductOffer = {
  title: string;
  discountType: "percentage" | "fixed" | "special_price" | null;
  discountValue: number | null;
  tiers: OfferTier[];
};

type Props = {
  product: Product;
  categoryName: string;
  tiers: Tier[];
  offer?: ProductOffer | null;
  compact?: boolean;
};

export default function ProductDetailsButton({
  product,
  categoryName,
  tiers,
  offer = null,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);

  const money = (value: number) =>
    `Rs. ${Number(value).toLocaleString("en-LK")}`;

  const discountLabel = () => {
    if (!offer) return "";

    if (offer.discountType === "percentage") {
      return `${offer.discountValue}% OFF`;
    }

    if (offer.discountType === "fixed") {
      return `${money(Number(offer.discountValue))} OFF`;
    }

    if (offer.discountType === "special_price") {
      return `Special Price: ${money(Number(offer.discountValue))}`;
    }

    return "Special Offer";
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "mt-2 text-xs font-semibold text-[#9b7045] underline-offset-4 hover:underline"
            : "inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[#eadfd9] bg-white px-4 py-2 text-xs font-semibold text-[#80675d] transition hover:border-[#cdb5a8] hover:bg-[#fcf8f6]"
        }
      >
        {compact ? "View details" : "View Product Details"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#342622]/55 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`product-title-${product.id}`}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#eadfd9] bg-[#fffdfb] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#f0e7e2] p-5 sm:p-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a68b68]">
                  Ve&apos; Lora · Product Details
                </p>

                <h2
                  id={`product-title-${product.id}`}
                  className="mt-2 font-serif text-2xl text-[#59433f]"
                >
                  {product.name}
                </h2>

                <p className="mt-1 text-xs text-[#ad9990]">/{product.slug}</p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close product details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#eadfd9] text-lg text-[#80675d] hover:bg-[#f8efed]"
              >
                ×
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-2xl border border-[#eadfd9] bg-[#f8efed] sm:w-40">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="160px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-serif text-5xl text-[#c6a99a]">
                      ◇
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#a28d83]">
                      Category
                    </p>

                    <p className="mt-1 text-sm font-medium text-[#705951]">
                      {categoryName}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                        product.is_available
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {product.is_available ? "Available" : "Unavailable"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                        product.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {product.is_active ? "Active" : "Inactive"}
                    </span>

                    {product.is_featured && (
                      <span className="rounded-full bg-[#fff2e4] px-3 py-1 text-[10px] font-semibold text-[#9b7045]">
                        Featured
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Regular Product Pricing */}
              <div className="rounded-2xl border border-[#eadfd9] bg-white p-4">
                <h3 className="font-serif text-lg text-[#59433f]">Pricing</h3>

                {product.pricing_mode === "custom" ? (
                  <p className="mt-3 text-sm font-semibold text-[#9b7045]">
                    Price on Request
                  </p>
                ) : product.pricing_mode === "tiers" ? (
                  <div className="mt-3 space-y-2">
                    {tiers.length ? (
                      tiers.map((tier) => (
                        <div
                          key={tier.id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-[#fdf9f7] px-3 py-3"
                        >
                          <span className="text-sm text-[#80675d]">
                            {tier.label ||
                              (tier.weight_grams
                                ? `${tier.weight_grams}g`
                                : "Option")}

                            {tier.weight_grams && tier.label ? (
                              <span className="ml-1 text-xs text-[#a28d83]">
                                ({tier.weight_grams}g)
                              </span>
                            ) : null}
                          </span>

                          <span className="font-semibold text-[#705951]">
                            {money(Number(tier.price))}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-[#a28d83]">
                        No pricing options have been added.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 font-serif text-2xl text-[#705951]">
                    {money(product.price)}
                  </p>
                )}
              </div>

              {/* Active Offer */}
              {offer && (
                <div className="rounded-2xl border border-[#e8d5b9] bg-[#fffaf3] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#987343]">
                      Current Special Offer
                    </p>

                    <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-semibold text-green-700">
                      Active
                    </span>
                  </div>

                  <h3 className="mt-2 font-serif text-xl text-[#59433f]">
                    {offer.title}
                  </h3>

                  {offer.discountType && (
                    <p className="mt-1 text-xs font-semibold text-[#987343]">
                      {discountLabel()}
                    </p>
                  )}

                  {offer.tiers.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      {offer.tiers.map((tier, index) => (
                        <div
                          key={`${tier.offer_item_id}-${index}`}
                          className="rounded-xl border border-[#f0e4d4] bg-white px-3 py-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-[#80675d]">
                              {tier.label ||
                                (tier.weight_grams
                                  ? `${tier.weight_grams}g`
                                  : "Option")}

                              {tier.weight_grams && tier.label ? (
                                <span className="ml-1 text-xs text-[#a28d83]">
                                  ({tier.weight_grams}g)
                                </span>
                              ) : null}
                            </span>

                            <div className="text-right">
                              {tier.original_price !== null && (
                                <p className="text-xs text-[#a28d83] line-through">
                                  {money(Number(tier.original_price))}
                                </p>
                              )}

                              <p className="font-semibold text-[#8e5f42]">
                                {money(Number(tier.offer_price))}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[#80675d]">
                      {offer.discountType
                        ? discountLabel()
                        : "Special offer available."}
                    </p>
                  )}
                </div>
              )}

              {/* Description */}
              <div>
                <h3 className="font-serif text-lg text-[#59433f]">
                  Description
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#80675d]">
                  {product.description?.trim() || "No description added yet."}
                </p>
              </div>
            </div>

            <div className="border-t border-[#f0e7e2] p-5 sm:px-6">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-11 w-full rounded-xl bg-[#8e7067] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#765950]"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
