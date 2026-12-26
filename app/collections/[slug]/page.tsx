import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OfferCountdown from "@/app/components/offer-countdown";

type Props = {
  params: Promise<{ slug: string }>;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  pricing_mode: "fixed" | "tiers" | "custom";
  image_url: string | null;
  is_featured: boolean;
};

type ProductTier = {
  id: string;
  product_id: string;
  label: string;
  price: number;
  sort_order: number;
};

type ActiveOffer = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  offer_type: string;
  starts_at: string | null;
  ends_at: string | null;
  priority: number;
  terms_conditions: string | null;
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

const whatsapp = "94764470582";

function money(value: number) {
  return `Rs. ${new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function ProductPrice({
  product,
  tiers,
}: {
  product: Product;
  tiers: ProductTier[];
}) {
  if (product.pricing_mode === "custom") {
    return <span>Price on Request</span>;
  }

  if (product.pricing_mode === "tiers") {
    const lowest = tiers.length
      ? Math.min(...tiers.map((tier) => tier.price))
      : product.price;

    return <span>From {money(lowest)}</span>;
  }

  return <span>{money(product.price)}</span>;
}

export default async function CollectionDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (categoryError || !category) {
    notFound();
  }

  const { data: productRows, error: productsError } = await supabase
    .from("products")
    .select(
      "id, name, slug, description, price, pricing_mode, image_url, is_featured",
    )
    .eq("category_id", category.id)
    .eq("is_active", true)
    .eq("is_available", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  const products = (productRows ?? []) as Product[];
  const productIds = products.map((product) => product.id);

  let tiers: ProductTier[] = [];

  if (productIds.length > 0) {
    const { data: tierRows } = await supabase
      .from("product_price_tiers")
      .select("id, product_id, label, price, sort_order")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    tiers = (tierRows ?? []) as ProductTier[];
  }

  // Match the homepage offer rules: published offers within their scheduled period.
  const now = new Date().toISOString();
  const { data: offerRows } = await supabase
    .from("offers")
    .select(
      "id, title, slug, subtitle, description, offer_type, starts_at, ends_at, priority, terms_conditions",
    )
    .eq("status", "published")
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false });

  const activeOffers = (offerRows ?? []) as ActiveOffer[];
  const activeOfferIds = activeOffers.map((offer) => offer.id);

  let offerItems: OfferItem[] = [];
  if (activeOfferIds.length > 0) {
    const { data: itemRows } = await supabase
      .from("offer_items")
      .select(
        "id, offer_id, product_id, category_id, discount_type, discount_value",
      )
      .in("offer_id", activeOfferIds);
    offerItems = (itemRows ?? []) as OfferItem[];
  }

  let offerTiers: OfferTier[] = [];
  const offerItemIds = offerItems.map((item) => item.id);
  if (offerItemIds.length > 0) {
    const { data: offerTierRows } = await supabase
      .from("offer_price_tiers")
      .select(
        "offer_item_id, label, weight_grams, original_price, offer_price, sort_order",
      )
      .in("offer_item_id", offerItemIds)
      .order("sort_order", { ascending: true });
    offerTiers = (offerTierRows ?? []) as OfferTier[];
  }

  const categoryOfferItems = offerItems.filter(
    (item) => item.category_id === category.id,
  );
  const categoryOffer = activeOffers.find((offer) =>
    categoryOfferItems.some((item) => item.offer_id === offer.id),
  );

  function tiersFor(productId: string) {
    return tiers.filter((tier) => tier.product_id === productId);
  }

  function offerFor(product: Product) {
    const item =
      offerItems.find((entry) => entry.product_id === product.id) ??
      offerItems.find((entry) => entry.category_id === category!.id);

    if (!item) return null;

    const offer = activeOffers.find((entry) => entry.id === item.offer_id);
    if (!offer) return null;

    return {
      item,
      offer,
      prices: offerTiers.filter((tier) => tier.offer_item_id === item.id),
    };
  }
  function discountedPrice(original: number, item: OfferItem) {
    if (item.discount_type === "percentage" && item.discount_value !== null) {
      return Math.max(0, original - (original * item.discount_value) / 100);
    }
    if (item.discount_type === "fixed" && item.discount_value !== null) {
      return Math.max(0, original - item.discount_value);
    }
    return null;
  }

  return (
    <main className="min-h-screen bg-[#fffaf7] text-[#493b37]">
      {/* BREADCRUMB */}
      <div className="mx-auto max-w-7xl px-5 pt-7 sm:px-8">
        <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-wider text-[#a98279]">
          <Link href="/" className="hover:text-[#795d58]">
            HOME
          </Link>
          <span>/</span>
          <Link href="/collections" className="hover:text-[#795d58]">
            COLLECTIONS
          </Link>
          <span>/</span>
          <span className="text-[#795d58]">{category.name}</span>
        </div>
      </div>

      {/* COLLECTION HERO */}
      <section className="px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="mb-4 text-[10px] tracking-[0.3em] text-[#b49470]">
              DISCOVER VE&apos; LORA
            </p>

            <h1 className="font-serif text-5xl leading-tight text-[#795d58] sm:text-6xl">
              {category.name}
            </h1>

            <div className="my-6 h-px w-20 bg-[#c6a46a]" />

            <p className="max-w-xl text-sm leading-8 text-[#927c73]">
              {category.description ||
                `Explore our ${category.name.toLowerCase()} collection, thoughtfully created to bring a little more delight to your special moments.`}
            </p>

            {categoryOffer && (
              <div className="mt-7 max-w-xl border-l-2 border-[#b99a68] bg-[#f8eee8] px-5 py-4">
                <p className="text-[9px] font-semibold tracking-[0.2em] text-[#a17b4f]">
                  SPECIAL OFFER FOR THIS COLLECTION
                </p>
                <p className="mt-2 font-serif text-2xl text-[#795d58]">
                  {categoryOffer.title}
                </p>
                {categoryOffer.subtitle && (
                  <p className="mt-1 text-xs text-[#927c73]">
                    {categoryOffer.subtitle}
                  </p>
                )}
                {categoryOffer.ends_at && (
                  <div className="mt-3">
                    <OfferCountdown endsAt={categoryOffer.ends_at} compact />
                  </div>
                )}
                <Link
                  href={`/offers/${categoryOffer.slug}`}
                  className="mt-3 inline-block text-[9px] font-semibold tracking-[0.16em] text-[#806b62] underline underline-offset-4"
                >
                  VIEW OFFER DETAILS ↗
                </Link>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <span className="rounded-full border border-[#eadbd5] bg-white px-5 py-3 text-[10px] tracking-wider text-[#927c73]">
                {products.length} AVAILABLE PRODUCTS
              </span>

              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                  `Hello Ve' Lora! I'd like to enquire about your ${category.name} collection.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#806b62] px-6 py-3 text-[10px] tracking-widest text-white transition hover:bg-[#c6a46a]"
              >
                ENQUIRE NOW
              </a>
            </div>
          </div>

          <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] bg-[#f5e5e3] shadow-lg">
            {category.image_url ? (
              <Image
                src={category.image_url}
                alt={category.name}
                fill
                priority
                unoptimized
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Image
                  src="/images/Removal-397.png"
                  alt="Ve' Lora"
                  width={150}
                  height={150}
                  className="h-32 w-32 object-contain opacity-60"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="bg-[#fffaf2] px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="mb-3 text-[10px] tracking-[0.3em] text-[#b49470]">
                MADE WITH LOVE
              </p>
              <h2 className="font-serif text-3xl text-[#795d58] sm:text-4xl">
                Explore Our Creations
              </h2>
            </div>
            <Link
              href="/products"
              className="hidden text-[10px] tracking-widest text-[#a98279] hover:text-[#c6a46a] sm:block"
            >
              ALL PRODUCTS →
            </Link>
          </div>

          {productsError ? (
            <div className="rounded-2xl border border-[#eadbd5] bg-white p-10 text-center">
              <p className="text-sm text-[#927c73]">
                Our products are temporarily unavailable. Please contact us on
                WhatsApp.
              </p>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-[#eadbd5] bg-white px-6 py-16 text-center">
              <h3 className="font-serif text-3xl text-[#795d58]">
                New delights are coming soon.
              </h3>
              <p className="mt-4 text-sm text-[#927c73]">
                We are preparing more creations for this collection.
              </p>
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-block rounded-full bg-[#806b62] px-6 py-3 text-[10px] tracking-widest text-white"
              >
                CONTACT VE&apos; LORA
              </a>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => {
                const productTiers = tiersFor(product.id);
                const activeDeal = offerFor(product);
                const specialTier = (tier: ProductTier) =>
                  activeDeal?.prices.find(
                    (price) =>
                      price.label.toLowerCase() === tier.label.toLowerCase(),
                  );
                const fixedOfferPrice =
                  activeDeal && product.pricing_mode === "fixed"
                    ? (activeDeal.prices[0]?.offer_price ??
                      discountedPrice(product.price, activeDeal.item))
                    : null;

                return (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-[#eadbd5] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link href={`/products/${product.slug}`} className="block">
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#f5e5e3]">
                        {product.image_url ? (
                          <Image
                            src={product.image_url}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Image
                              src="/images/Removal-397.png"
                              alt="Ve' Lora"
                              width={90}
                              height={90}
                              className="h-20 w-20 object-contain opacity-50"
                            />
                          </div>
                        )}

                        {product.is_featured && (
                          <span className="absolute left-4 top-4 rounded-full bg-[#fffaf2]/95 px-3 py-2 text-[9px] tracking-widest text-[#927c73]">
                            FEATURED
                          </span>
                        )}
                        {activeDeal && (
                          <span className="absolute right-4 top-4 rounded-full bg-[#77584f] px-3 py-2 text-[8px] font-semibold tracking-[0.16em] text-white shadow-md">
                            SPECIAL OFFER
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <h3 className="font-serif text-2xl text-[#795d58] transition group-hover:text-[#bd9295]">
                          {product.name}
                        </h3>

                        {product.description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-6 text-[#927c73]">
                            {product.description}
                          </p>
                        )}

                        {activeDeal ? (
                          <div className="mt-4 rounded-xl border border-[#ead9c8] bg-[#fffaf4] p-4">
                            <p className="text-[8px] font-semibold tracking-[0.18em] text-[#a17b4f]">
                              {activeDeal.offer.title}
                            </p>
                            {product.pricing_mode === "custom" ? (
                              <p className="mt-2 text-sm font-semibold text-[#795d58]">
                                Price on Request
                              </p>
                            ) : product.pricing_mode === "tiers" &&
                              productTiers.length > 0 ? (
                              <div className="mt-3 space-y-2">
                                {productTiers.map((tier) => {
                                  const explicit = specialTier(tier);
                                  const sale =
                                    explicit?.offer_price ??
                                    discountedPrice(
                                      tier.price,
                                      activeDeal.item,
                                    );
                                  return (
                                    <div
                                      key={tier.id}
                                      className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efe3d9] pb-2 last:border-0 last:pb-0"
                                    >
                                      <span className="text-xs text-[#927c73]">
                                        {tier.label}
                                      </span>
                                      <span className="flex items-center gap-2">
                                        {sale !== null && sale !== undefined ? (
                                          <>
                                            <span className="text-[11px] text-[#a58f84] line-through">
                                              {money(tier.price)}
                                            </span>
                                            <strong className="text-sm text-[#9b6267]">
                                              {money(sale)}
                                            </strong>
                                          </>
                                        ) : (
                                          <strong className="text-sm text-[#795d58]">
                                            {money(tier.price)}
                                          </strong>
                                        )}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : fixedOfferPrice !== null ? (
                              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                                <span className="text-xs text-[#a58f84] line-through">
                                  {money(product.price)}
                                </span>
                                <strong className="font-serif text-2xl text-[#9b6267]">
                                  {money(fixedOfferPrice)}
                                </strong>
                              </div>
                            ) : (
                              <p className="mt-2 text-sm font-semibold text-[#795d58]">
                                {money(product.price)}
                              </p>
                            )}
                            {activeDeal.offer.ends_at && (
                              <div className="mt-3 border-t border-[#efe3d9] pt-3">
                                <OfferCountdown
                                  endsAt={activeDeal.offer.ends_at}
                                  compact
                                />
                              </div>
                            )}
                            <span className="mt-3 inline-block text-[8px] font-semibold tracking-[0.16em] text-[#806b62]">
                              OFFER DETAILS AVAILABLE ON PRODUCT PAGE ↗
                            </span>
                          </div>
                        ) : (
                          <>
                            <p className="mt-4 text-sm font-semibold text-[#a98279]">
                              <ProductPrice
                                product={product}
                                tiers={productTiers}
                              />
                            </p>
                            {product.pricing_mode === "tiers" &&
                              productTiers.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {productTiers.map((tier) => (
                                    <span
                                      key={tier.id}
                                      className="rounded-full border border-[#eadbd5] bg-[#fffaf7] px-3 py-1.5 text-[10px] text-[#927c73]"
                                    >
                                      {tier.label}: {money(tier.price)}
                                    </span>
                                  ))}
                                </div>
                              )}
                          </>
                        )}

                        <p className="mt-5 border-t border-[#f0e5df] pt-4 text-[9px] tracking-widest text-[#a98279]">
                          VIEW PRODUCT DETAILS →
                        </p>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
