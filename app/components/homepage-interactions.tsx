"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const WHATSAPP = "94764470582";

type PricingMode = "fixed" | "tiers" | "custom";
type DiscountType = "percentage" | "fixed" | "special_price" | null;

export type HomeProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  pricing_mode: PricingMode;
  image_url: string | null;
  category_id: string | null;
  is_featured: boolean;
};

export type HomeProductTier = {
  id: string;
  product_id: string;
  label: string;
  weight_grams: number | null;
  price: number;
  sort_order: number;
};

export type HomeOffer = {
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
  priority: number;
};

export type HomeOfferItem = {
  id: string;
  offer_id: string;
  product_id: string | null;
  category_id: string | null;
  discount_type: DiscountType;
  discount_value: number | null;
};

export type HomeOfferTier = {
  offer_item_id: string;
  label: string;
  weight_grams: number | null;
  original_price: number | null;
  offer_price: number;
  sort_order: number;
};

type PriceRow = {
  label: string;
  originalPrice: number;
  offerPrice: number;
};

function money(value: number) {
  return `Rs. ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 2 }).format(value)}`;
}

function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  }).format(date);
}

function offerPeriod(offer: HomeOffer) {
  const start = formatDate(offer.starts_at);
  const end = formatDate(offer.ends_at);
  if (start && end) return `${start} – ${end}`;
  if (end) return `Until ${end}`;
  if (start) return `From ${start}`;
  return "Please contact us to confirm availability.";
}

function pricing(product: HomeProduct, tiers: HomeProductTier[]) {
  if (product.pricing_mode === "custom") return "Price on Request";
  if (product.pricing_mode === "tiers") {
    const lowest = tiers.length
      ? Math.min(...tiers.map((tier) => tier.price))
      : product.price;
    return `From ${money(lowest)}`;
  }
  return money(product.price);
}

function offerDiscountLabel(item: HomeOfferItem) {
  if (item.discount_type === "percentage" && item.discount_value !== null)
    return `${item.discount_value}% off`;
  if (item.discount_type === "fixed" && item.discount_value !== null)
    return `${money(item.discount_value)} off`;
  if (item.discount_type === "special_price") return "Special offer price";
  return "Special offer";
}

function getOfferPriceRows(
  product: HomeProduct,
  item: HomeOfferItem | null,
  productTiers: HomeProductTier[],
  offerTiers: HomeOfferTier[],
): PriceRow[] {
  if (!item) return [];
  const baseTiers = productTiers.filter(
    (tier) => tier.product_id === product.id,
  );
  const specialTiers = offerTiers
    .filter((tier) => tier.offer_item_id === item.id)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (specialTiers.length) {
    return specialTiers.map((tier) => {
      const matchingBase =
        baseTiers.find(
          (base) => base.label.toLowerCase() === tier.label.toLowerCase(),
        ) ??
        baseTiers.find(
          (base) =>
            tier.weight_grams !== null &&
            base.weight_grams === tier.weight_grams,
        );
      return {
        label: tier.label,
        originalPrice: tier.original_price ?? matchingBase?.price ?? 0,
        offerPrice: tier.offer_price,
      };
    });
  }

  if (item.discount_type !== "percentage" && item.discount_type !== "fixed")
    return [];
  if (item.discount_value === null || item.discount_value < 0) return [];

  const discount = (price: number) =>
    item.discount_type === "percentage"
      ? price * (1 - item.discount_value! / 100)
      : price - item.discount_value!;

  const source =
    product.pricing_mode === "tiers" && baseTiers.length
      ? baseTiers.map((tier) => ({ label: tier.label, price: tier.price }))
      : product.pricing_mode === "fixed"
        ? [{ label: "Standard", price: product.price }]
        : [];

  return source
    .map((row) => ({
      label: row.label,
      originalPrice: row.price,
      offerPrice: Math.max(0, discount(row.price)),
    }))
    .filter((row) => row.offerPrice < row.originalPrice);
}

