import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
  }>;
};

function formatPrice(price: number) {
  return `Rs. ${Number(price).toLocaleString("en-LK")}`;
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const selectedCategory =
    typeof params.category === "string" ? params.category : "";

  const supabase = await createClient();

  const { data: categoriesData } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const categories = categoriesData ?? [];

  const activeCategory = categories.find(
    (category) => category.slug === selectedCategory,
  );

  let productsQuery = supabase
    .from("products")
    .select(
      "id, name, slug, description, price, pricing_mode, image_url, is_featured, category_id",
    )
    .eq("is_active", true)
    .eq("is_available", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (search) {
    productsQuery = productsQuery.ilike("name", `%${search}%`);
  }

  if (activeCategory) {
    productsQuery = productsQuery.eq("category_id", activeCategory.id);
  }

  const { data: productsData, error } = await productsQuery;
  const products = productsData ?? [];

  const productIds = products.map((product) => product.id);

  let tiers: {
    id: string;
    product_id: string;
    label: string;
    weight_grams: number | null;
    price: number;
    sort_order: number;
  }[] = [];

  if (productIds.length > 0) {
    const { data: tierData } = await supabase
      .from("product_price_tiers")
      .select("id, product_id, label, weight_grams, price, sort_order")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    tiers = tierData ?? [];
  }

  return (
    <main className="min-h-screen bg-[#fffaf8] text-[#49352f]">
      <section className="relative overflow-hidden border-b border-[#eadbd3] bg-gradient-to-br from-[#fff0ee] via-[#fffaf7] to-[#f5e8df] px-5 py-16 text-center md:py-24">
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#e9c2c0]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-[#d7b58a]/20 blur-3xl" />

        <div className="relative mx-auto max-w-3xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.35em] text-[#a77a62]">
            Freshly Made With Love
          </p>

          <h1 className="font-serif text-4xl font-medium tracking-wide text-[#68483e] md:text-6xl">
            Our Products
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#856e64] md:text-base">
            Discover our delightful collection of freshly prepared cakes,
            pastries, desserts and more.
          </p>

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-[#9a7c6d]">
            <Link href="/" className="transition hover:text-[#a8795f]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#68483e]">Products</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
        <form
          action="/products"
          method="GET"
          className="mb-10 grid gap-3 rounded-2xl border border-[#eadbd3] bg-white p-4 shadow-sm md:grid-cols-[1fr_240px_auto] md:p-5"
        >
          <input
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search cakes, pastries, desserts..."
            className="min-w-0 rounded-xl border border-[#eadbd3] bg-[#fffaf8] px-4 py-3 text-sm outline-none transition placeholder:text-[#b49b90] focus:border-[#b98b76]"
          />

          <select
            name="category"
            defaultValue={selectedCategory}
            className="rounded-xl border border-[#eadbd3] bg-[#fffaf8] px-4 py-3 text-sm text-[#68483e] outline-none focus:border-[#b98b76]"
          >
            <option value="">All Collections</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-xl bg-[#8b6252] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#704c40]"
          >
            Search Products
          </button>
        </form>

        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#b28a75]">
              Explore Our Collection
            </p>
            <h2 className="mt-2 font-serif text-2xl text-[#68483e] md:text-3xl">
              {activeCategory?.name || "All Products"}
            </h2>
          </div>

          <p className="text-sm text-[#9a7c6d]">
            {products.length} {products.length === 1 ? "Product" : "Products"}
          </p>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
            Unable to load products right now. Please try again later.
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-[#eadbd3] bg-white px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#68483e]">
              Nothing here just yet
            </p>
            <p className="mt-3 text-sm text-[#967c70]">
              {search
                ? "No products matched your search. Try another name."
                : "Our products will be available here soon."}
            </p>
            <Link
              href="/products"
              className="mt-6 inline-block rounded-full bg-[#8b6252] px-7 py-3 text-sm text-white transition hover:bg-[#704c40]"
            >
              View All Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => {
              const productTiers = tiers.filter(
                (tier) => tier.product_id === product.id,
              );

              let priceLabel = "";

              if (product.pricing_mode === "custom") {
                priceLabel = "Price on Request";
              } else if (product.pricing_mode === "tiers") {
                if (productTiers.length > 0) {
                  const prices = productTiers.map((tier) => Number(tier.price));
                  const minPrice = Math.min(...prices);
                  const maxPrice = Math.max(...prices);

                  priceLabel =
                    minPrice === maxPrice
                      ? formatPrice(minPrice)
                      : `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
                } else {
                  priceLabel = "Price on Request";
                }
              } else {
                priceLabel = formatPrice(Number(product.price));
              }

              return (
                <Link
                  href={`/products/${product.slug}`}
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-[#eadbd3] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative aspect-[4/4.3] overflow-hidden bg-[#f7ece7]">
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="font-serif text-2xl text-[#c6a89a]">
                          Ve’ Lora
                        </span>
                      </div>
                    )}

                    {product.is_featured && (
                      <span className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#986d58] shadow-sm backdrop-blur">
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <h3 className="font-serif text-xl text-[#68483e] transition group-hover:text-[#a8795f]">
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#967c70]">
                        {product.description}
                      </p>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#f0e5df] pt-4">
                      <span className="text-sm font-semibold text-[#8b6252]">
                        {priceLabel}
                      </span>
                      <span className="text-xs font-medium text-[#b18b77] transition group-hover:translate-x-1">
                        View Details →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="border-t border-[#eadbd3] bg-[#f8eeea] px-5 py-14 text-center">
        <p className="font-serif text-2xl text-[#68483e] md:text-3xl">
          A Little Something Made With Love
        </p>
        <p className="mt-3 text-sm text-[#967c70]">
          Have something special in mind? We would love to hear from you.
        </p>
        <a
          href="https://wa.me/94764470582"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-full bg-[#8b6252] px-8 py-3 text-sm font-medium text-white transition hover:bg-[#704c40]"
        >
          Enquire on WhatsApp
        </a>
      </section>
    </main>
  );
}
