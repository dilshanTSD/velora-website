import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProductActions from "./product-actions";
import ProductDetailsButton from "./product-details-button";

type Props = {
  searchParams: Promise<{
    search?: string;
    category?: string;
    availability?: string;
    status?: string;
    featured?: string;
    offer?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: Props) {
  const filters = await searchParams;

  const search = filters.search?.trim() ?? "";
  const categoryId = filters.category ?? "all";
  const availability = filters.availability ?? "all";
  const status = filters.status ?? "all";
  const featured = filters.featured ?? "all";
  const offerFilter = filters.offer ?? "all";

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/admin/login?error=unauthorized");
  }

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name")
    .order("sort_order", { ascending: true });

  let query = supabase
    .from("products")
    .select(
      "id, name, slug, description, price, pricing_mode, image_url, category_id, is_available, is_active, is_featured, created_at",
    )
    .order("created_at", { ascending: false });

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  if (categoryId !== "all") {
    query = query.eq("category_id", categoryId);
  }

  if (availability === "available") {
    query = query.eq("is_available", true);
  } else if (availability === "unavailable") {
    query = query.eq("is_available", false);
  }

  if (status === "active") {
    query = query.eq("is_active", true);
  } else if (status === "inactive") {
    query = query.eq("is_active", false);
  }

  if (featured === "featured") {
    query = query.eq("is_featured", true);
  } else if (featured === "not-featured") {
    query = query.eq("is_featured", false);
  }

  const { data: products, error } = await query;

  type ProductPricingTier = {
    id: string;
    product_id: string;
    label: string;
    weight_grams: number | null;
    price: number;
    sort_order: number;
  };

  const productIds = (products ?? []).map((product) => product.id);
  const { data: productPricingTiersData } = productIds.length
    ? await supabase
        .from("product_price_tiers")
        .select("id, product_id, label, weight_grams, price, sort_order")
        .in("product_id", productIds)
        .order("sort_order", { ascending: true })
    : { data: [] as ProductPricingTier[] };

  const productPricingTiers = (productPricingTiersData ??
    []) as ProductPricingTier[];
  const pricingTiersByProductId = new Map<string, ProductPricingTier[]>();

  for (const tier of productPricingTiers) {
    const current = pricingTiersByProductId.get(tier.product_id) ?? [];
    current.push(tier);
    pricingTiersByProductId.set(tier.product_id, current);
  }

  // Load only offers that are currently published and within their schedule.
  const now = new Date().toISOString();
  const { data: activeOffersData } = await supabase
    .from("offers")
    .select("id, title, priority")
    .eq("status", "published")
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false });

  type ActiveOffer = { id: string; title: string; priority: number | null };
  type ActiveOfferItem = {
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
  type ProductOfferView = {
    title: string;
    discountType: ActiveOfferItem["discount_type"];
    discountValue: number | null;
    tiers: OfferTier[];
  };

  const activeOffers = (activeOffersData ?? []) as ActiveOffer[];
  const offerByPriority = (offerId: string, offers: ActiveOffer[]) =>
    offers.find((offer) => offer.id === offerId)?.priority ?? 0;
  const activeOfferIds = activeOffers.map((offer) => offer.id);
  const { data: offerItemsData } = activeOfferIds.length
    ? await supabase
        .from("offer_items")
        .select(
          "id, offer_id, product_id, category_id, discount_type, discount_value",
        )
        .in("offer_id", activeOfferIds)
    : { data: [] as ActiveOfferItem[] };
  const activeOfferItems = ((offerItemsData ?? []) as ActiveOfferItem[]).sort(
    (a, b) =>
      Number(offerByPriority(b.offer_id, activeOffers)) -
      Number(offerByPriority(a.offer_id, activeOffers)),
  );
  const offerItemIds = activeOfferItems.map((item) => item.id);
  const { data: offerTiersData } = offerItemIds.length
    ? await supabase
        .from("offer_price_tiers")
        .select(
          "offer_item_id, label, weight_grams, original_price, offer_price, sort_order",
        )
        .in("offer_item_id", offerItemIds)
        .order("sort_order", { ascending: true })
    : { data: [] as OfferTier[] };
  const activeOfferTiers = (offerTiersData ?? []) as OfferTier[];

  const offerById = new Map(activeOffers.map((offer) => [offer.id, offer]));
  const tiersByItemId = new Map<string, OfferTier[]>();
  for (const tier of activeOfferTiers) {
    const current = tiersByItemId.get(tier.offer_item_id) ?? [];
    current.push(tier);
    tiersByItemId.set(tier.offer_item_id, current);
  }

  const offerByProductId = new Map<string, ProductOfferView>();
  const offerByCategoryId = new Map<string, ProductOfferView>();
  for (const item of activeOfferItems) {
    const parentOffer = offerById.get(item.offer_id);
    if (!parentOffer) continue;
    const view: ProductOfferView = {
      title: parentOffer.title,
      discountType: item.discount_type,
      discountValue: item.discount_value,
      tiers: tiersByItemId.get(item.id) ?? [],
    };
    if (item.product_id && !offerByProductId.has(item.product_id)) {
      offerByProductId.set(item.product_id, view);
    } else if (item.category_id && !offerByCategoryId.has(item.category_id)) {
      offerByCategoryId.set(item.category_id, view);
    }
  }

  const productOfferMap = new Map<string, ProductOfferView>();
  for (const product of products ?? []) {
    const offer =
      offerByProductId.get(product.id) ??
      (product.category_id
        ? offerByCategoryId.get(product.category_id)
        : undefined);
    if (offer) productOfferMap.set(product.id, offer);
  }

  const visibleProducts = (products ?? []).filter((product) => {
    const hasOffer = productOfferMap.has(product.id);
    return offerFilter === "on-offer"
      ? hasOffer
      : offerFilter === "no-offer"
        ? !hasOffer
        : true;
  });

  const allProductsResult = await supabase
    .from("products")
    .select("is_available, is_active, is_featured");

  const allProducts = allProductsResult.data ?? [];

  const totalProducts = allProducts.length;

  const availableProducts = allProducts.filter(
    (p) => p.is_active && p.is_available,
  ).length;

  const featuredProducts = allProducts.filter((p) => p.is_featured).length;

  const categoryNames = new Map(
    (categories ?? []).map((category) => [category.id, category.name]),
  );

  const hasFilters =
    Boolean(search) ||
    categoryId !== "all" ||
    availability !== "all" ||
    status !== "all" ||
    featured !== "all" ||
    offerFilter !== "all";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      {/* Page Header */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a68b68] sm:text-xs">
            Ve&apos; Lora · Catalogue
          </p>

          <h1 className="mt-2 font-serif text-2xl text-[#59433f] sm:mt-3 sm:text-3xl">
            Products
          </h1>

          <p className="mt-2 text-sm text-[#927e76]">
            Manage your bakery products and availability.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#8e7067] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#765950] sm:w-auto"
        >
          + Add New Product
        </Link>
      </header>

      {/* Overview Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-[#eadfd9] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#a28d83]">Total Products</p>
          <p className="mt-2 font-serif text-3xl text-[#59433f]">
            {totalProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd9] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#a28d83]">Available Products</p>
          <p className="mt-2 font-serif text-3xl text-[#59433f]">
            {availableProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd9] bg-white p-4 sm:p-5">
          <p className="text-xs text-[#a28d83]">Featured Products</p>
          <p className="mt-2 font-serif text-3xl text-[#59433f]">
            {featuredProducts}
          </p>
        </div>
      </section>

      {/* Collapsible Product Filters */}
      <details
        open={hasFilters}
        className="group rounded-2xl border border-[#eadfd9] bg-white"
      >
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-6 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="font-serif text-lg text-[#59433f] sm:text-xl">
              Search & Filters
            </h2>
            <p className="mt-1 text-xs text-[#a28d83]">
              Find products by name, category and status.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {hasFilters && (
              <span className="rounded-full bg-[#f8e8ed] px-3 py-1 text-[10px] font-semibold text-[#a45f78]">
                Active
              </span>
            )}
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf1f3] text-[#a45f78] transition-transform group-open:rotate-180">
              ↓
            </span>
          </div>
        </summary>

        <div className="border-t border-[#f0e7e2] p-4 sm:p-6">
          <form
            action="/admin/products"
            method="GET"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <div className="xl:col-span-3">
              <label
                htmlFor="search"
                className="text-xs font-semibold text-[#80675d]"
              >
                Search Product
              </label>

              <input
                id="search"
                name="search"
                type="search"
                defaultValue={search}
                placeholder="Search by product name..."
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-[#fdfaf8] px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="category"
                className="text-xs font-semibold text-[#80675d]"
              >
                Category
              </label>

              <select
                id="category"
                name="category"
                defaultValue={categoryId}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              >
                <option value="all">All Categories</option>
                {(categories ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="availability"
                className="text-xs font-semibold text-[#80675d]"
              >
                Availability
              </label>

              <select
                id="availability"
                name="availability"
                defaultValue={availability}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              >
                <option value="all">All</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="status"
                className="text-xs font-semibold text-[#80675d]"
              >
                Product Status
              </label>

              <select
                id="status"
                name="status"
                defaultValue={status}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="featured"
                className="text-xs font-semibold text-[#80675d]"
              >
                Featured Products
              </label>

              <select
                id="featured"
                name="featured"
                defaultValue={featured}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              >
                <option value="all">All Products</option>
                <option value="featured">Featured Only</option>
                <option value="not-featured">Non-Featured</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="offer"
                className="text-xs font-semibold text-[#80675d]"
              >
                Offer Status
              </label>

              <select
                id="offer"
                name="offer"
                defaultValue={offerFilter}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#eadfd9] bg-white px-4 py-3 text-base text-[#59433f] outline-none focus:border-[#a68b68] sm:text-sm"
              >
                <option value="all">All Products</option>
                <option value="on-offer">On Offer</option>
                <option value="no-offer">No Offer</option>
              </select>
            </div>

            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row xl:col-span-3">
              <button
                type="submit"
                className="min-h-12 w-full rounded-xl bg-[#8e7067] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#765950] sm:w-auto"
              >
                Apply Filters
              </button>

              <Link
                href="/admin/products"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#eadfd9] px-7 py-3 text-sm font-semibold text-[#80675d] transition hover:bg-[#fcf8f6] sm:w-auto"
              >
                Clear Filters
              </Link>
            </div>
          </form>
        </div>
      </details>

      {/* Product Catalogue */}
      <section className="overflow-hidden rounded-2xl border border-[#eadfd9] bg-white">
        <div className="border-b border-[#f0e7e2] p-4 sm:p-6">
          <h2 className="font-serif text-lg text-[#59433f] sm:text-xl">
            Product Catalogue
          </h2>

          <p className="mt-1 text-xs text-[#a28d83]">
            Showing {visibleProducts.length} matching products
            {hasFilters ? " · Filters applied" : ""}
          </p>
        </div>

        {error ? (
          <div className="p-6 text-sm text-red-600 sm:p-8">
            Unable to load products: {error.message}
          </div>
        ) : !visibleProducts.length ? (
          <div className="p-8 text-center sm:p-12">
            <div className="text-4xl text-[#c6a99a]">◇</div>

            <h3 className="mt-4 font-serif text-xl text-[#59433f]">
              {hasFilters ? "No Matching Products" : "No Products Yet"}
            </h3>

            <p className="mt-2 text-sm text-[#a28d83]">
              {hasFilters
                ? "Try changing your search or filter settings."
                : "Your product catalogue is waiting for its first addition."}
            </p>

            <Link
              href="/admin/products"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#eadfd9] px-6 py-3 text-sm font-semibold text-[#80675d]"
            >
              Clear Filters
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile and Tablet Product Cards */}
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-5 xl:hidden">
              {visibleProducts.map((product) => (
                <article
                  key={product.id}
                  className="min-w-0 rounded-2xl border border-[#f0e7e2] bg-[#fdfaf8] p-3 sm:p-4"
                >
                  <div className="flex min-w-0 gap-3">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#eadfd9] bg-white sm:h-24 sm:w-24">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-serif text-3xl text-[#c6a99a]">
                          ◇
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-[#705951]">
                        {product.name}
                      </h3>

                      <p className="mt-1 break-all text-[11px] text-[#ad9990]">
                        /{product.slug}
                      </p>

                      {product.pricing_mode === "custom" ? (
                        <p className="mt-2 text-sm font-semibold text-[#9b7045]">
                          Price on Request
                        </p>
                      ) : product.pricing_mode === "tiers" ? (
                        <div className="mt-2">
                          <p className="font-serif text-lg text-[#59433f]">
                            From Rs.{" "}
                            {Number(product.price).toLocaleString("en-LK")}
                          </p>
                          <p className="text-[10px] text-[#a28d83]">
                            {pricingTiersByProductId.get(product.id)?.length ??
                              0}{" "}
                            size options
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 font-serif text-lg text-[#59433f]">
                          Rs. {Number(product.price).toLocaleString("en-LK")}
                        </p>
                      )}
                    </div>
                  </div>

                  {(() => {
                    const offer = productOfferMap.get(product.id);
                    if (!offer) return null;
                    const cheapestTier = offer.tiers.length
                      ? [...offer.tiers].sort(
                          (a, b) =>
                            Number(a.offer_price) - Number(b.offer_price),
                        )[0]
                      : null;
                    const normalPrice = cheapestTier?.original_price;
                    const offerPrice = cheapestTier
                      ? Number(cheapestTier.offer_price)
                      : offer.discountType === "special_price"
                        ? Number(offer.discountValue)
                        : offer.discountType === "percentage"
                          ? Number(product.price) *
                            (1 - Number(offer.discountValue) / 100)
                          : offer.discountType === "fixed"
                            ? Number(product.price) -
                              Number(offer.discountValue)
                            : null;
                    return (
                      <div className="mt-3 rounded-xl border border-[#ead9c8] bg-[#fff9f2] p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9b7045]">
                            On Offer
                          </span>
                          <span className="truncate text-[10px] text-[#a28d83]">
                            {offer.title}
                          </span>
                        </div>
                        {cheapestTier ? (
                          <div className="flex items-end justify-between gap-2">
                            <div>
                              <p className="text-[10px] text-[#a28d83]">
                                {cheapestTier.label ||
                                  (cheapestTier.weight_grams
                                    ? `${cheapestTier.weight_grams}g`
                                    : "Offer price")}
                              </p>
                              {normalPrice !== null &&
                                normalPrice !== undefined && (
                                  <p className="text-xs text-[#a28d83] line-through">
                                    Rs.{" "}
                                    {Number(normalPrice).toLocaleString(
                                      "en-LK",
                                    )}
                                  </p>
                                )}
                            </div>
                            <p className="font-serif text-lg font-semibold text-[#8e5f42]">
                              Rs. {offerPrice?.toLocaleString("en-LK")}
                            </p>
                          </div>
                        ) : offerPrice !== null &&
                          Number.isFinite(offerPrice) &&
                          offerPrice >= 0 ? (
                          <div className="flex items-end justify-between gap-2">
                            <p className="text-xs text-[#a28d83] line-through">
                              Rs.{" "}
                              {Number(product.price).toLocaleString("en-LK")}
                            </p>
                            <p className="font-serif text-lg font-semibold text-[#8e5f42]">
                              Rs. {offerPrice.toLocaleString("en-LK")}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-[#80675d]">
                            Special offer available
                          </p>
                        )}
                        {offer.tiers.length > 1 && (
                          <p className="mt-2 text-[10px] text-[#a28d83]">
                            + {offer.tiers.length - 1} more size option(s)
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#f0e7e2] pt-3 text-xs">
                    <div>
                      <p className="text-[#a28d83]">Category</p>
                      <p className="mt-1 font-medium text-[#80675d]">
                        {categoryNames.get(product.category_id ?? "") ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[#a28d83]">Availability</p>
                      <p
                        className={`mt-1 font-semibold ${
                          product.is_available
                            ? "text-green-700"
                            : "text-red-600"
                        }`}
                      >
                        {product.is_available ? "Available" : "Unavailable"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[#a28d83]">Featured</p>
                      <p className="mt-1 font-medium text-[#80675d]">
                        {product.is_featured ? "Yes" : "No"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[#a28d83]">Product Status</p>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          product.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <ProductDetailsButton
                      product={{
                        id: product.id,
                        name: product.name,
                        slug: product.slug,
                        description: product.description,
                        price: Number(product.price),
                        pricing_mode: product.pricing_mode,
                        image_url: product.image_url,
                        is_available: product.is_available,
                        is_active: product.is_active,
                        is_featured: product.is_featured,
                      }}
                      categoryName={
                        categoryNames.get(product.category_id ?? "") ?? "—"
                      }
                      tiers={pricingTiersByProductId.get(product.id) ?? []}
                      offer={productOfferMap.get(product.id) ?? null}
                    />
                  </div>

                  <div className="mt-3 border-t border-[#f0e7e2] pt-3">
                    <ProductActions
                      productId={product.id}
                      productName={product.name}
                    />
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop Product Table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#fcf8f6] text-xs uppercase tracking-wider text-[#9b857c]">
                  <tr>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Availability</th>
                    <th className="px-6 py-4">Featured</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f0e7e2]">
                  {visibleProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-[#fdf9f7]">
                      <td className="px-6 py-5">
                        <div className="flex min-w-56 items-center gap-4">
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#eadfd9] bg-[#fcf8f6]">
                            {product.image_url ? (
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                fill
                                unoptimized
                                sizes="64px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center font-serif text-2xl text-[#c6a99a]">
                                ◇
                              </div>
                            )}
                          </div>

                          <div>
                            <p className="font-semibold text-[#705951]">
                              {product.name}
                            </p>
                            <ProductDetailsButton
                              compact
                              product={{
                                id: product.id,
                                name: product.name,
                                slug: product.slug,
                                description: product.description,
                                price: Number(product.price),
                                pricing_mode: product.pricing_mode,
                                image_url: product.image_url,
                                is_available: product.is_available,
                                is_active: product.is_active,
                                is_featured: product.is_featured,
                              }}
                              categoryName={
                                categoryNames.get(product.category_id ?? "") ??
                                "—"
                              }
                              tiers={
                                pricingTiersByProductId.get(product.id) ?? []
                              }
                              offer={productOfferMap.get(product.id) ?? null}
                            />
                            <p className="mt-1 text-xs text-[#ad9990]">
                              /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5 text-[#80675d]">
                        {categoryNames.get(product.category_id ?? "") ?? "—"}
                      </td>

                      <td className="whitespace-nowrap px-6 py-5">
                        {(() => {
                          const offer = productOfferMap.get(product.id);
                          const cheapestTier = offer?.tiers.length
                            ? [...offer.tiers].sort(
                                (a, b) =>
                                  Number(a.offer_price) - Number(b.offer_price),
                              )[0]
                            : null;
                          const offerPrice = cheapestTier
                            ? Number(cheapestTier.offer_price)
                            : offer?.discountType === "special_price"
                              ? Number(offer.discountValue)
                              : offer?.discountType === "percentage"
                                ? Number(product.price) *
                                  (1 - Number(offer.discountValue) / 100)
                                : offer?.discountType === "fixed"
                                  ? Number(product.price) -
                                    Number(offer.discountValue)
                                  : null;
                          return offer &&
                            offerPrice !== null &&
                            Number.isFinite(offerPrice) &&
                            offerPrice >= 0 ? (
                            <div className="min-w-32">
                              {cheapestTier?.original_price !== null &&
                                cheapestTier?.original_price !== undefined && (
                                  <p className="text-xs text-[#a28d83] line-through">
                                    Rs.{" "}
                                    {Number(
                                      cheapestTier.original_price,
                                    ).toLocaleString("en-LK")}
                                  </p>
                                )}
                              {!cheapestTier && (
                                <p className="text-xs text-[#a28d83] line-through">
                                  Rs.{" "}
                                  {Number(product.price).toLocaleString(
                                    "en-LK",
                                  )}
                                </p>
                              )}
                              <p className="mt-1 font-semibold text-[#8e5f42]">
                                Rs. {offerPrice.toLocaleString("en-LK")}
                              </p>
                              <span className="mt-1 inline-flex rounded-full bg-[#fff2e4] px-2 py-0.5 text-[10px] font-semibold text-[#9b7045]">
                                On Offer
                              </span>
                              {offer.tiers.length > 1 && (
                                <p className="mt-1 text-[10px] text-[#a28d83]">
                                  {offer.tiers.length} size options
                                </p>
                              )}
                            </div>
                          ) : product.pricing_mode === "custom" ? (
                            <span className="font-semibold text-[#9b7045]">
                              Price on Request
                            </span>
                          ) : product.pricing_mode === "tiers" ? (
                            <div>
                              <span className="font-medium text-[#705951]">
                                From Rs.{" "}
                                {Number(product.price).toLocaleString("en-LK")}
                              </span>
                              <p className="mt-1 text-[10px] text-[#a28d83]">
                                {pricingTiersByProductId.get(product.id)
                                  ?.length ?? 0}{" "}
                                size options
                              </p>
                            </div>
                          ) : (
                            <span className="font-medium text-[#705951]">
                              Rs.{" "}
                              {Number(product.price).toLocaleString("en-LK")}
                            </span>
                          );
                        })()}
                      </td>

                      <td className="px-6 py-5">
                        {product.is_available ? "Available" : "Unavailable"}
                      </td>

                      <td className="px-6 py-5">
                        {product.is_featured ? "Yes" : "No"}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            product.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <ProductActions
                          productId={product.id}
                          productName={product.name}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
