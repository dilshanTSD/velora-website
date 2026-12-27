"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type OfferCategory = {
  id: string;
  name: string;
  is_active: boolean;
};

export type OfferProduct = {
  id: string;
  name: string;
  price: number;
  category_id: string | null;
  is_active: boolean;
  is_available: boolean;
};

export type OfferPriceTier = {
  id?: string;
  label: string;
  weight_grams: number | null;
  original_price: number | null;
  offer_price: number;
  sort_order: number;
  original_price_locked?: boolean;
};

export type OfferItemData = {
  id?: string;
  product_id: string;
  discount_type: "percentage" | "fixed" | "special_price" | null;
  discount_value: number | null;
  tiers: OfferPriceTier[];
};

type Props = {
  products: OfferProduct[];
  categories: OfferCategory[];
  initialItems?: OfferItemData[];
  onChange: (items: OfferItemData[]) => void;
};

const inputClass =
  "min-h-11 w-full rounded-xl border border-[#eadfd9] bg-white px-3 py-2 text-sm text-[#49372f] outline-none focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed]";

export default function OfferItemsEditor({
  products,
  categories,
  initialItems = [],
  onChange,
}: Props) {
  const [items, setItems] = useState<OfferItemData[]>(initialItems);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loadingProductId, setLoadingProductId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");

  const availableProducts = products.filter(
    (product) =>
      product.is_active &&
      product.is_available &&
      (selectedCategory === "all" || product.category_id === selectedCategory),
  );

  function updateItems(nextItems: OfferItemData[]) {
    setItems(nextItems);
    onChange(nextItems);
  }

  async function addProduct(productId: string) {
    if (
      !productId ||
      items.some((item) => item.product_id === productId) ||
      loadingProductId
    ) {
      return;
    }

    setLoadError("");
    setLoadingProductId(productId);

    try {
      const supabase = createClient();

      const { data: productTiers, error } = await supabase
        .from("product_price_tiers")
        .select("id, label, weight_grams, price, sort_order")
        .eq("product_id", productId)
        .order("sort_order", { ascending: true });

      if (error) {
        throw error;
      }

      const importedTiers: OfferPriceTier[] = (productTiers ?? []).map(
        (tier, index) => ({
          label: tier.label,
          weight_grams: tier.weight_grams,
          original_price: Number(tier.price),
          offer_price: Number(tier.price),
          sort_order: index,
          original_price_locked: true,
        }),
      );

      updateItems([
        ...items,
        {
          product_id: productId,
          discount_type: null,
          discount_value: null,
          tiers: importedTiers,
        },
      ]);
    } catch (error) {
      console.error("Failed to load product pricing tiers:", error);
      setLoadError("Could not load product pricing tiers. Please try again.");
    } finally {
      setLoadingProductId(null);
    }
  }

  function removeProduct(productId: string) {
    updateItems(items.filter((item) => item.product_id !== productId));
  }

  function addTier(productId: string) {
    updateItems(
      items.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              tiers: [
                ...item.tiers,
                {
                  label: "",
                  weight_grams: null,
                  original_price: null,
                  offer_price: 0,
                  sort_order: item.tiers.length,
                  original_price_locked: false,
                },
              ],
            }
          : item,
      ),
    );
  }

  function updateTier(
    productId: string,
    tierIndex: number,
    field: keyof OfferPriceTier,
    value: string,
  ) {
    updateItems(
      items.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              tiers: item.tiers.map((tier, index) =>
                index === tierIndex
                  ? {
                      ...tier,
                      [field]:
                        field === "label"
                          ? value
                          : value === ""
                            ? null
                            : Number(value),
                    }
                  : tier,
              ),
            }
          : item,
      ),
    );
  }

  function removeTier(productId: string, tierIndex: number) {
    updateItems(
      items.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              tiers: item.tiers
                .filter((_, index) => index !== tierIndex)
                .map((tier, index) => ({
                  ...tier,
                  sort_order: index,
                })),
            }
          : item,
      ),
    );
  }

  function updateDiscount(
    productId: string,
    field: "discount_type" | "discount_value",
    value: string,
  ) {
    updateItems(
      items.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              [field]:
                field === "discount_type"
                  ? value || null
                  : value === ""
                    ? null
                    : Number(value),
            }
          : item,
      ),
    );
  }

  return (
    <section className="rounded-2xl border border-[#eee3dc] bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b58b78]">
          Step 03
        </p>

        <h2 className="mt-2 text-lg font-semibold text-[#49372f]">
          Offer Items & Pricing
        </h2>

        <p className="mt-1 text-sm text-[#947d72]">
          Select products and configure individual promotional prices.
        </p>
      </div>

      <div className="grid gap-4 rounded-xl border border-[#f0e7e2] bg-[#fffdfb] p-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-[#70594e]">
            Select Category
          </label>

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className={inputClass}
          >
            <option value="all">All Categories</option>

            {categories
              .filter((category) => category.is_active)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-[#70594e]">
            Select Product
          </label>

          <select
            value=""
            disabled={loadingProductId !== null}
            onChange={(event) => {
              void addProduct(event.target.value);
            }}
            className={inputClass}
          >
            <option value="">
              {loadingProductId
                ? "Loading product..."
                : "Choose a product to add"}
            </option>

            {availableProducts
              .filter(
                (product) =>
                  !items.some((item) => item.product_id === product.id),
              )
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
          </select>

          {loadingProductId && (
            <p className="mt-2 text-xs text-[#b96f7f]">
              Loading product pricing tiers...
            </p>
          )}

          {loadError && (
            <p className="mt-2 text-xs text-red-600">{loadError}</p>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#e6d5cf] bg-[#fffdfb] px-5 py-10 text-center">
            <p className="text-2xl text-[#c49a9e]">✧</p>
            <p className="mt-2 text-sm font-semibold text-[#70594e]">
              No products added yet
            </p>
            <p className="mt-1 text-xs text-[#a28d83]">
              Choose a category and add products to this offer.
            </p>
          </div>
        ) : (
          items.map((item, itemIndex) => {
            const product = products.find(
              (entry) => entry.id === item.product_id,
            );

            return (
              <article
                key={item.product_id}
                className="rounded-2xl border border-[#eadfd9] bg-[#fffdfb] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#b58b78]">
                      Product {itemIndex + 1}
                    </p>

                    <h3 className="mt-1 text-base font-semibold text-[#49372f]">
                      {product?.name ?? "Unavailable product"}
                    </h3>

                    <p className="mt-1 text-xs text-[#a28d83]">
                      Regular product price: Rs.{" "}
                      {Number(product?.price ?? 0).toLocaleString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeProduct(item.product_id)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Remove Product
                  </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[#70594e]">
                      Discount Type
                    </label>

                    <select
                      value={item.discount_type ?? ""}
                      onChange={(event) =>
                        updateDiscount(
                          item.product_id,
                          "discount_type",
                          event.target.value,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="">No general discount</option>
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                      <option value="special_price">Special Price</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[#70594e]">
                      Discount Value
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.discount_value ?? ""}
                      onChange={(event) =>
                        updateDiscount(
                          item.product_id,
                          "discount_value",
                          event.target.value,
                        )
                      }
                      placeholder="Enter discount value"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-6 border-t border-[#eee3dc] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-[#49372f]">
                        Pricing Tiers
                      </h4>

                      <p className="mt-1 text-xs text-[#a28d83]">
                        Product variations are loaded automatically. You can
                        edit offer prices, remove tiers or add custom tiers.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => addTier(item.product_id)}
                      className="rounded-xl bg-[#b96f7f] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#a45f78]"
                    >
                      + Add Pricing Tier
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    {item.tiers.map((tier, tierIndex) => (
                      <div
                        key={tier.id ?? `${item.product_id}-${tierIndex}`}
                        className="rounded-xl border border-[#eee3dc] bg-white p-3"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#947d72]">
                            Pricing Tier {tierIndex + 1}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              removeTier(item.product_id, tierIndex)
                            }
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-[#80675d]">
                              Label
                            </label>

                            <input
                              value={tier.label}
                              onChange={(event) =>
                                updateTier(
                                  item.product_id,
                                  tierIndex,
                                  "label",
                                  event.target.value,
                                )
                              }
                              placeholder="e.g. 500g"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-[#80675d]">
                              Weight (grams)
                            </label>

                            <input
                              type="number"
                              min="1"
                              value={tier.weight_grams ?? ""}
                              onChange={(event) =>
                                updateTier(
                                  item.product_id,
                                  tierIndex,
                                  "weight_grams",
                                  event.target.value,
                                )
                              }
                              placeholder="500"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-[#80675d]">
                              Original Price (Rs.)
                            </label>

                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={tier.original_price ?? ""}
                              readOnly={
                                tier.original_price_locked === true ||
                                Boolean(tier.id)
                              }
                              onChange={(event) =>
                                updateTier(
                                  item.product_id,
                                  tierIndex,
                                  "original_price",
                                  event.target.value,
                                )
                              }
                              placeholder="1500"
                              className={`${inputClass} ${
                                tier.original_price_locked || tier.id
                                  ? "cursor-not-allowed bg-[#f8f3f0]"
                                  : ""
                              }`}
                            />

                            {tier.original_price_locked && (
                              <p className="mt-1 text-[10px] text-[#a28d83]">
                                Original product price
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-medium text-[#80675d]">
                              Offer Price (Rs.)
                            </label>

                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={tier.offer_price}
                              onChange={(event) =>
                                updateTier(
                                  item.product_id,
                                  tierIndex,
                                  "offer_price",
                                  event.target.value,
                                )
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    {item.tiers.length === 0 && (
                      <p className="rounded-xl bg-white p-4 text-center text-xs text-[#a28d83]">
                        No pricing tiers added for this product.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="mt-5 rounded-xl bg-[#faf5f2] p-4">
        <p className="text-sm font-semibold text-[#70594e]">
          {items.length} product{items.length === 1 ? "" : "s"} selected
        </p>

        <p className="mt-1 text-xs text-[#a28d83]">
          Each product can have its own independent pricing tiers.
        </p>
      </div>
    </section>
  );
}
