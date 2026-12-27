import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type OfferItem = {
  id: string;
  offer_id: string;
  product_id: string | null;
  category_id: string | null;
  discount_type: "percentage" | "fixed" | "special_price" | null;
  discount_value: number | null;
};

type OfferTier = {
  offer_item_id: string;
  label: string;
  weight_grams: number | null;
  original_price: number | null;
  offer_price: number;
  sort_order: number;
};

function formatPrice(price: number) {
  return `Rs. ${Number(price).toLocaleString("en-LK")}`;
}

export default async function ProductDetailsPage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product, error } = await supabase
    .from("products")
    .select(
      "id, name, slug, description, price, pricing_mode, image_url, category_id, is_featured",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("is_available", true)
    .maybeSingle();

  if (error || !product) {
    notFound();
  }

  const [{ data: category }, { data: tiersData }] = await Promise.all([
    product.category_id
      ? supabase
          .from("categories")
          .select("name, slug")
          .eq("id", product.category_id)
          .eq("is_active", true)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("product_price_tiers")
      .select("id, label, weight_grams, price, sort_order")
      .eq("product_id", product.id)
      .order("sort_order", { ascending: true }),
  ]);

  if (product.category_id && !category) {
    notFound();
  }

  const tiers = tiersData ?? [];

  // Load currently active published offers.
  const now = new Date().toISOString();

  const { data: activeOffers } = await supabase
    .from("offers")
    .select("id, title, slug, starts_at, ends_at, priority")
    .eq("status", "published")
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false });

  const offerIds = (activeOffers ?? []).map((offer) => offer.id);

  const { data: offerItemsData } = offerIds.length
    ? await supabase
        .from("offer_items")
        .select(
          "id, offer_id, product_id, category_id, discount_type, discount_value",
        )
        .in("offer_id", offerIds)
    : { data: [] as OfferItem[] };

  const offerItems = (offerItemsData ?? []) as OfferItem[];

  // Direct product offers have priority over category offers.
  const directOfferItem = offerItems.find(
    (item) => item.product_id === product.id,
  );

  const categoryOfferItem = offerItems.find(
    (item) =>
      item.category_id !== null && item.category_id === product.category_id,
  );

  const matchingOfferItem = directOfferItem ?? categoryOfferItem;

  const matchingOffer = matchingOfferItem
    ? ((activeOffers ?? []).find(
        (offer) => offer.id === matchingOfferItem.offer_id,
      ) ?? null)
    : null;

  const { data: offerTiersData } = matchingOfferItem
    ? await supabase
        .from("offer_price_tiers")
        .select(
          "offer_item_id, label, weight_grams, original_price, offer_price, sort_order",
        )
        .eq("offer_item_id", matchingOfferItem.id)
        .order("sort_order", { ascending: true })
    : { data: [] as OfferTier[] };

  const offerTiers = (offerTiersData ?? []) as OfferTier[];

  const discountLabel = () => {
    if (!matchingOfferItem) return "";

    const value = Number(matchingOfferItem.discount_value ?? 0);

    if (matchingOfferItem.discount_type === "percentage") {
      return `${value}% OFF`;
    }

    if (matchingOfferItem.discount_type === "fixed") {
      return `${formatPrice(value)} OFF`;
    }

    if (matchingOfferItem.discount_type === "special_price") {
      return `Special Price: ${formatPrice(value)}`;
    }

    return "Special Offer";
  };

  const whatsappMessage = encodeURIComponent(
    `Hello Ve’ Lora! 🌸\n\nI'm interested in ordering:\nProduct: ${product.name}\n\nCould you please provide more details?`,
  );

  const whatsappLink = `https://wa.me/94764470582?text=${whatsappMessage}`;

  const relatedQuery = supabase
    .from("products")
    .select("id, name, slug, price, pricing_mode, image_url")
    .eq("is_active", true)
    .eq("is_available", true)
    .neq("id", product.id)
    .limit(4);

  const { data: relatedProducts } = product.category_id
    ? await relatedQuery
        .eq("category_id", product.category_id)
        .order("is_featured", { ascending: false })
    : await relatedQuery.order("is_featured", { ascending: false });

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf8] text-[#49352f]">
      {/* Breadcrumb */}
      <div className="mx-auto max-w-7xl px-5 pt-7 md:px-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#a58a7d]">
          <Link href="/" className="transition hover:text-[#966c59]">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="transition hover:text-[#966c59]">
            Products
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                href={`/collections/${category.slug}`}
                className="transition hover:text-[#966c59]"
              >
                {category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#765548]">{product.name}</span>
        </div>
      </div>

      {/* Product Details */}
      <section className="relative mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
        <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-[#f1d8d5]/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-[#e9d7bd]/20 blur-3xl" />

        <div className="relative grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Product Image */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] border border-[#ead6ca]/60" />

            <div className="relative aspect-[4/4.4] overflow-hidden rounded-[1.7rem] bg-[#f5e8e2] shadow-[0_20px_60px_rgba(111,75,61,0.10)]">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <p className="font-serif text-5xl text-[#a98474]">
                      Ve’ Lora
                    </p>
                    <p className="mt-3 text-[10px] tracking-[0.35em] text-[#b99a89]">
                      BAKERY & PATISSERIE
                    </p>
                  </div>
                </div>
              )}

              {product.is_featured && (
                <div className="absolute left-5 top-5 rounded-full border border-white/70 bg-white/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#986d58] shadow-sm backdrop-blur">
                  ✧ Featured Selection
                </div>
              )}

              {matchingOffer && (
                <div className="absolute right-5 top-5 rounded-full border border-white/70 bg-[#8b6252]/95 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-white shadow-sm backdrop-blur">
                  ✧ Special Offer
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-center gap-3 text-xs tracking-[0.18em] text-[#b18a77]">
              <span>✧</span>
              <span>MADE WITH LOVE</span>
              <span>✧</span>
            </div>
          </div>

          {/* Product Information */}
          <div className="flex flex-col justify-center py-3 lg:py-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#b18a77]">
              A Little Taste Of Happiness
            </p>

            <h1 className="mt-5 font-serif text-4xl leading-tight text-[#68483e] md:text-5xl lg:text-[3.5rem]">
              {product.name}
            </h1>

            <div className="mt-5 flex items-center gap-3">
              <span className="h-px w-12 bg-[#d5ad91]" />
              <span className="text-lg text-[#c39a7f]">✿</span>
              <span className="h-px w-12 bg-[#d5ad91]" />
            </div>

            {category && (
              <Link
                href={`/collections/${category.slug}`}
                className="mt-6 w-fit rounded-full border border-[#e8d4c9] bg-[#fff4f0] px-4 py-2 text-xs tracking-wide text-[#9b7463] transition hover:bg-[#f9e8e2]"
              >
                {category.name}
              </Link>
            )}

            {product.description && (
              <div className="mt-7">
                <h2 className="font-serif text-xl text-[#765548]">
                  Made to Delight
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-8 text-[#92796e]">
                  {product.description}
                </p>
              </div>
            )}

            {/* Regular Product Pricing */}
            <div className="mt-8 rounded-2xl border border-[#eadbd3] bg-gradient-to-br from-white to-[#fff4ef] p-6 shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#ae8977]">
                {product.pricing_mode === "tiers"
                  ? "Available Options"
                  : "Our Price"}
              </p>

              {product.pricing_mode === "custom" ? (
                <div className="mt-3">
                  <p className="font-serif text-2xl text-[#8b6252]">
                    Price on Request
                  </p>
                  <p className="mt-2 text-xs leading-6 text-[#a18a7e]">
                    Contact us for a personalised quotation and ordering
                    details.
                  </p>
                </div>
              ) : product.pricing_mode === "tiers" ? (
                tiers.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {tiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-[#f0e2da] bg-white/80 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#765548]">
                            {tier.label}
                          </p>
                          {tier.weight_grams && (
                            <p className="mt-1 text-xs text-[#a58a7d]">
                              {tier.weight_grams >= 1000
                                ? `${tier.weight_grams / 1000} kg`
                                : `${tier.weight_grams} g`}
                            </p>
                          )}
                        </div>
                        <p className="font-serif text-lg text-[#8b6252]">
                          {formatPrice(Number(tier.price))}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 font-serif text-xl text-[#8b6252]">
                    Price on Request
                  </p>
                )
              ) : (
                <p className="mt-3 font-serif text-3xl text-[#8b6252]">
                  {formatPrice(Number(product.price))}
                </p>
              )}
            </div>

            {/* Current Special Offer */}
            {matchingOffer && matchingOfferItem && (
              <div className="mt-5 rounded-2xl border border-[#e8d5b9] bg-gradient-to-br from-[#fffaf2] to-[#fff3e7] p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#987343]">
                    ✧ Current Special Offer
                  </p>

                  <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-semibold text-green-700">
                    Active
                  </span>
                </div>

                <h2 className="mt-3 font-serif text-2xl text-[#68483e]">
                  {matchingOffer.title}
                </h2>

                <p className="mt-2 text-xs font-semibold text-[#987343]">
                  {discountLabel()}
                </p>

                {offerTiers.length > 0 ? (
                  <div className="mt-5 space-y-3">
                    {offerTiers.map((tier, index) => (
                      <div
                        key={`${tier.offer_item_id}-${index}`}
                        className="flex items-center justify-between gap-4 rounded-xl border border-[#f0e2da] bg-white/90 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#765548]">
                            {tier.label || "Option"}
                          </p>

                          {tier.weight_grams && (
                            <p className="mt-1 text-xs text-[#a58a7d]">
                              {tier.weight_grams >= 1000
                                ? `${tier.weight_grams / 1000} kg`
                                : `${tier.weight_grams} g`}
                            </p>
                          )}
                        </div>

                        <div className="text-right">
                          {tier.original_price !== null && (
                            <p className="text-xs text-[#a58a7d] line-through">
                              {formatPrice(Number(tier.original_price))}
                            </p>
                          )}

                          <p className="font-serif text-xl font-semibold text-[#8b6252]">
                            {formatPrice(Number(tier.offer_price))}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-7 text-[#92796e]">
                    {matchingOfferItem.discount_type === "special_price"
                      ? `Special price: ${formatPrice(Number(matchingOfferItem.discount_value ?? 0))}`
                      : discountLabel()}
                  </p>
                )}

                <Link
                  href={`/offers/${matchingOffer.slug}`}
                  className="mt-5 inline-flex items-center gap-2 border-b border-[#b99a68] pb-1 text-[10px] font-semibold tracking-[0.15em] text-[#795e54] transition hover:text-[#b27f83]"
                >
                  VIEW OFFER DETAILS <span>↗</span>
                </Link>
              </div>
            )}

            {/* WhatsApp Order */}
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 flex items-center justify-center gap-3 rounded-full bg-[#8b6252] px-8 py-4 text-sm font-semibold tracking-wide text-white shadow-[0_10px_25px_rgba(139,98,82,0.20)] transition duration-300 hover:-translate-y-1 hover:bg-[#704c40] hover:shadow-lg"
            >
              <span className="text-lg">♡</span>
              Enquire & Order on WhatsApp
              <span>→</span>
            </a>

            <p className="mt-4 text-center text-[11px] tracking-wide text-[#ad9487]">
              ✧ A World of Taste & Delight. ✧
            </p>
          </div>
        </div>
      </section>

      {/* Brand Message */}
      <section className="relative overflow-hidden border-y border-[#eadbd3] bg-gradient-to-r from-[#f9e9e5] via-[#fff5f0] to-[#f9e9e5] px-5 py-14 text-center">
        <div className="pointer-events-none absolute left-8 top-4 font-serif text-7xl text-[#d9b9a8]/30">
          ❀
        </div>
        <div className="pointer-events-none absolute bottom-0 right-8 font-serif text-7xl text-[#d9b9a8]/30">
          ✿
        </div>

        <p className="relative font-serif text-2xl text-[#765548] md:text-3xl">
          Every Little Bite, A Moment of Joy
        </p>
        <p className="relative mt-3 text-xs tracking-[0.2em] text-[#a38678]">
          VE’ LORA · BAKERY & PATISSERIE
        </p>
      </section>

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
          <div className="mb-9 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#b18a77]">
              A Few More Delights
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#68483e] md:text-4xl">
              You May Also Love
            </h2>
            <p className="mt-3 text-sm text-[#a18a7e]">
              Discover more little moments of sweetness.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {relatedProducts.map((item) => {
              const itemPrice =
                item.pricing_mode === "custom"
                  ? "Price on Request"
                  : item.pricing_mode === "tiers"
                    ? "View Options"
                    : formatPrice(Number(item.price));

              return (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="group overflow-hidden rounded-2xl border border-[#eadbd3] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative aspect-square overflow-hidden bg-[#f5e8e2]">
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="font-serif text-xl text-[#b18a77]">
                          Ve’ Lora
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-serif text-lg text-[#765548]">
                      {item.name}
                    </h3>
                    <p className="mt-2 text-xs font-medium text-[#a47b66]">
                      {itemPrice}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <div className="pb-12 text-center">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-full border border-[#d9bcae] px-7 py-3 text-xs font-semibold tracking-wide text-[#8b6252] transition hover:bg-[#f9e9e5]"
        >
          ← Explore All Products
        </Link>
      </div>
    </main>
  );
}
