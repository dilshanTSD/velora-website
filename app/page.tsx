import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import HomepageReviews, {
  type HomepageReview,
} from "@/app/components/homepage-reviews";
import {
  HomepageOfferSpotlight,
  HomepageProductShowcase,
  type HomeOffer,
  type HomeOfferItem,
  type HomeOfferTier,
  type HomeProduct,
  type HomeProductTier,
} from "@/app/components/homepage-interactions";

const whatsapp = "94764470582";
const heroImage =
  "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1800&q=90";
const storyImage =
  "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=90";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

function whatsappLink(message: string) {
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
}

function Photo({
  src,
  alt,
  className = "object-cover",
  sizes = "(max-width: 768px) 100vw, 50vw",
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      className={className}
    />
  );
}

export default async function Home() {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [
    { data: categoryRows, error: categoriesError },
    { data: productRows, error: productsError },
    { data: offerRows },
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, description, image_url, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select(
        "id, name, slug, description, price, pricing_mode, image_url, category_id, is_available, is_active, is_featured",
      )
      .eq("is_active", true)
      .eq("is_available", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("offers")
      .select(
        "id, title, slug, subtitle, description, campaign_name, offer_type, starts_at, ends_at, banner_image_url, mobile_banner_image_url, terms_conditions, priority, show_on_homepage",
      )
      .eq("status", "published")
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gte.${now}`)
      .order("priority", { ascending: false }),
  ]);

  const categories = (categoryRows ?? []) as Category[];
  const activeCategoryIds = new Set(categories.map((category) => category.id));
  const products = ((productRows ?? []) as HomeProduct[]).filter(
    (product) =>
      product.category_id === null ||
      activeCategoryIds.has(product.category_id),
  );
  const productIds = products.map((product) => product.id);
  const allActiveOffers = (offerRows ?? []) as (HomeOffer & {
    show_on_homepage: boolean;
  })[];
  const homepageOffers: HomeOffer[] = allActiveOffers.filter(
    (offer) => offer.show_on_homepage,
  );
  const activeOfferIds = allActiveOffers.map((offer) => offer.id);

  let productTiers: HomeProductTier[] = [];
  if (productIds.length) {
    const { data } = await supabase
      .from("product_price_tiers")
      .select("id, product_id, label, weight_grams, price, sort_order")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });
    productTiers = (data ?? []) as HomeProductTier[];
  }

  let offerItems: HomeOfferItem[] = [];
  if (activeOfferIds.length) {
    const { data } = await supabase
      .from("offer_items")
      .select(
        "id, offer_id, product_id, category_id, discount_type, discount_value",
      )
      .in("offer_id", activeOfferIds);
    offerItems = (data ?? []) as HomeOfferItem[];
  }

  let offerTiers: HomeOfferTier[] = [];
  const offerItemIds = offerItems.map((item) => item.id);
  if (offerItemIds.length) {
    const { data } = await supabase
      .from("offer_price_tiers")
      .select(
        "offer_item_id, label, weight_grams, original_price, offer_price, sort_order",
      )
      .in("offer_item_id", offerItemIds)
      .order("sort_order", { ascending: true });
    offerTiers = (data ?? []) as HomeOfferTier[];
  }

  // PUBLIC HOMEPAGE REVIEWS
  let homepageReviews: HomepageReview[] = [];
  let averageReviewRating = 0;
  let totalReviewCount = 0;

  try {
    // Fetch the latest 8 published reviews and their associated photos.
    const { data: recentReviews, error: recentReviewsError } = await supabase
      .from("customer_reviews")
      .select(
        `
        id,
        customer_name,
        rating,
        review_text,
        submitted_at,
        customer_review_photos (
          storage_path,
          alt_text,
          sort_order
        )
      `,
      )
      .eq("status", "published")
      .order("submitted_at", { ascending: false })
      .order("sort_order", {
        referencedTable: "customer_review_photos",
        ascending: true,
      })
      .limit(8);

    if (recentReviewsError) {
      throw recentReviewsError;
    }

    // Get the exact number of published reviews.
    const { count, error: countError } = await supabase
      .from("customer_reviews")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");

    if (countError) {
      throw countError;
    }

    totalReviewCount = count ?? 0;

    if (totalReviewCount > 0) {
      // Read ratings in pages so the average is not affected by the API row limit.
      const pageSize = 1000;
      let ratingTotal = 0;
      let fetchedRatings = 0;

      while (fetchedRatings < totalReviewCount) {
        const { data: ratingRows, error: ratingError } = await supabase
          .from("customer_reviews")
          .select("rating")
          .eq("status", "published")
          .range(fetchedRatings, fetchedRatings + pageSize - 1);

        if (ratingError) {
          throw ratingError;
        }

        if (!ratingRows || ratingRows.length === 0) {
          break;
        }

        ratingTotal += ratingRows.reduce(
          (total, review) => total + Number(review.rating),
          0,
        );

        fetchedRatings += ratingRows.length;
      }

      if (fetchedRatings !== totalReviewCount) {
        throw new Error("Unable to retrieve all published review ratings.");
      }

      averageReviewRating = ratingTotal / totalReviewCount;

      // Customer review photos are stored in a private bucket.
      const storage = createAdminClient();

      homepageReviews = await Promise.all(
        (recentReviews ?? []).map(async (review) => {
          const photo = review.customer_review_photos?.[0];
          let photoUrl: string | null = null;

          if (photo?.storage_path) {
            try {
              const { data, error } = await storage.storage
                .from("review-photos")
                .createSignedUrl(photo.storage_path, 60 * 60);

              if (!error) {
                photoUrl = data?.signedUrl ?? null;
              }
            } catch {
              photoUrl = null;
            }
          }

          return {
            id: review.id,
            customer_name: review.customer_name,
            rating: Number(review.rating),
            review_text: review.review_text,
            submitted_at: review.submitted_at,
            photoUrl,
            photoAlt: photo?.alt_text ?? null,
          };
        }),
      );
    }
  } catch (error) {
    console.error("Homepage reviews could not be loaded:", error);
    homepageReviews = [];
    averageReviewRating = 0;
    totalReviewCount = 0;
  }

  const featuredProducts = products.filter((product) => product.is_featured);
  const displayedProducts = (
    featuredProducts.length ? featuredProducts : products
  ).slice(0, 4);

  return (
    <main className="vl-home overflow-hidden bg-[#fbf6f1] text-[#493832]">
      <style>{`
        .vl-home { --vl-rose:#d9aeb0; --vl-blush:#f2dfdc; --vl-cream:#fbf6f1; --vl-ink:#493832; --vl-gold:#b99a68; }
        .vl-home .vl-serif { font-family: Georgia, 'Times New Roman', serif; }
        .vl-home .vl-kicker { letter-spacing:.28em; font-size:9px; font-weight:600; }
        .vl-home .vl-button { display:inline-flex; align-items:center; justify-content:center; gap:14px; min-height:48px; padding:0 23px; border-radius:999px; background:#59443d; color:#fffaf4; font-size:9px; letter-spacing:.17em; transition:all .3s ease; }
        .vl-home .vl-button:hover { background:#b99a68; transform:translateY(-2px); }
        .vl-home .vl-button-light { background:#fffaf5; color:#59443d; border:1px solid #e5d5ca; }
        .vl-home .vl-button-light:hover { background:#59443d; color:#fffaf4; }
        .vl-home .vl-image-zoom img { transition:transform .8s cubic-bezier(.2,.7,.2,1); }
        .vl-home .vl-image-zoom:hover img { transform:scale(1.055); }
        .vl-home .vl-card { transition:transform .35s ease, box-shadow .35s ease; }
        .vl-home .vl-card:hover { transform:translateY(-6px); box-shadow:0 24px 55px rgba(83,58,48,.12); }
        .vl-home .vl-marquee { animation:vl-marquee 32s linear infinite; }
        @keyframes vl-marquee { from { transform:translateX(0); } to { transform:translateX(-50%); } }
        @keyframes vl-float { 0%,100% { transform:translateY(0) rotate(-5deg); } 50% { transform:translateY(-12px) rotate(-2deg); } }
        @keyframes vl-food-drift { 0%,100% { transform:translate3d(0,0,0) rotate(-7deg); } 50% { transform:translate3d(0,-15px,0) rotate(5deg); } }
        .vl-home .vl-food-drift { display:block; animation:vl-food-drift 8s ease-in-out infinite; filter:saturate(.55); }
        .vl-home .vl-float { animation:vl-float 7s ease-in-out infinite; }
        @media (prefers-reduced-motion:reduce) { .vl-home *, .vl-home *::before, .vl-home *::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; scroll-behavior:auto !important; transition-duration:.01ms !important; } }
      `}</style>

      {/* EDITORIAL HERO */}
      <section
        id="home"
        className="relative isolate min-h-[680px] overflow-hidden bg-[#f0dfdc] lg:min-h-[760px]"
      >
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_15%,rgba(255,255,255,.85),transparent_42%),linear-gradient(115deg,#f8eeea_0%,#eedbd8_48%,#e5c8c5_100%)]" />
        <div className="absolute -left-28 top-24 -z-10 h-72 w-72 rounded-full border border-white/60" />
        <div className="absolute -left-16 top-36 -z-10 h-52 w-52 rounded-full border border-white/50" />
        <div className="mx-auto grid min-h-[680px] max-w-[1440px] items-center gap-8 px-5 pb-16 pt-14 sm:px-10 lg:min-h-[760px] lg:grid-cols-[.88fr_1.12fr] lg:gap-4 lg:px-16 lg:py-16">
          <div className="relative z-10 order-2 max-w-[570px] text-center lg:order-1 lg:text-left">
            <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-[#c6a77b]/50 bg-white/45 px-4 py-2 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b99a68]" />
              <span className="vl-kicker text-[#8d7162]">
                BAKERY & PATISSERIE · THAMBUTTHEGAMA
              </span>
            </div>
            <p className="vl-kicker mb-5 text-[#9b7a69]">
              A LITTLE BEAUTY IN EVERY BITE
            </p>
            <h1 className="vl-serif text-[clamp(3.5rem,7vw,6.8rem)] leading-[.92] tracking-[-.055em] text-[#654b45]">
              Made to be
              <span className="mt-3 block italic text-[#b27f83]">
                remembered.
              </span>
            </h1>
            <p className="mx-auto mt-8 max-w-[430px] text-sm leading-8 text-[#806b62] lg:mx-0 lg:text-[15px]">
              Beautiful cakes, delicate pastries and little moments of delight —
              thoughtfully created for celebrations, sharing and everything in
              between.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
              <a href="#collections" className="vl-button">
                DISCOVER THE COLLECTION <span>↗</span>
              </a>
              <a
                href={whatsappLink(
                  "Hello Ve' Lora! I'd like to place an order.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="vl-button vl-button-light"
              >
                ORDER / ENQUIRE
              </a>
            </div>
            <div className="mt-12 flex items-center justify-center gap-5 lg:justify-start">
              <div className="h-px w-12 bg-[#b99a68]" />
              <p className="vl-serif text-lg italic text-[#927367]">
                A World of Taste & Delight.
              </p>
            </div>
          </div>
          <div className="relative order-1 mx-auto w-full max-w-[680px] lg:order-2 lg:ml-auto">
            <div className="relative mx-auto aspect-[.94] w-[min(82vw,560px)] sm:w-[min(70vw,590px)] lg:mr-0 lg:w-full">
              <div className="absolute inset-[4%] rotate-[5deg] rounded-[48%_48%_8px_8px] border border-white/80" />
              <div className="vl-image-zoom absolute inset-[1%_7%_5%_1%] overflow-hidden rounded-[48%_48%_7px_7px] border-[9px] border-[#fffaf5] shadow-[0_35px_80px_rgba(83,58,48,.2)]">
                <Photo
                  src={heroImage}
                  alt="Elegant celebration cake"
                  sizes="(max-width: 768px) 90vw, 55vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#4b3028]/20 via-transparent to-white/10" />
              </div>
              <div className="vl-float absolute -bottom-1 right-0 flex h-28 w-28 items-center justify-center rounded-full border-[5px] border-[#fffaf5] bg-[#fffaf5] p-3 shadow-xl sm:right-1 sm:h-36 sm:w-36">
                <Image
                  src="/images/Removal-397.png"
                  alt="Ve' Lora official emblem"
                  width={150}
                  height={150}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="absolute -left-2 bottom-[16%] rounded-full border border-white/80 bg-[#fffaf2]/90 px-5 py-3 shadow-lg backdrop-blur-md sm:-left-10">
                <p className="vl-serif text-xl italic text-[#956f70]">
                  Sweeten
                </p>
                <p className="vl-kicker mt-1 text-[8px] text-[#9b8173]">
                  YOUR EVERY MOMENT
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND TICKER */}
      <div className="overflow-hidden border-y border-[#e8d9ce] bg-[#fbf6f1] py-5">
        <div className="vl-marquee flex w-max items-center gap-8 whitespace-nowrap text-[#967b6b]">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8">
              {Array.from({ length: 5 }).map((_, index) => (
                <span key={index} className="flex items-center gap-8">
                  <span className="vl-serif text-lg italic">
                    Beautifully made
                  </span>
                  <span className="text-[#c2a16e]">✦</span>
                  <span className="vl-kicker">MADE FOR YOUR MOMENTS</span>
                  <span className="text-[#c2a16e]">✦</span>
                  <span className="vl-serif text-lg italic">
                    A little more delightful
                  </span>
                  <span className="text-[#c2a16e]">✧</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* COLLECTIONS: every card navigates directly to its collection */}
      <section id="collections" className="px-5 py-20 sm:px-10 sm:py-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-12 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="vl-kicker mb-4 text-[#b09167]">
                FIND YOUR LITTLE FAVOURITE
              </p>
              <h2 className="vl-serif text-4xl leading-tight tracking-[-.035em] text-[#604943] sm:text-6xl">
                A collection of{" "}
                <span className="italic text-[#b27f83]">delights.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-[#8c776c]">
              From celebration centrepieces to everyday treats, explore the
              world of Ve’ Lora.
            </p>
          </div>
          {categoriesError ? (
            <p className="rounded-3xl border border-[#eadbd5] bg-white p-8 text-center text-sm text-[#927c73]">
              Our collections are temporarily unavailable. Please contact us on
              WhatsApp.
            </p>
          ) : categories.length === 0 ? (
            <p className="rounded-3xl border border-[#eadbd5] bg-white p-8 text-center text-sm text-[#927c73]">
              Our collections are being prepared. Please check back soon.
            </p>
          ) : (
            <div className="grid auto-rows-[230px] gap-4 sm:grid-cols-2 lg:auto-rows-[270px] lg:grid-cols-4">
              {categories.slice(0, 4).map((category, index) => (
                <Link
                  key={category.id}
                  href={`/collections/${category.slug}`}
                  className={`vl-card vl-image-zoom group relative isolate overflow-hidden rounded-[5px] bg-[#eadbd5] ${index === 0 ? "sm:row-span-2 sm:min-h-[475px] lg:col-span-2 lg:row-span-2" : index === 3 ? "lg:col-span-2" : ""}`}
                >
                  {category.image_url ? (
                    <Photo
                      src={category.image_url}
                      alt={category.name}
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,#f4e3df,#dfc1bd)]">
                      <span className="vl-serif text-4xl italic text-[#a77e7d]">
                        Ve’ Lora
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#34231f]/75 via-[#34231f]/5 to-transparent transition duration-500 group-hover:from-[#34231f]/85" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <p className="vl-kicker mb-2 text-white/75">
                      COLLECTION {String(index + 1).padStart(2, "0")}
                    </p>
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <h3 className="vl-serif text-2xl text-white sm:text-3xl">
                          {category.name}
                        </h3>
                        {category.description && (
                          <p className="mt-2 line-clamp-2 max-w-sm text-xs leading-5 text-white/75">
                            {category.description}
                          </p>
                        )}
                      </div>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 text-xl text-white transition group-hover:rotate-45 group-hover:bg-white group-hover:text-[#604943]">
                        ↗
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {categories.length > 4 && (
            <div className="mt-8 text-center">
              <Link href="/collections" className="vl-button vl-button-light">
                VIEW ALL COLLECTIONS <span>↗</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SINGLE OFFER SPOTLIGHT: centered, details in a modal */}
      <HomepageOfferSpotlight
        offers={homepageOffers}
        products={products}
        offerItems={offerItems}
        offerTiers={offerTiers}
        productTiers={productTiers}
      />

      {/* FEATURED CREATIONS: current offers are automatically highlighted; click for quick view */}
      <section
        id="products"
        className="bg-[#f1e5df] px-5 py-20 sm:px-10 sm:py-28"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-12 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="vl-kicker mb-4 text-[#a78760]">
                FRESH FROM OUR KITCHEN
              </p>
              <h2 className="vl-serif text-4xl tracking-[-.035em] text-[#604943] sm:text-6xl">
                The art of{" "}
                <span className="italic text-[#b27f83]">something sweet.</span>
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-3 text-[9px] font-semibold tracking-[.18em] text-[#795e54] transition hover:text-[#b27f83]"
            >
              DISCOVER ALL CREATIONS <span className="text-lg">↗</span>
            </Link>
          </div>
          {productsError ? (
            <p className="rounded-3xl border border-[#eadbd5] bg-white p-8 text-center text-sm text-[#927c73]">
              Our product list is temporarily unavailable. Please contact us on
              WhatsApp.
            </p>
          ) : displayedProducts.length === 0 ? (
            <p className="rounded-3xl border border-[#eadbd5] bg-white p-8 text-center text-sm text-[#927c73]">
              New creations are being added. Please check back soon.
            </p>
          ) : (
            <HomepageProductShowcase
              products={displayedProducts}
              productTiers={productTiers}
              offerItems={offerItems}
              offers={allActiveOffers}
              offerTiers={offerTiers}
            />
          )}
        </div>
      </section>

      {/* BRAND STORY */}
      <section id="about" className="px-5 py-24 sm:px-10 sm:py-32">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[.95fr_1.05fr] lg:gap-24">
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -left-4 -top-4 h-full w-full border border-[#c4a477]" />
            <div className="vl-image-zoom relative aspect-[.86] overflow-hidden bg-[#eadbd5]">
              <Photo
                src={storyImage}
                alt="Freshly baked pastries"
                sizes="(max-width: 1024px) 90vw, 42vw"
              />
            </div>
            <div className="absolute -bottom-7 -right-4 bg-[#f1e2dc] px-7 py-5 sm:-right-10">
              <p className="vl-serif text-2xl italic text-[#9d7472]">
                With love,
              </p>
              <p className="vl-kicker mt-2 text-[#806b62]">VE’ LORA</p>
            </div>
          </div>
          <div className="pt-4 lg:pt-0">
            <p className="vl-kicker mb-5 text-[#b09167]">
              MORE THAN A LITTLE SOMETHING SWEET
            </p>
            <h2 className="vl-serif text-5xl leading-[1.04] tracking-[-.04em] text-[#604943] sm:text-6xl">
              Made for the moments{" "}
              <span className="italic text-[#b27f83]">that matter.</span>
            </h2>
            <div className="my-8 h-px w-20 bg-[#b99a68]" />
            <p className="max-w-lg text-sm leading-8 text-[#806b62]">
              At Ve’ Lora, we believe the sweetest memories are often made
              around the table. A celebration cake, a pastry shared over a
              conversation, or a small treat just because — every creation is an
              invitation to make an ordinary moment feel special.
            </p>
            <p className="mt-5 max-w-lg text-sm leading-8 text-[#806b62]">
              Our world is not just about sweets. It is about beautiful bakery
              and patisserie creations, thoughtful details and the joy of
              sharing something lovely.
            </p>
            <a
              href={whatsappLink(
                "Hello Ve' Lora! I'd love to know more about your creations.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-4 border-b border-[#b99a68] pb-3 text-[9px] font-semibold tracking-[.18em] text-[#795e54] transition hover:gap-6"
            >
              GET TO KNOW VE’ LORA <span className="text-lg">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* PREMIUM CUSTOMER REVIEWS */}
      <HomepageReviews
        reviews={homepageReviews}
        averageRating={averageReviewRating}
        totalReviews={totalReviewCount}
      />

      {/* BRAND PROMISE */}
      <section className="relative overflow-hidden bg-[#604943] px-5 py-20 text-center text-[#fff8f0] sm:px-10 sm:py-28">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-20 -bottom-28 h-96 w-96 rounded-full border border-white/10" />
        <div className="relative mx-auto max-w-4xl">
          <p className="vl-kicker mb-6 text-[#d8bd91]">THE VE’ LORA FEELING</p>
          <h2 className="vl-serif text-4xl leading-tight tracking-[-.03em] sm:text-6xl">
            A little beauty.
            <br />
            <span className="italic text-[#e4bfc0]">A lasting memory.</span>
          </h2>
          <p className="mx-auto mt-7 max-w-xl text-sm leading-8 text-[#e8d8cf]">
            For birthdays, celebrations, thoughtful gifts or a simple
            treat-yourself day — let’s make your next moment deliciously
            memorable.
          </p>
          <a
            href={whatsappLink("Hello Ve' Lora! I'd like to discuss an order.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex min-h-12 items-center gap-4 rounded-full bg-[#fff8f0] px-7 text-[9px] font-bold tracking-[.17em] !text-[#604943] transition-all duration-300 hover:-translate-y-1 hover:bg-[#e7c9c5] hover:!text-[#493832]"
          >
            LET’S CREATE YOUR MOMENT
            <span className="text-lg !text-[#604943]">↗</span>
          </a>
        </div>
      </section>

      {/* CONTACT & LOCAL BUSINESS SEO */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="relative overflow-hidden bg-[#f8eee9] px-5 py-20 sm:px-10 sm:py-28"
      >
        <div className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full border border-[#c6a77b]/20" />
        <div className="pointer-events-none absolute -left-32 bottom-0 h-96 w-96 rounded-full border border-[#c6a77b]/20" />

        <div className="relative mx-auto max-w-[1200px]">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <p className="vl-kicker mb-5 text-[#a78760]">
              WE’RE CLOSER THAN YOU THINK
            </p>

            <h2
              id="contact-heading"
              className="vl-serif text-4xl leading-tight tracking-[-.035em] text-[#604943] sm:text-5xl lg:text-6xl"
            >
              Visit Ve’ Lora Bakes
              <span className="mt-2 block italic text-[#b27f83]">
                in Thambutthegama.
              </span>
            </h2>

            <div className="mx-auto my-7 h-px w-20 bg-[#b99a68]" />

            <p className="mx-auto max-w-2xl text-sm leading-8 text-[#806b62]">
              Looking for beautiful cakes, delicious pastries or delightful
              bakery creations in Thambutthegama? We’d love to hear from you.
              Contact Ve’ Lora Bakery & Patisserie to discuss your orders,
              celebrations and special requests.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
            {/* BUSINESS INFORMATION */}
            <div className="flex flex-col justify-between border border-[#e7d8ce] bg-[#fffaf7] p-7 sm:p-10">
              <div>
                <p className="vl-kicker mb-5 text-[#b09167]">LET’S CONNECT</p>

                <h3 className="vl-serif text-3xl leading-tight text-[#604943] sm:text-4xl">
                  We’re always happy
                  <span className="block italic text-[#b27f83]">
                    to hear from you.
                  </span>
                </h3>

                <p className="mt-5 text-sm leading-7 text-[#8c776c]">
                  Whether you’re planning a celebration, looking for a delicious
                  treat or simply have a question, get in touch with our team.
                </p>

                <div className="mt-9 space-y-6">
                  <a
                    href={whatsappLink(
                      "Hello Ve' Lora! I'd like to make an enquiry.",
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-4"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1e2dc] text-lg text-[#9d7472] transition group-hover:bg-[#604943] group-hover:text-white">
                      ↗
                    </span>
                    <span>
                      <span className="vl-kicker block text-[#a78760]">
                        WHATSAPP
                      </span>
                      <span className="mt-1 block text-sm text-[#604943]">
                        076 447 0582
                      </span>
                    </span>
                  </a>

                  <a
                    href="tel:+94764470582"
                    className="group flex items-start gap-4"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1e2dc] text-lg text-[#9d7472] transition group-hover:bg-[#604943] group-hover:text-white">
                      ☎
                    </span>
                    <span>
                      <span className="vl-kicker block text-[#a78760]">
                        CALL US
                      </span>
                      <span className="mt-1 block text-sm text-[#604943]">
                        +94 76 447 0582
                      </span>
                    </span>
                  </a>

                  <a
                    href="mailto:velorabakes.lk@gmail.com"
                    className="group flex items-start gap-4"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1e2dc] text-lg text-[#9d7472] transition group-hover:bg-[#604943] group-hover:text-white">
                      ✉
                    </span>
                    <span>
                      <span className="vl-kicker block text-[#a78760]">
                        EMAIL
                      </span>
                      <span className="mt-1 block break-all text-sm text-[#604943]">
                        velorabakes.lk@gmail.com
                      </span>
                    </span>
                  </a>

                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1e2dc] text-lg text-[#9d7472]">
                      ⌖
                    </span>
                    <div>
                      <span className="vl-kicker block text-[#a78760]">
                        OUR LOCATION
                      </span>
                      <address className="mt-1 text-sm not-italic leading-7 text-[#604943]">
                        No.203, 1st Lane,
                        <br />
                        Nallacchiya,
                        <br />
                        Thambutthegama,
                        <br />
                        Sri Lanka.
                      </address>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-10 border-t border-[#eadbd5] pt-7">
                <p className="vl-kicker mb-4 text-[#a78760]">
                  FOLLOW OUR JOURNEY
                </p>

                <a
                  href="https://www.facebook.com/profile.php?id=61598068468924"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Ve' Lora Bakery and Patisserie on Facebook"
                  className="inline-flex min-h-11 items-center gap-3 rounded-full border border-[#d9c4b8] px-5 text-[9px] font-semibold tracking-[.16em] text-[#604943] transition hover:border-[#604943] hover:bg-[#604943] hover:text-white"
                >
                  FACEBOOK PAGE
                  <span className="text-base">↗</span>
                </a>
              </div>
            </div>

            {/* GOOGLE MAPS LOCATION */}
            <div className="flex flex-col overflow-hidden border border-[#e7d8ce] bg-[#fffaf7]">
              <div className="p-7 sm:p-9">
                <p className="vl-kicker mb-4 text-[#a78760]">
                  FIND YOUR WAY TO US
                </p>

                <h3 className="vl-serif text-3xl text-[#604943] sm:text-4xl">
                  Ve’ Lora Bakes
                </h3>

                <p className="mt-2 text-xs tracking-wide text-[#927c73]">
                  Thambutthegama · Sri Lanka
                </p>

                <p className="mt-5 max-w-lg text-sm leading-7 text-[#8c776c]">
                  Find our bakery and patisserie in Nallacchiya, Thambutthegama.
                  We look forward to welcoming you.
                </p>
              </div>

              <div className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden bg-[#eadbd5] sm:min-h-[320px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,250,247,.8),rgba(234,219,213,.35))]" />

                <div className="relative px-6 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#c6a77b]/50 bg-[#fffaf7] text-3xl text-[#b27f83] shadow-lg">
                    ⌖
                  </div>

                  <p className="vl-serif mt-5 text-2xl text-[#604943]">
                    Visit Our Location
                  </p>

                  <p className="mt-2 text-xs text-[#806b62]">
                    No.203, 1st Lane, Nallachchiya
                  </p>

                  <p className="mt-1 text-xs text-[#806b62]">
                    Thambutthegama, Sri Lanka
                  </p>

                  <a
                    href="https://share.google/ItpGKloH81xqRwfJV"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vl-button mt-7"
                  >
                    OPEN GOOGLE MAPS <span>↗</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#e7d8ce] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <p className="text-xs text-[#8c776c]">
                  Ve' Lora Bakes - Thambutthegama
                </p>

                <a
                  href="https://share.google/ItpGKloH81xqRwfJV"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[9px] font-semibold tracking-[.16em] text-[#9d7472] transition hover:text-[#604943]"
                >
                  GET DIRECTIONS ↗
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 text-center">
            <p className="vl-serif text-xl italic text-[#927367]">
              Ve’ Lora — A World of Taste & Delight.
            </p>
          </div>
        </div>
      </section>

      {/* FLOATING WHATSAPP */}
      <a
        href={whatsappLink("Hello Ve' Lora! I'd like to make an enquiry.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Ve' Lora on WhatsApp"
        className="fixed bottom-5 right-5 z-[100] flex items-center gap-2 rounded-full bg-[#287b55] px-4 py-3 text-white shadow-[0_12px_35px_rgba(40,123,85,.28)] transition hover:-translate-y-1 hover:bg-[#206b49] sm:bottom-7 sm:right-7"
      >
        <svg
          viewBox="0 0 32 32"
          className="h-6 w-6"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16 .5A15.5 15.5 0 0 0 2.7 24l-2 7.2 7.4-1.9A15.5 15.5 0 1 0 16 .5Zm0 28.2a12.6 12.6 0 0 1-6.4-1.7l-.5-.3-4.4 1.1 1.2-4.3-.3-.5A12.7 12.7 0 1 1 16 28.7Zm7-9.5c-.4-.2-2.1-1-2.4-1.1-.3-.1-.6-.2-.8.2-.3.4-.9 1.1-1.1 1.3-.2.2-.4.3-.8.1-.4-.2-1.5-.6-2.9-1.8-1.1-1-1.8-2.1-2-2.5-.2-.4 0-.6.2-.8l.6-.7.4-.6c.1-.2.1-.5 0-.7l-1.1-2.7c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.5 1.5 3.8c.2.2 2.6 4 6.3 5.6 3.7 1.5 3.7 1 4.4.9.7-.1 2.1-.9 2.4-1.8.3-.9.3-1.7.2-1.8-.1-.2-.3-.3-.7-.5Z" />
        </svg>
        <span className="text-[10px] font-semibold tracking-wider">
          WHATSAPP
        </span>
      </a>
    </main>
  );
}
