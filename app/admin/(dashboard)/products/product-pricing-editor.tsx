"use client";

export type ProductPricingMode = "fixed" | "tiers" | "custom";

export type ProductPricingTier = {
  label: string;
  weight_grams: string;
  price: string;
};

type Props = {
  pricingMode: ProductPricingMode;
  basePrice: string;
  tiers: ProductPricingTier[];
  onPricingModeChange: (mode: ProductPricingMode) => void;
  onBasePriceChange: (value: string) => void;
  onTiersChange: (tiers: ProductPricingTier[]) => void;
};

export default function ProductPricingEditor({
  pricingMode,
  basePrice,
  tiers,
  onPricingModeChange,
  onBasePriceChange,
  onTiersChange,
}: Props) {
  const inputClass =
    "mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-sm text-[#59433f] outline-none transition focus:border-[#a68b68] focus:ring-2 focus:ring-[#a68b68]/10";

  function updateTier(
    index: number,
    field: keyof ProductPricingTier,
    value: string,
  ) {
    onTiersChange(
      tiers.map((tier, i) =>
        i === index ? { ...tier, [field]: value } : tier,
      ),
    );
  }

  function addTier() {
    onTiersChange([
      ...tiers,
      {
        label: "",
        weight_grams: "",
        price: "",
      },
    ]);
  }

  function removeTier(index: number) {
    onTiersChange(tiers.filter((_, i) => i !== index));
  }

  return (
    <section className="rounded-2xl border border-[#eadfd9] bg-white p-4 sm:rounded-3xl sm:p-6 lg:p-8">
      <div>
        <h2 className="font-serif text-xl text-[#59433f] sm:text-2xl">
          Product Pricing
        </h2>

        <p className="mt-1 text-xs leading-5 text-[#a28d83] sm:text-sm">
          Choose how customers will see and select your product price.
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onPricingModeChange("fixed")}
          aria-pressed={pricingMode === "fixed"}
          className={`rounded-2xl border p-4 text-left transition ${
            pricingMode === "fixed"
              ? "border-[#a45f78] bg-[#faf1f3] ring-2 ring-[#a45f78]/10"
              : "border-[#eadfd9] bg-white hover:bg-[#fdfaf8]"
          }`}
        >
          <span className="block text-sm font-semibold text-[#59433f]">
            Fixed Price
          </span>
          <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
            One price for this product.
          </span>
        </button>

        <button
          type="button"
          onClick={() => onPricingModeChange("tiers")}
          aria-pressed={pricingMode === "tiers"}
          className={`rounded-2xl border p-4 text-left transition ${
            pricingMode === "tiers"
              ? "border-[#a45f78] bg-[#faf1f3] ring-2 ring-[#a45f78]/10"
              : "border-[#eadfd9] bg-white hover:bg-[#fdfaf8]"
          }`}
        >
          <span className="block text-sm font-semibold text-[#59433f]">
            Variable Pricing
          </span>
          <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
            Different prices by weight or size.
          </span>
        </button>

        <button
          type="button"
          onClick={() => onPricingModeChange("custom")}
          aria-pressed={pricingMode === "custom"}
          className={`rounded-2xl border p-4 text-left transition ${
            pricingMode === "custom"
              ? "border-[#a45f78] bg-[#faf1f3] ring-2 ring-[#a45f78]/10"
              : "border-[#eadfd9] bg-white hover:bg-[#fdfaf8]"
          }`}
        >
          <span className="block text-sm font-semibold text-[#59433f]">
            Price on Request
          </span>
          <span className="mt-1 block text-xs leading-5 text-[#a28d83]">
            Customers contact you for pricing.
          </span>
        </button>
      </div>

      {pricingMode === "fixed" && (
        <div className="mt-6">
          <label className="text-sm font-medium text-[#705951]">
            Product Price (LKR) *
          </label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            className={inputClass}
            value={basePrice}
            onChange={(e) => onBasePriceChange(e.target.value)}
            placeholder="2500"
            required
          />
        </div>
      )}

      {pricingMode === "tiers" && (
        <div className="mt-6 space-y-5">
          <div className="rounded-xl border border-[#eadfd9] bg-[#fdfaf8] p-4">
            <p className="text-sm font-semibold text-[#705951]">
              Variable Pricing
            </p>
            <p className="mt-1 text-xs leading-5 text-[#a28d83]">
              Add each available size or weight with its own price. The minimum
              tier price will be used as the product base price.
            </p>
          </div>

          {tiers.map((tier, index) => (
            <div
              key={index}
              className="rounded-2xl border border-[#eadfd9] p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#705951]">
                  Pricing Tier {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => removeTier(index)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Remove
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-[#705951]">
                    Tier Label *
                  </label>
                  <input
                    className={inputClass}
                    value={tier.label}
                    onChange={(e) => updateTier(index, "label", e.target.value)}
                    placeholder="500g / 1kg"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#705951]">
                    Weight (grams)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className={inputClass}
                    value={tier.weight_grams}
                    onChange={(e) =>
                      updateTier(index, "weight_grams", e.target.value)
                    }
                    placeholder="500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#705951]">
                    Price (LKR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={tier.price}
                    onChange={(e) => updateTier(index, "price", e.target.value)}
                    placeholder="850"
                    required
                  />
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addTier}
            className="min-h-12 w-full rounded-xl border border-dashed border-[#c9a9a0] bg-[#fdfaf8] px-4 py-3 text-sm font-semibold text-[#8e7067] transition hover:bg-[#faf1f3]"
          >
            + Add Pricing Tier
          </button>
        </div>
      )}

      {pricingMode === "custom" && (
        <div className="mt-6 rounded-xl border border-[#eadfd9] bg-[#fdfaf8] p-4">
          <p className="text-sm font-semibold text-[#705951]">
            Price on Request
          </p>
          <p className="mt-1 text-xs leading-5 text-[#a28d83]">
            Customers will be asked to contact Ve&apos; Lora to confirm the
            price. No fixed price will be displayed.
          </p>
        </div>
      )}
    </section>
  );
}
