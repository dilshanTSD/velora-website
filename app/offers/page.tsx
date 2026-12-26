import Link from "next/link";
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
  priority: number;
};

function formatDate(value: string | null) {
  if (!value) return null;

  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function getOfferPeriod(offer: Offer) {
  if (offer.starts_at && offer.ends_at) {
    return `${formatDate(offer.starts_at)} – ${formatDate(offer.ends_at)}`;
  }

  if (offer.ends_at) {
    return `Until ${formatDate(offer.ends_at)}`;
  }

  if (offer.starts_at) {
    return `From ${formatDate(offer.starts_at)}`;
  }

  return "Available for a limited time";
}

function whatsappLink(title: string) {
  const message = `Hello Ve' Lora! 🌸

I'm interested in your offer: ${title}

Could you please share more details?`;

  return `https://wa.me/94764470582?text=${encodeURIComponent(message)}`;
}

export default async function OffersPage() {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: offerRows, error } = await supabase
    .from("offers")
    .select(
      "id, title, slug, subtitle, description, campaign_name, offer_type, starts_at, ends_at, banner_image_url, mobile_banner_image_url, terms_conditions, priority",
    )
    .eq("status", "published")
    .eq("show_on_offers_page", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false });

  const offers = (offerRows ?? []) as Offer[];

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#fff9f6] text-[#493b37]">
      {/* SOFT LUXURY BACKGROUND — scoped to this page only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-48 top-[8%] h-[520px] w-[520px] rounded-full bg-[#efc9ce]/35 blur-[110px]" />
        <div className="absolute -right-48 top-[35%] h-[600px] w-[600px] rounded-full bg-[#e8d1b4]/30 blur-[120px]" />
        <div className="absolute -left-40 bottom-[5%] h-[500px] w-[500px] rounded-full bg-[#f3d9d5]/35 blur-[110px]" />
        <div className="absolute right-[15%] bottom-[15%] h-[350px] w-[350px] rounded-full bg-[#d9c5a7]/20 blur-[100px]" />
      </div>
      {/* HERO */}
      <section className="relative isolate overflow-hidden border-b border-[#eadbd5] bg-gradient-to-br from-[#f8e9e6] via-[#fffaf7] to-[#f1e4d9] px-5 py-20 text-center sm:py-24 md:py-28">
        <div className="pointer-events-none absolute -left-24 -top-20 -z-10 h-80 w-80 rounded-full bg-[#e9c2c0]/35 blur-3xl motion-safe:animate-pulse" />

        <div className="pointer-events-none absolute -bottom-28 -right-20 -z-10 h-96 w-96 rounded-full bg-[#d7b58a]/25 blur-3xl motion-safe:animate-pulse" />

        <div className="relative mx-auto max-w-4xl">
          <div className="mb-6 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-[#c6a46a]" />
            <span className="text-xl text-[#c49b83]">✿</span>
            <span className="h-px w-10 bg-[#c6a46a]" />
          </div>

          <p className="text-[9px] font-medium uppercase tracking-[0.38em] text-[#ad8170] sm:text-[10px]">
            SOMETHING SPECIAL FOR YOU
          </p>

          <h1 className="mt-6 font-serif text-5xl leading-tight text-[#795d58] sm:text-6xl md:text-7xl">
            Special Offers
            <span className="mt-2 block text-3xl italic text-[#b18475] sm:text-4xl md:text-5xl">
              & Little Surprises
            </span>
          </h1>

          <div className="gold-divider my-7" />

          <p className="mx-auto max-w-xl text-sm leading-8 text-[#92796e] sm:text-base">
            Discover our special moments, delightful promotions and little
            treats prepared with love, just for you.
          </p>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[#a58a7d]">
            <Link href="/" className="transition hover:text-[#966c59]">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#765548]">Special Offers</span>
          </div>
        </div>
      </section>

      {/* OFFERS */}
      <section className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-[9px] font-medium tracking-[0.35em] text-[#b18a77] sm:text-[10px]">
              A LITTLE EXTRA HAPPINESS
            </p>

            <h2 className="mt-4 font-serif text-3xl text-[#795d58] sm:text-4xl md:text-5xl">
              Our Current Delights
            </h2>

            <div className="gold-divider my-6" />

            <p className="mx-auto max-w-lg text-sm leading-7 text-[#927c73]">
              Explore what we have specially prepared for you. Every offer comes
              with a little touch of Ve&apos; Lora love.
            </p>
          </div>

          {error ? (
            <div className="rounded-3xl border border-[#eadbd5] bg-white px-6 py-16 text-center shadow-sm">
              <h3 className="font-serif text-3xl text-[#795d58]">
                Something went wrong
              </h3>
              <p className="mt-4 text-sm text-[#927c73]">
                We couldn&apos;t load our offers right now. Please visit us
                again soon.
              </p>
            </div>
          ) : offers.length === 0 ? (
            <div className="relative overflow-hidden rounded-[28px] border border-[#eadbd5] bg-gradient-to-br from-[#fff1ee] via-white to-[#f6e9df] px-6 py-20 text-center shadow-sm">
              <div className="pointer-events-none absolute -left-8 top-0 font-serif text-8xl text-[#e6c9c4]/40">
                ❀
              </div>

              <div className="pointer-events-none absolute -bottom-5 -right-5 font-serif text-8xl text-[#e6c9c4]/40">
                ✿
              </div>

              <div className="relative">
                <span className="text-4xl text-[#c49b83]">✧</span>

                <h3 className="mt-5 font-serif text-3xl text-[#795d58] sm:text-4xl">
                  Sweet Surprises Are on Their Way
                </h3>

                <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#927c73]">
                  We are preparing something lovely for you. Check back soon for
                  our latest offers and special treats.
                </p>

                <Link href="/products" className="luxury-button mt-8">
                  EXPLORE OUR PRODUCTS
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-14 md:space-y-20">
              {offers.map((offer, index) => {
                const desktopImage = offer.banner_image_url;
                const mobileImage = offer.mobile_banner_image_url;

                return (
                  <article
                    key={offer.id}
                    className="group overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_12px_45px_rgba(111,75,61,0.09)] ring-1 ring-[#eadbd5]/80 backdrop-blur-sm transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_65px_rgba(111,75,61,0.15)] motion-reduce:transition-none"
                  >
                    {/* OFFER BANNER */}
                    {(desktopImage || mobileImage) && (
                      <div className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(233,194,192,0.42),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(215,181,138,0.32),transparent_48%),linear-gradient(135deg,#fff7f3,#fffaf7_48%,#f4e8df)] px-4 py-7 sm:px-6 md:px-8 lg:px-10 lg:py-12">
                        <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-[#e9c2c0]/30 blur-3xl" />
                        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#d7b58a]/25 blur-3xl" />

                        <div className="relative mx-auto grid max-w-7xl items-center gap-5 lg:grid-cols-[1fr_minmax(280px,380px)_1fr] lg:gap-8">
                          {/* LEFT DECORATIVE PANEL */}
                          <div className="hidden flex-col items-center justify-center px-3 text-center lg:flex">
                            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#c6a46a]/50 bg-white/60 text-3xl text-[#bd9295] shadow-sm">
                              ✿
                            </div>

                            <p className="text-[9px] tracking-[0.3em] text-[#b49470]">
                              A LITTLE MORE SWEETNESS
                            </p>

                            <h3 className="mt-5 max-w-xs font-serif text-3xl leading-tight text-[#795d58]">
                              Every Moment Deserves Something Special.
                            </h3>

                            <div className="my-6 h-px w-14 bg-[#c6a46a]" />

                            <p className="max-w-[230px] text-xs leading-7 text-[#927c73]">
                              Thoughtfully prepared creations to make your
                              celebrations even more delightful.
                            </p>

                            <p className="mt-8 font-serif text-xl italic text-[#a98279]">
                              Made with love.
                            </p>

                            <div className="mt-6 flex gap-3 text-sm text-[#c6a46a]">
                              <span>✧</span>
                              <span>❀</span>
                              <span>✧</span>
                            </div>
                          </div>

                          {/* CENTER ORIGINAL BANNER */}
                          <div className="relative mx-auto w-full max-w-[380px]">
                            <div className="absolute -inset-3 rounded-2xl border border-[#c6a46a]/35" />

                            <div className="relative overflow-hidden rounded-xl border-[5px] border-white bg-white shadow-[0_18px_50px_rgba(73,59,55,0.16)] transition duration-500 group-hover:shadow-[0_25px_65px_rgba(73,59,55,0.20)]">
                              {mobileImage && (
                                <div
                                  className={
                                    desktopImage ? "md:hidden" : "block"
                                  }
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={mobileImage}
                                    alt={`${offer.title} mobile banner`}
                                    className="block h-auto w-full object-contain"
                                  />
                                </div>
                              )}

                              {desktopImage && (
                                <div
                                  className={
                                    mobileImage ? "hidden md:block" : "block"
                                  }
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={desktopImage}
                                    alt={`${offer.title} banner`}
                                    className="block h-auto w-full object-contain"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="mt-5 flex items-center justify-center gap-3">
                              <span className="h-px w-7 bg-[#c6a46a]/70" />
                              <span className="text-[8px] tracking-[0.3em] text-[#a98279]">
                                VE&apos; LORA SPECIAL COLLECTION
                              </span>
                              <span className="h-px w-7 bg-[#c6a46a]/70" />
                            </div>
                          </div>

                          {/* RIGHT DECORATIVE PANEL */}
                          <div className="hidden flex-col items-center justify-center px-3 text-center lg:flex">
                            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#c6a46a]/50 bg-white/60 text-3xl text-[#bd9295] shadow-sm">
                              ♡
                            </div>

                            <p className="text-[9px] tracking-[0.3em] text-[#b49470]">
                              YOUR CELEBRATION, OUR CREATION
                            </p>

                            <h3 className="mt-5 max-w-xs font-serif text-3xl leading-tight text-[#795d58]">
                              Let&apos;s Make It Delightful.
                            </h3>

                            <div className="my-6 h-px w-14 bg-[#c6a46a]" />

                            <p className="max-w-[230px] text-xs leading-7 text-[#927c73]">
                              Have a question about this special offer? We would
                              love to help you.
                            </p>

                            <a
                              href={whatsappLink(offer.title)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#c6a46a] bg-white/70 px-5 py-3 text-[9px] tracking-widest text-[#806b62] shadow-sm transition duration-300 hover:-translate-y-1 hover:bg-[#806b62] hover:text-white"
                            >
                              <span>♡</span>
                              CHAT WITH US
                            </a>

                            <p className="mt-7 font-serif text-lg italic text-[#a98279]">
                              A World of Taste & Delight.
                            </p>
                          </div>
                        </div>

                        {/* MOBILE BRAND DETAIL */}
                        <div className="mt-6 flex items-center justify-center gap-3 lg:hidden">
                          <span className="text-[#c6a46a]">✧</span>
                          <span className="text-[8px] tracking-[0.25em] text-[#a98279]">
                            MADE WITH LOVE · VE&apos; LORA
                          </span>
                          <span className="text-[#c6a46a]">✧</span>
                        </div>
                      </div>
                    )}

                    {/* OFFER DETAILS */}
                    <div className="relative px-6 py-8 sm:px-9 sm:py-10 md:px-12 md:py-12">
                      <div className="pointer-events-none absolute right-7 top-4 font-serif text-6xl text-[#f2e5df] sm:right-10">
                        {index % 2 === 0 ? "❀" : "✿"}
                      </div>

                      <div className="relative mx-auto max-w-4xl">
                        {offer.campaign_name && (
                          <p className="text-[9px] font-medium uppercase tracking-[0.32em] text-[#b18a77] sm:text-[10px]">
                            {offer.campaign_name}
                          </p>
                        )}

                        <h3 className="mt-3 font-serif text-3xl leading-tight text-[#795d58] sm:text-4xl">
                          {offer.title}
                        </h3>

                        {offer.subtitle && (
                          <p className="mt-4 font-serif text-lg italic text-[#ad8170] sm:text-xl">
                            {offer.subtitle}
                          </p>
                        )}

                        <div className="my-6 h-px w-16 bg-[#c6a46a]" />

                        {offer.description && (
                          <p className="max-w-3xl whitespace-pre-line text-sm leading-8 text-[#92796e]">
                            {offer.description}
                          </p>
                        )}

                        <div className="mt-7 flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#eadbd5] bg-[#fff7f3] px-4 py-2.5 text-[10px] tracking-wide text-[#967c70]">
                            <span className="text-[#c6a46a]">✧</span>
                            {getOfferPeriod(offer)}
                          </span>
                        </div>

                        {offer.terms_conditions && (
                          <details className="mt-6 max-w-2xl rounded-xl border border-[#f0e5df] bg-[#fffaf7] px-5 py-4">
                            <summary className="cursor-pointer text-xs font-medium tracking-wide text-[#a47b66] transition hover:text-[#765548]">
                              VIEW TERMS & CONDITIONS
                            </summary>

                            <p className="mt-4 whitespace-pre-line text-xs leading-7 text-[#927c73]">
                              {offer.terms_conditions}
                            </p>
                          </details>
                        )}

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                          <Link
                            href={`/offers/${offer.slug}`}
                            className="inline-flex items-center justify-center gap-3 rounded-full border border-[#c6a46a] bg-[#fffaf7] px-7 py-4 text-[9px] font-medium tracking-[0.18em] text-[#806b62] transition duration-300 hover:-translate-y-0.5 hover:bg-[#f7eee8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6a46a] focus-visible:ring-offset-2"
                          >
                            VIEW OFFER DETAILS
                            <span className="text-base">↗</span>
                          </Link>
                          <a
                            href={whatsappLink(offer.title)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-3 rounded-full bg-[#806b62] px-8 py-4 text-[9px] font-medium tracking-[0.18em] text-white shadow-[0_8px_22px_rgba(128,107,98,0.22)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#a88768] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6a46a] focus-visible:ring-offset-2"
                          >
                            ENQUIRE ABOUT THIS OFFER
                            <span className="text-base">→</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="relative isolate overflow-hidden border-t border-[#eadbd5] bg-gradient-to-r from-[#f8e9e6] via-[#fffaf7] to-[#f8e9e6] px-5 py-20 text-center sm:py-24">
        <div className="pointer-events-none absolute -left-20 top-0 -z-10 h-64 w-64 rounded-full bg-[#e9c2c0]/30 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-20 -right-20 -z-10 h-72 w-72 rounded-full bg-[#d7b58a]/25 blur-3xl" />

        <div className="relative mx-auto max-w-3xl">
          <div className="gold-divider mb-7" />

          <span className="text-3xl text-[#c49b83]">✧</span>

          <h2 className="mt-5 font-serif text-3xl leading-tight text-[#795d58] sm:text-4xl md:text-5xl">
            Made With Love,
            <span className="mt-2 block italic text-[#b18475]">
              Just For You.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-lg text-sm leading-8 text-[#927c73]">
            A little sweetness can make every moment special. Discover something
            beautiful from our collections.
          </p>

          <Link href="/products" className="luxury-button mt-9">
            DISCOVER OUR CREATIONS
          </Link>

          <p className="mt-10 text-[9px] tracking-[0.28em] text-[#ad8979]">
            VE&apos; LORA · BAKERY & PATISSERIE
          </p>

          <p className="mt-3 font-serif text-lg italic text-[#b18a77]">
            A World of Taste & Delight.
          </p>
        </div>
      </section>
    </main>
  );
}
