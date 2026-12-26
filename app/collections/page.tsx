import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

type ProductCategory = {
  category_id: string | null;
};

export default async function CollectionsPage() {
  const supabase = await createClient();

  const [{ data: categoryRows, error: categoryError }, { data: productRows }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug, description, image_url, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),

      supabase
        .from("products")
        .select("category_id")
        .eq("is_active", true)
        .eq("is_available", true),
    ]);

  const categories = (categoryRows ?? []) as Category[];
  const products = (productRows ?? []) as ProductCategory[];

  const productCounts = new Map<string, number>();

  for (const product of products) {
    if (!product.category_id) continue;

    productCounts.set(
      product.category_id,
      (productCounts.get(product.category_id) ?? 0) + 1,
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf7] text-[#493b37]">
      {/* PAGE INTRO */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-[#f8eeeb] via-[#fff6f2] to-[#fffaf7] px-5 pb-20 pt-20 text-center sm:pb-24 sm:pt-28">
        {/* Decorative Background */}
        <div className="pointer-events-none absolute -left-28 -top-20 -z-10 h-80 w-80 rounded-full bg-[#f0d9d8]/60 blur-3xl motion-safe:animate-pulse" />

        <div className="pointer-events-none absolute -bottom-32 -right-24 -z-10 h-96 w-96 rounded-full bg-[#e9d6c5]/40 blur-3xl motion-safe:animate-pulse" />

        <div className="relative mx-auto max-w-4xl">
          <div className="mb-7 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-[#c6a46a]" />
            <p className="text-[9px] font-medium tracking-[0.35em] text-[#aa896c] sm:text-[10px]">
              DISCOVER SOMETHING DELIGHTFUL
            </p>
            <span className="h-px w-10 bg-[#c6a46a]" />
          </div>

          <h1 className="font-serif text-5xl leading-tight text-[#795d58] sm:text-6xl md:text-7xl">
            Our Collections
          </h1>

          <div className="gold-divider my-7" />

          <p className="mx-auto max-w-2xl text-sm leading-8 text-[#927c73] sm:text-base">
            Explore our world of beautiful cakes, delightful pastries and
            delicious creations. Discover something special for every
            celebration, every occasion and every little moment.
          </p>

          <p className="mt-7 font-serif text-xl italic text-[#a98279]">
            A World of Taste & Delight.
          </p>

          <div className="mt-10 flex justify-center">
            <Link
              href="#collection-grid"
              className="group inline-flex items-center gap-3 rounded-full border border-[#c6a46a]/70 px-7 py-3.5 text-[9px] tracking-[0.2em] text-[#806b62] transition duration-300 hover:-translate-y-1 hover:bg-[#806b62] hover:text-white hover:shadow-lg"
            >
              EXPLORE COLLECTIONS
              <span className="text-sm transition-transform duration-300 group-hover:translate-y-1">
                ↓
              </span>
            </Link>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-0 left-1/2 h-px w-3/4 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#c6a46a]/50 to-transparent" />
      </section>

      {/* COLLECTIONS */}
      <section
        id="collection-grid"
        className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24"
      >
        <div className="mx-auto max-w-7xl">
          {/* Section Heading */}
          <div className="mb-12 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-3 text-[9px] tracking-[0.35em] text-[#b49470]">
                THOUGHTFULLY MADE WITH LOVE
              </p>

              <h2 className="font-serif text-3xl leading-tight text-[#795d58] sm:text-4xl md:text-5xl">
                Explore by Category
              </h2>

              <div className="mt-5 h-px w-16 bg-[#c6a46a]" />
            </div>

            <p className="max-w-md text-sm leading-7 text-[#927c73] md:text-right">
              From delightful desserts to beautiful celebration cakes, find the
              perfect creation for your special moments.
            </p>
          </div>

          {categoryError ? (
            <div className="rounded-3xl border border-[#eadbd5] bg-white px-6 py-16 text-center shadow-sm">
              <h3 className="font-serif text-3xl text-[#795d58]">
                Collections unavailable
              </h3>

              <p className="mt-4 text-sm text-[#927c73]">
                Please contact us on WhatsApp for assistance.
              </p>

              <a
                href="https://wa.me/94764470582"
                target="_blank"
                rel="noopener noreferrer"
                className="luxury-button mt-7"
              >
                CONTACT US
              </a>
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-3xl border border-[#eadbd5] bg-white px-6 py-20 text-center shadow-sm">
              <Image
                src="/images/Removal-397.png"
                alt="Ve' Lora"
                width={110}
                height={110}
                className="mx-auto mb-6 h-24 w-24 object-contain opacity-80"
              />

              <h3 className="font-serif text-3xl text-[#795d58]">
                Something delightful is coming.
              </h3>

              <p className="mt-4 text-sm text-[#927c73]">
                Our collections are being updated. Please check back soon.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {categories.map((category, index) => {
                  const productCount = productCounts.get(category.id) ?? 0;

                  return (
                    <Link
                      key={category.id}
                      href={`/collections/${category.slug}`}
                      className="group relative overflow-hidden rounded-[22px] border border-[#eadbd5] bg-white shadow-[0_5px_25px_rgba(121,93,88,0.04)] transition duration-500 hover:-translate-y-2 hover:border-[#d9bfa1] hover:shadow-[0_20px_45px_rgba(121,93,88,0.13)]"
                    >
                      {/* Image */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#f5e5e3]">
                        {category.image_url ? (
                          <Image
                            src={category.image_url}
                            alt={category.name}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#f8eeeb] to-[#f1dede]">
                            <Image
                              src="/images/Removal-397.png"
                              alt="Ve' Lora"
                              width={110}
                              height={110}
                              className="h-24 w-24 object-contain opacity-65 transition duration-500 group-hover:scale-110"
                            />
                          </div>
                        )}

                        {/* Image Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#493b37]/35 via-transparent to-transparent opacity-70 transition duration-500 group-hover:opacity-100" />

                        {/* Number */}
                        <span className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-[#fffaf2]/90 font-serif text-sm text-[#806b62] shadow-sm backdrop-blur-sm">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        {/* Product Count */}
                        <span className="absolute bottom-4 right-4 rounded-full border border-white/60 bg-[#fffaf2]/90 px-4 py-2 text-[9px] tracking-widest text-[#806b62] shadow-sm backdrop-blur-sm">
                          {productCount} {productCount === 1 ? "ITEM" : "ITEMS"}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="p-6 sm:p-7">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="font-serif text-[25px] leading-tight text-[#795d58] transition-colors duration-300 group-hover:text-[#bd9295]">
                            {category.name}
                          </h3>

                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#eadbd5] text-base text-[#b49470] transition-all duration-300 group-hover:border-[#c6a46a] group-hover:bg-[#c6a46a] group-hover:text-white">
                            ↗
                          </span>
                        </div>

                        <p className="mt-4 line-clamp-3 min-h-[60px] text-xs leading-6 text-[#927c73]">
                          {category.description ||
                            "Discover delightful creations, thoughtfully made with love by Ve' Lora."}
                        </p>

                        <div className="mt-5 flex items-center justify-between border-t border-[#f0e5df] pt-4">
                          <span className="text-[9px] tracking-[0.18em] text-[#a98279]">
                            VE&apos; LORA COLLECTION
                          </span>

                          <span className="text-[9px] tracking-[0.16em] text-[#806b62] transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#bd9295]">
                            EXPLORE →
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Bottom Note */}
              <div className="mt-16 text-center sm:mt-20">
                <div className="gold-divider mb-7" />

                <p className="font-serif text-2xl italic text-[#a98279]">
                  Every creation has a story.
                </p>

                <p className="mt-3 text-[10px] tracking-[0.2em] text-[#aa896c]">
                  LET&apos;S MAKE YOUR MOMENTS DELIGHTFUL
                </p>

                <a
                  href="https://wa.me/94764470582"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="luxury-button mt-8"
                >
                  MAKE AN ENQUIRY
                </a>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
