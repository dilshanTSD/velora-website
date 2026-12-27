import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Offer = {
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
  id: string;
  offer_item_id: string;
  label: string;
  weight_grams: number | null;
  original_price: number | null;
  offer_price: number;
  sort_order: number;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  pricing_mode: "fixed" | "tiers" | "custom";
  image_url: string | null;
  category_id: string | null;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
};

function money(value: number) {
  return `Rs. ${Number(value).toLocaleString("en-LK", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string | null) {
  if (!value) return null;

  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function getDiscountLabel(item: OfferItem) {
  if (item.discount_value === null) return null;

  if (item.discount_type === "percentage") {
    return `${item.discount_value}% OFF`;
  }

  if (item.discount_type === "fixed") {
    return `${money(item.discount_value)} OFF`;
  }

  if (item.discount_type === "special_price") {
    return "SPECIAL PRICE";
  }

  return null;
}

function getWhatsAppLink(productName: string, offerTitle: string) {
  const message = `Hello Ve' Lora! 🌸

I'm interested in your offer: ${offerTitle}

Product: ${productName}

Please share more details and help me place an order.`;

  return `https://wa.me/94764470582?text=${encodeURIComponent(message)}`;
}

export default async function OfferDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  // LOAD PUBLISHED OFFER
  // Keep expired offers available for the custom expiry experience.
  const { data: offerData, error: offerError } = await supabase
    .from("offers")
    .select(
      "id, title, slug, subtitle, description, campaign_name, offer_type, starts_at, ends_at, banner_image_url, mobile_banner_image_url, terms_conditions",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (offerError || !offerData) {
    notFound();
  }

  const offer = offerData as Offer;
  const currentTime = Date.now();

  // CHECK OFFER SCHEDULE
  const isExpired =
    offer.ends_at !== null && new Date(offer.ends_at).getTime() < currentTime;

  const hasNotStarted =
    offer.starts_at !== null &&
    new Date(offer.starts_at).getTime() > currentTime;

  // Keep scheduled offers hidden until their starting date.
  if (hasNotStarted) {
    notFound();
  }

  // EXPIRED OFFER EXPERIENCE
  if (isExpired) {
    return (
      <main className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-[#fffaf7] px-5 py-20 text-[#493b37]">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#f2dedd]/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-[#ead9c4]/40 blur-3xl" />

        <div className="relative mx-auto w-full max-w-2xl text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#eadbd5] bg-white shadow-[0_10px_35px_rgba(121,93,88,0.08)]">
            <span className="font-serif text-5xl text-[#bd9295]">✧</span>
          </div>

          <p className="mt-9 text-[9px] tracking-[0.4em] text-[#b49470]">
            A LITTLE NOTE FROM VE&apos; LORA
          </p>

          <h1 className="mt-5 font-serif text-4xl leading-tight text-[#795d58] sm:text-6xl">
            This Sweet Deal
            <span className="mt-2 block italic text-[#b18475]">
              Has Come to an End!
            </span>
          </h1>

          <div className="gold-divider my-8" />

          <p className="mx-auto max-w-lg text-sm leading-8 text-[#927c73] sm:text-base">
            Our special offer, <strong>{offer.title}</strong>, has ended. But
            don&apos;t worry — there are always more delightful treats and sweet
            surprises waiting for you at Ve&apos; Lora!
          </p>

          <p className="mt-5 font-serif text-lg italic text-[#a98279]">
            Every moment deserves a little sweetness.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href="/offers"
              className="inline-flex items-center justify-center rounded-full bg-[#806b62] px-8 py-4 text-[10px] tracking-[0.18em] text-white shadow-md transition duration-300 hover:-translate-y-1 hover:bg-[#c6a46a]"
            >
              EXPLORE CURRENT OFFERS →
            </Link>

            <Link
              href="/products"
              className="inline-flex items-center justify-center rounded-full border border-[#d9c2b8] bg-white px-8 py-4 text-[10px] tracking-[0.18em] text-[#795d58] transition duration-300 hover:-translate-y-1 hover:bg-[#f8eeeb]"
            >
              DISCOVER OUR TREATS
            </Link>
          </div>

          <Link
            href="/"
            className="mt-9 inline-block text-[10px] tracking-widest text-[#a98279] transition hover:text-[#795d58]"
          >
            ← BACK TO HOME
          </Link>

          <p className="mt-8 font-serif text-lg italic text-[#a98279]">
            A World of Taste & Delight.
          </p>
        </div>
      </main>
    );
  }

  // LOAD OFFER ITEMS
  const { data: itemRows, error: itemError } = await supabase
    .from("offer_items")
    .select(
      "id, offer_id, product_id, category_id, discount_type, discount_value",
    )
    .eq("offer_id", offer.id);

  if (itemError) {
    console.error("Offer items loading error:", itemError.message);
  }

  const items = (itemRows ?? []) as OfferItem[];
  const itemIds = items.map((item) => item.id);

  // LOAD OFFER PRICE TIERS
  const { data: tierRows } = itemIds.length
    ? await supabase
        .from("offer_price_tiers")
        .select(
          "id, offer_item_id, label, weight_grams, original_price, offer_price, sort_order",
        )
        .in("offer_item_id", itemIds)
        .order("sort_order", { ascending: true })
    : { data: [] as OfferTier[] };

  const tiers = (tierRows ?? []) as OfferTier[];

  const tiersByItem = new Map<string, OfferTier[]>();

  for (const tier of tiers) {
    const current = tiersByItem.get(tier.offer_item_id) ?? [];
    current.push(tier);
    tiersByItem.set(tier.offer_item_id, current);
  }

  // LOAD PRODUCTS AND CATEGORIES
  const productIds = [
    ...new Set(
      items
        .map((item) => item.product_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const categoryIds = [
    ...new Set(
      items
        .map((item) => item.category_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [{ data: directProducts }, { data: categories }] = await Promise.all([
    productIds.length
      ? supabase
          .from("products")
          .select(
            "id, name, slug, description, price, pricing_mode, image_url, category_id",
          )
          .in("id", productIds)
          .eq("is_active", true)
          .eq("is_available", true)
      : Promise.resolve({ data: [] as Product[] }),

    categoryIds.length
      ? supabase
          .from("categories")
          .select("id, name, slug, description, image_url")
          .in("id", categoryIds)
          .eq("is_active", true)
      : Promise.resolve({ data: [] as Category[] }),
  ]);

  const activeCategories = (categories ?? []) as Category[];

  const activeCategoryIds = activeCategories.map((category) => category.id);

  // Products directly selected OR included through an offer category.
  const categoryProductsResult = activeCategoryIds.length
    ? await supabase
        .from("products")
        .select(
          "id, name, slug, description, price, pricing_mode, image_url, category_id",
        )
        .in("category_id", activeCategoryIds)
        .eq("is_active", true)
        .eq("is_available", true)
    : { data: [] as Product[] };

  const allProducts = [
    ...((directProducts ?? []) as Product[]),
    ...((categoryProductsResult.data ?? []) as Product[]),
  ];

  const uniqueProducts = Array.from(
    new Map(allProducts.map((product) => [product.id, product])).values(),
  );

  const directProductMap = new Map(
    items
      .filter((item) => item.product_id)
      .map((item) => [item.product_id!, item]),
  );

  const categoryItemMap = new Map(
    items
      .filter((item) => item.category_id)
      .map((item) => [item.category_id!, item]),
  );

  const productItemMap = new Map<string, OfferItem>();

  for (const product of uniqueProducts) {
    const matchingItem =
      directProductMap.get(product.id) ??
      (product.category_id
        ? categoryItemMap.get(product.category_id)
        : undefined);

    if (matchingItem) {
      productItemMap.set(product.id, matchingItem);
    }
  }

  const includedProducts = uniqueProducts.filter((product) =>
    productItemMap.has(product.id),
  );

  const whatsappOfferLink = getWhatsAppLink("General enquiry", offer.title);

  const offerPeriod =
    offer.starts_at || offer.ends_at
      ? `${formatDate(offer.starts_at) ?? "Available now"} – ${formatDate(offer.ends_at) ?? "Until further notice"}`
      : "Available for a limited time";

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf7] text-[#493b37]">
      {/* BREADCRUMB */}
      <div className="mx-auto max-w-7xl px-5 pt-7 sm:px-8">
        <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-wider text-[#a98279]">
          <Link href="/" className="hover:text-[#795d58]">
            HOME
          </Link>
          <span>/</span>
          <Link href="/offers" className="hover:text-[#795d58]">
            OFFERS
          </Link>
          <span>/</span>
          <span className="max-w-[200px] truncate text-[#795d58]">
            {offer.title}
          </span>
        </div>
      </div>

      {/* OFFER HERO */}
      <section className="px-5 pb-14 pt-10 sm:px-8 sm:pt-14">
        <div className="mx-auto max-w-6xl">
          {(offer.banner_image_url || offer.mobile_banner_image_url) && (
            <div className="relative overflow-hidden rounded-[25px] border border-[#eadbd5] bg-gradient-to-br from-[#f8eeeb] to-[#f0e0d8] p-3 shadow-[0_15px_50px_rgba(73,59,55,0.09)] sm:p-7">
              <div className="mx-auto max-w-[650px] overflow-hidden rounded-xl border-4 border-white bg-white shadow-lg">
                {offer.mobile_banner_image_url && (
                  <div
                    className={offer.banner_image_url ? "md:hidden" : "block"}
                  >
                    <Image
                      src={offer.mobile_banner_image_url}
                      alt={`${offer.title} mobile banner`}
                      width={900}
                      height={1200}
                      unoptimized
                      className="h-auto w-full object-contain"
                      priority
                    />
                  </div>
                )}

                {offer.banner_image_url && (
                  <div
                    className={
                      offer.mobile_banner_image_url
                        ? "hidden md:block"
                        : "block"
                    }
                  >
                    <Image
                      src={offer.banner_image_url}
                      alt={`${offer.title} banner`}
                      width={1400}
                      height={900}
                      unoptimized
                      className="h-auto w-full object-contain"
                      priority
                    />
                  </div>
                )}
              </div>

              <p className="mt-5 text-center text-[8px] tracking-[0.3em] text-[#a98279]">
                ✧ VE&apos; LORA SPECIAL COLLECTION ✧
              </p>
            </div>
          )}

          <div className="mx-auto mt-12 max-w-4xl text-center">
            {offer.campaign_name && (
              <p className="text-[9px] tracking-[0.35em] text-[#b49470]">
                {offer.campaign_name}
              </p>
            )}

            <h1 className="mt-4 font-serif text-4xl leading-tight text-[#795d58] sm:text-5xl md:text-6xl">
              {offer.title}
            </h1>

            {offer.subtitle && (
              <p className="mt-5 font-serif text-xl italic text-[#b18475] sm:text-2xl">
                {offer.subtitle}
              </p>
            )}

            <div className="gold-divider my-7" />

            {offer.description && (
              <p className="mx-auto max-w-3xl whitespace-pre-line text-sm leading-8 text-[#927c73] sm:text-base">
                {offer.description}
              </p>
            )}

            <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#eadbd5] bg-white px-5 py-3 text-[10px] tracking-wide text-[#927c73] shadow-sm">
              <span className="text-[#c6a46a]">✧</span>
              {offerPeriod}
            </div>
          </div>
        </div>
      </section>

      {/* INCLUDED CATEGORIES */}
      {activeCategories.length > 0 && (
        <section className="border-y border-[#eadbd5] bg-[#f8eeeb]/65 px-5 py-14 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-9 text-center">
              <p className="text-[9px] tracking-[0.3em] text-[#b49470]">
                EXPLORE WHAT&apos;S INCLUDED
              </p>

              <h2 className="mt-3 font-serif text-3xl text-[#795d58] sm:text-4xl">
                Featured Collections
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {activeCategories.map((category) => (
                <Link
                  key={category.id}
                  href={`/collections/${category.slug}`}
                  className="group flex items-center gap-5 rounded-2xl border border-[#eadbd5] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f5e5e3]">
                    {category.image_url ? (
                      <Image
                        src={category.image_url}
                        alt={category.name}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-cover transition duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-serif text-2xl text-[#bd9295]">
                        ✿
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-xl text-[#795d58]">
                      {category.name}
                    </h3>
                    <p className="mt-2 text-[9px] tracking-widest text-[#a98279]">
                      EXPLORE COLLECTION →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* OFFER PRODUCTS */}
      <section className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-[9px] tracking-[0.35em] text-[#b49470]">
              SPECIALLY SELECTED FOR YOU
            </p>

            <h2 className="mt-4 font-serif text-3xl text-[#795d58] sm:text-5xl">
              Products in This Offer
            </h2>

            <div className="gold-divider my-6" />

            <p className="mx-auto max-w-xl text-sm leading-7 text-[#927c73]">
              Discover the products included in this special promotion and
              explore their available offer prices.
            </p>
          </div>

          {includedProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#eadbd5] bg-white px-6 py-14 text-center">
              <p className="font-serif text-2xl text-[#795d58]">
                Offer details are being prepared.
              </p>
              <p className="mt-3 text-sm text-[#927c73]">
                Please contact us for information about this promotion.
              </p>
            </div>
          ) : (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {includedProducts.map((product) => {
                const item = productItemMap.get(product.id)!;
                const productTiers = tiersByItem.get(item.id) ?? [];
                const discountLabel = getDiscountLabel(item);

                return (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-[22px] border border-[#eadbd5] bg-white shadow-[0_5px_25px_rgba(121,93,88,0.05)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_18px_45px_rgba(121,93,88,0.13)]"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block aspect-[4/3] overflow-hidden bg-[#f5e5e3]"
                    >
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-serif text-4xl text-[#bd9295]">
                          ✿
                        </div>
                      )}

                      {discountLabel && (
                        <span className="absolute left-4 top-4 rounded-full bg-[#805f5b] px-4 py-2 text-[9px] tracking-widest text-white shadow-md">
                          {discountLabel}
                        </span>
                      )}
                    </Link>

                    <div className="p-5 sm:p-6">
                      <Link href={`/products/${product.slug}`}>
                        <h3 className="font-serif text-2xl text-[#795d58] transition group-hover:text-[#bd9295]">
                          {product.name}
                        </h3>
                      </Link>

                      {product.description && (
                        <p className="mt-3 line-clamp-3 text-xs leading-6 text-[#927c73]">
                          {product.description}
                        </p>
                      )}

                      {/* OFFER PRICING */}
                      {productTiers.length > 0 ? (
                        <div className="mt-5 overflow-hidden rounded-xl border border-[#eadbd5]">
                          <div className="bg-[#f8eeeb] px-4 py-3">
                            <p className="text-[9px] tracking-widest text-[#9b796c]">
                              SPECIAL OFFER PRICES
                            </p>
                          </div>

                          {productTiers.map((tier) => (
                            <div
                              key={tier.id}
                              className="flex items-center justify-between gap-3 border-t border-[#f0e5df] px-4 py-3"
                            >
                              <div>
                                <p className="text-xs text-[#795d58]">
                                  {tier.label}
                                </p>
                                {tier.original_price !== null && (
                                  <p className="text-[10px] text-[#a9948a] line-through">
                                    {money(tier.original_price)}
                                  </p>
                                )}
                              </div>

                              <p className="font-serif text-lg text-[#9a7668]">
                                {money(tier.offer_price)}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : product.pricing_mode === "custom" ? (
                        <p className="mt-5 font-serif text-lg text-[#9a7668]">
                          Price on Request
                        </p>
                      ) : (
                        <div className="mt-5 rounded-xl border border-[#eadbd5] bg-[#fffaf7] px-4 py-3">
                          <p className="text-[9px] tracking-widest text-[#a98279]">
                            {discountLabel ?? "OFFER AVAILABLE"}
                          </p>
                          <p className="mt-1 text-xs text-[#927c73]">
                            Contact us to confirm your special price.
                          </p>
                        </div>
                      )}

                      <a
                        href={getWhatsAppLink(product.name, offer.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#806b62] px-4 py-3.5 text-[9px] tracking-widest text-white transition duration-300 hover:bg-[#c6a46a]"
                      >
                        ENQUIRE & ORDER
                        <span>→</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* TERMS & CONDITIONS */}
      {offer.terms_conditions && (
        <section className="border-t border-[#eadbd5] bg-[#f8eeeb]/60 px-5 py-14 sm:px-8">
          <div className="mx-auto max-w-4xl">
            <details className="group overflow-hidden rounded-2xl border border-[#eadbd5] bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-6 sm:px-8">
                <div>
                  <p className="text-[9px] tracking-[0.3em] text-[#b49470]">
                    IMPORTANT INFORMATION
                  </p>
                  <h2 className="mt-2 font-serif text-2xl text-[#795d58]">
                    Terms & Conditions
                  </h2>
                </div>

                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#eadbd5] text-xl text-[#a98279] transition group-open:rotate-45">
                  +
                </span>
              </summary>

              <div className="border-t border-[#f0e5df] px-6 py-6 sm:px-8">
                <p className="whitespace-pre-line text-sm leading-8 text-[#927c73]">
                  {offer.terms_conditions}
                </p>
              </div>
            </details>
          </div>
        </section>
      )}

      {/* FINAL ENQUIRY CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f8e9e6] via-[#fffaf7] to-[#f1e4d9] px-5 py-20 text-center sm:py-24">
        <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-[#e9c2c0]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-[#d7b58a]/25 blur-3xl" />

        <div className="relative mx-auto max-w-3xl">
          <div className="gold-divider mb-7" />

          <p className="text-[9px] tracking-[0.35em] text-[#b49470]">
            WE&apos;RE HERE TO HELP
          </p>

          <h2 className="mt-5 font-serif text-3xl leading-tight text-[#795d58] sm:text-5xl">
            Ready to Make Your
            <span className="mt-2 block italic text-[#b18475]">
              Moment Special?
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-lg text-sm leading-8 text-[#927c73]">
            Contact our team for product availability, offer details and
            ordering assistance.
          </p>

          <a
            href={whatsappOfferLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex items-center justify-center gap-3 rounded-full bg-[#806b62] px-9 py-4 text-[9px] tracking-[0.2em] text-white shadow-md transition duration-300 hover:-translate-y-1 hover:bg-[#c6a46a] hover:shadow-xl"
          >
            CHAT WITH VE&apos; LORA
            <span className="text-base">→</span>
          </a>

          <div className="mt-10">
            <Link
              href="/offers"
              className="text-[10px] tracking-widest text-[#a98279] transition hover:text-[#795d58]"
            >
              ← BACK TO ALL OFFERS
            </Link>
          </div>

          <p className="mt-8 font-serif text-lg italic text-[#a98279]">
            A World of Taste & Delight.
          </p>
        </div>
      </section>
    </main>
  );
}