function Countdown({
  endsAt,
  compact = false,
}: {
  endsAt: string | null;
  compact?: boolean;
}) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!endsAt) return null;
  const end = new Date(endsAt).getTime();
  if (!Number.isFinite(end)) return null;
  const remaining = end - now;
  if (now > 0 && remaining <= 0) {
    return (
      <span className="text-[10px] font-semibold tracking-[.12em] text-[#9b7770]">
        OFFER ENDED
      </span>
    );
  }

  const total = Math.max(0, Math.floor(remaining / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const parts =
    days > 0
      ? [
          `${days}D`,
          `${String(hours).padStart(2, "0")}H`,
          `${String(minutes).padStart(2, "0")}M`,
          `${String(seconds).padStart(2, "0")}S`,
        ]
      : [
          `${String(hours).padStart(2, "0")}H`,
          `${String(minutes).padStart(2, "0")}M`,
          `${String(seconds).padStart(2, "0")}S`,
        ];

  return (
    <span
      className={`inline-flex items-center gap-2 ${compact ? "text-[9px]" : "text-[10px]"}`}
    >
      <span className="font-semibold tracking-[.14em] text-[#9a8064]">
        ENDS IN
      </span>
      <span className="font-semibold tabular-nums tracking-[.08em] text-[#6b5148]">
        {parts.join(" : ")}
      </span>
    </span>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6"
      role="presentation"
    >
      <button
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-[#241815]/65 backdrop-blur-sm"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[22px] border border-[#ead9cf] bg-[#fffaf6] shadow-[0_30px_100px_rgba(30,18,14,.35)]"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="sticky top-3 z-20 float-right mr-3 mt-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#e7d6cc] bg-white text-xl text-[#654b45] shadow-sm transition hover:bg-[#f2dfdc]"
        >
          ×
        </button>
        <div className="p-5 pt-14 sm:p-8 sm:pt-12">{children}</div>
      </section>
    </div>
  );
}

function OfferPriceLine({
  rows,
  fallback,
}: {
  rows: PriceRow[];
  fallback: string;
}) {
  const first = rows.find((row) => row.originalPrice > 0) ?? rows[0];
  if (!first)
    return (
      <span className="text-sm font-medium text-[#8d7166]">{fallback}</span>
    );
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
      {first.originalPrice > 0 && (
        <span className="text-xs text-[#9b8980] line-through decoration-[#b58d83] decoration-1">
          {money(first.originalPrice)}
        </span>
      )}
      <strong className="text-[17px] font-semibold tracking-[-.02em] text-[#a66f72]">
        {money(first.offerPrice)}
      </strong>
      {rows.length > 1 && (
        <span className="text-[9px] text-[#9b8980]">from {first.label}</span>
      )}
    </span>
  );
}

export function HomepageOfferSpotlight({
  offers,
  products,
  offerItems,
  offerTiers,
  productTiers,
}: {
  offers: HomeOffer[];
  products: HomeProduct[];
  offerItems: HomeOfferItem[];
  offerTiers: HomeOfferTier[];
  productTiers: HomeProductTier[];
}) {
  const [selectedOffer, setSelectedOffer] = useState<HomeOffer | null>(null);
  const offer = offers[0];
  const relatedItems = offer
    ? offerItems.filter((item) => item.offer_id === offer.id)
    : [];
  const relatedProducts = offer
    ? products.filter((product) =>
        relatedItems.some(
          (item) =>
            item.product_id === product.id ||
            (item.category_id && item.category_id === product.category_id),
        ),
      )
    : [];

  if (!offer) return null;

  return (
    <>
      <section className="relative isolate overflow-hidden px-5 pb-20 pt-8 sm:px-10 sm:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <span className="vl-food-drift absolute left-[5%] top-[25%] text-6xl opacity-[.08]">
            🥐
          </span>
          <span className="vl-food-drift absolute left-[13%] bottom-[12%] text-5xl opacity-[.07] [animation-delay:1.5s]">
            🍓
          </span>
          <span className="vl-food-drift absolute right-[6%] top-[20%] text-6xl opacity-[.08] [animation-delay:2.2s]">
            🧁
          </span>
          <span className="vl-food-drift absolute right-[14%] bottom-[8%] text-5xl opacity-[.07] [animation-delay:.8s]">
            🍰
          </span>
        </div>
        <div className="mx-auto max-w-6xl text-center">
          <p className="vl-kicker mb-3 text-[#a78760]">
            A LITTLE EXTRA DELIGHT
          </p>
          <h2 className="vl-serif mb-8 text-4xl tracking-[-.035em] text-[#604943] sm:text-5xl">
            A special moment for you.
          </h2>
          <button
            type="button"
            onClick={() => setSelectedOffer(offer)}
            className="group mx-auto grid w-full max-w-[1080px] overflow-hidden border border-[#e7d8ce] bg-[#fffdfa] text-left shadow-[0_20px_60px_rgba(83,58,48,.08)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_28px_75px_rgba(83,58,48,.14)] md:grid-cols-[1.18fr_.82fr]"
          >
            <div className="relative min-h-[250px] overflow-hidden bg-[#eadbd5] sm:min-h-[390px]">
              {offer.banner_image_url ? (
                <>
                  <Image
                    src={offer.banner_image_url}
                    alt={offer.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 60vw"
                    className="hidden object-cover transition duration-700 group-hover:scale-[1.025] sm:block"
                  />
                  <Image
                    src={
                      offer.mobile_banner_image_url || offer.banner_image_url
                    }
                    alt={offer.title}
                    fill
                    unoptimized
                    sizes="100vw"
                    className="object-cover transition duration-700 group-hover:scale-[1.025] sm:hidden"
                  />
                </>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="vl-serif text-4xl italic text-[#a77e7d]">
                    A little extra delight
                  </span>
                </div>
              )}
              <span className="absolute left-5 top-5 bg-[#fffaf4]/95 px-4 py-2 text-[8px] font-semibold tracking-[.2em] text-[#80675c]">
                FEATURED OFFER
              </span>
            </div>
            <div className="flex flex-col items-center justify-center px-6 py-9 text-center sm:px-12 sm:py-12">
              <span className="vl-kicker text-[#a17f5a]">
                {offer.campaign_name || "VE’ LORA SPECIAL"}
              </span>
              <h3 className="vl-serif mt-4 text-3xl leading-tight text-[#604943] sm:text-4xl">
                {offer.title}
              </h3>
              {offer.subtitle && (
                <p className="mt-3 text-sm text-[#9a7770]">{offer.subtitle}</p>
              )}
              {offer.description && (
                <p className="mt-4 max-w-md text-sm leading-7 text-[#806b62]">
                  {offer.description}
                </p>
              )}
              <p className="mt-5 text-[10px] tracking-[.08em] text-[#987b68]">
                {offerPeriod(offer)}
              </p>
              <div className="mt-5 border-y border-[#eee2d9] py-3">
                <Countdown endsAt={offer.ends_at} />
              </div>
              <span className="mt-7 inline-flex min-h-11 items-center gap-3 border-b border-[#b99a68] pb-1 text-[9px] font-semibold tracking-[.18em] text-[#795e54] transition group-hover:gap-5">
                DISCOVER THIS OFFER <span className="text-lg">↗</span>
              </span>
            </div>
          </button>
          {offers.length > 1 && (
            <div className="mt-7 text-center">
              <Link
                href="/offers"
                className="text-[9px] font-semibold tracking-[.18em] text-[#795e54] hover:text-[#b27f83]"
              >
                DISCOVER ALL OFFERS ↗
              </Link>
            </div>
          )}
        </div>
      </section>

      {selectedOffer && (
        <Modal
          title={selectedOffer.title}
          onClose={() => setSelectedOffer(null)}
        >
          <div className="mx-auto max-w-3xl">
            <p className="vl-kicker text-[#a78760]">VE’ LORA SPECIAL OFFER</p>
            <h2 className="vl-serif mt-3 text-3xl text-[#604943] sm:text-4xl">
              {selectedOffer.title}
            </h2>
            {selectedOffer.subtitle && (
              <p className="mt-2 text-sm text-[#a27b70]">
                {selectedOffer.subtitle}
              </p>
            )}
            <div className="my-5 h-px w-16 bg-[#b99a68]" />
            {selectedOffer.banner_image_url && (
              <div className="relative mb-6 aspect-[16/7] overflow-hidden bg-[#f0dfda]">
                <Image
                  src={selectedOffer.banner_image_url}
                  alt={selectedOffer.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 700px"
                  className="object-cover"
                />
              </div>
            )}
            {selectedOffer.description && (
              <p className="text-sm leading-7 text-[#806b62]">
                {selectedOffer.description}
              </p>
            )}
            <div className="mt-6 grid gap-3 rounded-xl border border-[#e9d9cf] bg-white p-4 sm:grid-cols-2">
              <div>
                <p className="vl-kicker text-[#a78760]">OFFER PERIOD</p>
                <p className="mt-2 text-sm text-[#604943]">
                  {offerPeriod(selectedOffer)}
                </p>
              </div>
              <div>
                <p className="vl-kicker text-[#a78760]">TIME REMAINING</p>
                <div className="mt-2">
                  <Countdown endsAt={selectedOffer.ends_at} />
                </div>
              </div>
            </div>
            {relatedProducts.length > 0 ? (
              <div className="mt-7">
                <h3 className="vl-serif text-2xl text-[#604943]">
                  Products included
                </h3>
                <div className="mt-4 divide-y divide-[#eee2da] border-y border-[#eee2da]">
                  {relatedProducts.map((product) => {
                    const item =
                      relatedItems.find(
                        (entry) => entry.product_id === product.id,
                      ) ??
                      relatedItems.find(
                        (entry) =>
                          entry.category_id &&
                          entry.category_id === product.category_id,
                      ) ??
                      null;
                    const tiers = productTiers.filter(
                      (tier) => tier.product_id === product.id,
                    );
                    const rows = getOfferPriceRows(
                      product,
                      item,
                      productTiers,
                      offerTiers,
                    );
                    return (
                      <div
                        key={product.id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-[#f1e2dc]">
                          {product.image_url && (
                            <Image
                              src={product.image_url}
                              alt={product.name}
                              fill
                              unoptimized
                              sizes="80px"
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="vl-serif text-lg text-[#604943]">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs text-[#9a7770]">
                            {item
                              ? offerDiscountLabel(item)
                              : "Included in this offer"}
                          </p>
                        </div>
                        <div className="sm:min-w-[210px] sm:text-right">
                          <OfferPriceLine
                            rows={rows}
                            fallback={pricing(product, tiers)}
                          />
                          {rows.length > 1 && (
                            <p className="mt-1 text-[9px] text-[#9b8980]">
                              Multiple sizes available
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-7 rounded-xl border border-[#e9d9cf] bg-white p-4 text-sm leading-6 text-[#806b62]">
                Please contact Ve’ Lora to confirm the products and pricing
                included in this offer.
              </p>
            )}
            {selectedOffer.terms_conditions && (
              <div className="mt-7">
                <h3 className="vl-serif text-xl text-[#604943]">
                  Terms & Conditions
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#806b62]">
                  {selectedOffer.terms_conditions}
                </p>
              </div>
            )}
            <a
              href={whatsappLink(
                `Hello Ve' Lora! I'd like to enquire about the offer: ${selectedOffer.title}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="vl-button mt-8 w-full sm:w-auto"
            >
              ENQUIRE ABOUT THIS OFFER <span>↗</span>
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}

export function HomepageProductShowcase({
  products,
  productTiers,
  offerItems,
  offers,
  offerTiers,
}: {
  products: HomeProduct[];
  productTiers: HomeProductTier[];
  offerItems: HomeOfferItem[];
  offers: HomeOffer[];
  offerTiers: HomeOfferTier[];
}) {
  const [selectedProduct, setSelectedProduct] = useState<HomeProduct | null>(
    null,
  );

  function activeOfferFor(product: HomeProduct) {
    const item =
      offerItems.find((entry) => entry.product_id === product.id) ??
      offerItems.find(
        (entry) =>
          entry.category_id && entry.category_id === product.category_id,
      );
    if (!item) return null;
    const offer = offers.find((entry) => entry.id === item.offer_id);
    return offer ? { item, offer } : null;
  }

  const selectedOffer = selectedProduct
    ? activeOfferFor(selectedProduct)
    : null;
  const selectedTiers = selectedProduct
    ? productTiers.filter((tier) => tier.product_id === selectedProduct.id)
    : [];
  const selectedRows = selectedProduct
    ? getOfferPriceRows(
        selectedProduct,
        selectedOffer?.item ?? null,
        productTiers,
        offerTiers,
      )
    : [];

  return (
    <>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-10">
        {products.map((product, index) => {
          const tiers = productTiers.filter(
            (tier) => tier.product_id === product.id,
          );
          const active = activeOfferFor(product);
          const rows = getOfferPriceRows(
            product,
            active?.item ?? null,
            productTiers,
            offerTiers,
          );
          const mainRow = rows.find((row) => row.originalPrice > 0) ?? rows[0];
          return (
            <article
              key={product.id}
              className={`group min-w-0 ${active ? "relative" : ""}`}
            >
              <button
                type="button"
                onClick={() => setSelectedProduct(product)}
                aria-label={`Quick view ${product.name}`}
                className="block w-full text-left"
              >
                <div className="vl-image-zoom relative mb-5 aspect-[1.08] w-full overflow-hidden bg-[#eadbd5]">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition duration-700 group-hover:scale-[1.035]"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center vl-serif text-4xl italic text-[#a77e7d]">
                      Ve’ Lora
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#35241f]/30 to-transparent" />
                  {product.is_featured && (
                    <span className="absolute left-4 top-4 bg-[#fffaf4]/95 px-3 py-2 text-[8px] font-semibold tracking-[.18em] text-[#80675c]">
                      SIGNATURE PICK
                    </span>
                  )}
                  {active && (
                    <span className="absolute right-4 top-4 border border-white/70 bg-[#77584f]/95 px-3 py-2 text-[8px] font-semibold tracking-[.18em] text-white">
                      SPECIAL OFFER
                    </span>
                  )}
                  <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-[#fffaf4] text-lg text-[#654b45] transition group-hover:rotate-45">
                    ↗
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="vl-serif text-[25px] leading-tight text-[#604943] transition group-hover:text-[#a8797c]">
                      {product.name}
                    </h3>
                    {active && mainRow ? (
                      <div className="mt-2">
                        <OfferPriceLine
                          rows={rows}
                          fallback={pricing(product, tiers)}
                        />
                      </div>
                    ) : (
                      <p className="mt-2 text-sm font-medium text-[#9a7770]">
                        {pricing(product, tiers)}
                      </p>
                    )}
                  </div>
                  <span className="pt-1 text-[9px] tracking-widest text-[#b99a68]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </button>
              {active && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[#e7d8ce] pt-3">
                  <span className="text-[9px] font-semibold tracking-[.13em] text-[#9a8064]">
                    {active.offer.title}
                  </span>
                  <span className="text-[#c3a77f]">·</span>
                  <Countdown endsAt={active.offer.ends_at} compact />
                </div>
              )}
              {!active &&
                product.pricing_mode === "tiers" &&
                tiers.length > 0 && (
                  <p className="mt-2 text-[10px] text-[#9b8980]">
                    {tiers.length} size options available
                  </p>
                )}
              {product.description && (
                <p className="mt-3 line-clamp-2 text-xs leading-6 text-[#8c776c]">
                  {product.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="border-b border-[#b99a68] pb-1 text-[9px] font-semibold tracking-[.16em] text-[#795e54] transition hover:text-[#b27f83]"
                >
                  QUICK VIEW ↗
                </button>
                <a
                  href={whatsappLink(
                    `Hello Ve' Lora! I'd like to enquire about ${product.name}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] font-semibold tracking-[.16em] text-[#795e54] hover:text-[#b27f83]"
                >
                  ORDER ↗
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {selectedProduct && (
        <Modal
          title={selectedProduct.name}
          onClose={() => setSelectedProduct(null)}
        >
          <div className="grid gap-6 sm:grid-cols-[.9fr_1.1fr]">
            <div className="relative aspect-[.88] overflow-hidden bg-[#f0dfda]">
              {selectedProduct.image_url && (
                <Image
                  src={selectedProduct.image_url}
                  alt={selectedProduct.name}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, 360px"
                  className="object-cover"
                />
              )}
            </div>
            <div>
              <p className="vl-kicker text-[#a78760]">VE’ LORA CREATION</p>
              <h2 className="vl-serif mt-3 text-3xl text-[#604943]">
                {selectedProduct.name}
              </h2>
              {selectedOffer && (
                <div className="mt-3 inline-flex border border-[#e4d0b3] bg-[#fbf2e5] px-3 py-2 text-[9px] font-semibold tracking-[.14em] text-[#987343]">
                  CURRENT OFFER · {selectedOffer.offer.title}
                </div>
              )}
              {selectedProduct.description && (
                <p className="mt-4 text-sm leading-7 text-[#806b62]">
                  {selectedProduct.description}
                </p>
              )}
              {selectedOffer && (
                <div className="mt-5 rounded-xl border border-[#e4d0b3] bg-[#fffaf2] p-4">
                  <p className="vl-kicker text-[#987343]">
                    SPECIAL OFFER PRICE
                  </p>
                  {selectedRows.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {selectedRows.map((row, index) => (
                        <div
                          key={`${row.label}-${index}`}
                          className="flex items-baseline justify-between gap-3 border-b border-[#eee2d9] pb-2 last:border-0 last:pb-0"
                        >
                          <span className="text-sm text-[#806b62]">
                            {row.label}
                          </span>
                          <span className="inline-flex items-baseline gap-2">
                            <del className="text-xs text-[#a99890]">
                              {money(row.originalPrice)}
                            </del>
                            <strong className="text-lg text-[#a66f72]">
                              {money(row.offerPrice)}
                            </strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-6 text-[#806b62]">
                      Please contact us to confirm the special price for this
                      item.
                    </p>
                  )}
                  <p className="mt-3 text-xs text-[#8c776c]">
                    {offerPeriod(selectedOffer.offer)}
                  </p>
                  <Countdown endsAt={selectedOffer.offer.ends_at} />
                  <Link
                    href={`/offers/${selectedOffer.offer.slug}`}
                    className="mt-3 inline-block text-[9px] font-semibold tracking-[.15em] text-[#795e54] underline underline-offset-4"
                  >
                    VIEW OFFER DETAILS ↗
                  </Link>
                </div>
              )}
              <div className="mt-6">
                <p className="vl-kicker mb-3 text-[#a78760]">
                  {selectedOffer
                    ? "REGULAR PRICES"
                    : "AVAILABLE SIZES & PRICES"}
                </p>
                {selectedProduct.pricing_mode === "custom" ? (
                  <p className="text-sm text-[#806b62]">Price on Request</p>
                ) : selectedProduct.pricing_mode === "tiers" &&
                  selectedTiers.length > 0 ? (
                  <div className="space-y-2">
                    {selectedTiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="flex items-center justify-between gap-3 border-b border-[#eadbd5] py-2 text-sm"
                      >
                        <span className="text-[#806b62]">{tier.label}</span>
                        <strong className="text-[#604943]">
                          {money(tier.price)}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-[#604943]">
                    {money(selectedProduct.price)}
                  </p>
                )}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={`/products/${selectedProduct.slug}`}
                  className="vl-button"
                >
                  FULL PRODUCT DETAILS ↗
                </Link>
                <a
                  href={whatsappLink(
                    `Hello Ve' Lora! I'd like to order ${selectedProduct.name}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vl-button vl-button-light"
                >
                  ENQUIRE / ORDER
                </a>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
