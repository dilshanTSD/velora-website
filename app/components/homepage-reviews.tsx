"use client";

import Image from "next/image";
import { useRef } from "react";

export type HomepageReview = {
  id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  submitted_at: string;
  photoUrl: string | null;
  photoAlt: string | null;
};

type Props = {
  reviews: HomepageReview[];
  averageRating: number;
  totalReviews: number;
};

function StarRating({
  rating,
  size = "text-sm",
}: {
  rating: number;
  size?: string;
}) {
  return (
    <div
      className={`flex items-center gap-0.5 text-[#bd985d] ${size}`}
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden="true">
          {star <= rating ? "★" : "☆"}
        </span>
      ))}
    </div>
  );
}

function formatReviewDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  return `${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export default function HomepageReviews({
  reviews,
  averageRating,
  totalReviews,
}: Props) {
  const sliderRef = useRef<HTMLDivElement>(null);

  if (!reviews.length) return null;

  function scrollReviews(direction: "left" | "right") {
    sliderRef.current?.scrollBy({
      left: direction === "right" ? 380 : -380,
      behavior: "smooth",
    });
  }

  return (
    <section
      id="customer-love"
      aria-labelledby="reviews-heading"
      className="relative overflow-hidden bg-[#fbf6f1] px-5 py-20 sm:px-10 sm:py-28"
    >
      {/* Decorative details */}
      <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full border border-[#c6a77b]/15" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full border border-[#c6a77b]/15" />

      <div className="relative mx-auto max-w-[1320px]">
        {/* Section heading */}
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <p className="mb-5 text-[9px] font-semibold tracking-[.28em] text-[#a78760]">
            KIND WORDS, SWEET MEMORIES
          </p>

          <h2
            id="reviews-heading"
            className="font-serif text-4xl leading-tight tracking-[-.035em] text-[#604943] sm:text-5xl lg:text-6xl"
          >
            Loved by you.
            <span className="mt-2 block italic text-[#b27f83]">
              Made with love.
            </span>
          </h2>

          <div className="mx-auto my-7 h-px w-20 bg-[#b99a68]" />

          <p className="mx-auto max-w-xl text-sm leading-8 text-[#806b62]">
            Every kind word means the world to us. Here are some lovely
            experiences shared by our Ve’ Lora customers.
          </p>
        </div>

        {/* Rating overview */}
        <div className="mx-auto mb-12 flex max-w-3xl flex-col items-center justify-center gap-5 rounded-2xl border border-[#e9dcd2] bg-white/75 px-6 py-7 shadow-[0_12px_40px_rgba(83,58,48,.045)] sm:flex-row sm:gap-10 sm:py-8">
          <div className="text-center">
            <p className="font-serif text-5xl tracking-tight text-[#604943]">
              {averageRating.toFixed(1)}
            </p>
            <div className="mt-2 flex justify-center">
              <StarRating rating={Math.round(averageRating)} size="text-base" />
            </div>
            <p className="mt-2 text-[9px] font-semibold tracking-[.16em] text-[#a78760]">
              CUSTOMER RATING
            </p>
          </div>

          <div className="hidden h-16 w-px bg-[#e8d9ce] sm:block" />

          <div className="text-center">
            <p className="font-serif text-4xl text-[#604943]">{totalReviews}</p>
            <p className="mt-2 text-[9px] font-semibold tracking-[.16em] text-[#a78760]">
              HAPPY CUSTOMER REVIEWS
            </p>
          </div>
        </div>

        {/* Reviews carousel */}
        <div className="relative">
          <div
            ref={sliderRef}
            className="vl-review-slider flex snap-x snap-mandatory gap-5 overflow-x-auto pb-7"
            aria-label="Customer reviews"
          >
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex w-[88%] min-w-0 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[#eadfd5] bg-[#fffdfa] shadow-[0_12px_35px_rgba(83,58,48,.045)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(83,58,48,.09)] sm:w-[48%] lg:w-[calc(33.333%-14px)]"
              >
                {review.photoUrl && (
                  <div className="relative h-52 overflow-hidden bg-[#f1e5df] sm:h-56">
                    <Image
                      src={review.photoUrl}
                      alt={
                        review.photoAlt ||
                        `Photo shared by ${review.customer_name}`
                      }
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 88vw, (max-width: 1024px) 48vw, 33vw"
                      className="object-cover transition duration-700 hover:scale-105"
                    />

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#493832]/15 to-transparent" />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <StarRating rating={review.rating} />
                    <span className="text-[10px] text-[#ad998b]">
                      {formatReviewDate(review.submitted_at)}
                    </span>
                  </div>

                  <div className="my-5 font-serif text-4xl leading-none text-[#d2b18b]">
                    “
                  </div>

                  <p className="flex-1 whitespace-pre-line break-words text-sm leading-8 text-[#79675e]">
                    {review.review_text}
                  </p>

                  <div className="mt-7 flex items-center gap-3 border-t border-[#eee4dc] pt-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e5d4c8] bg-[#f4e7e2] font-serif text-lg text-[#a47778]">
                      {review.customer_name.trim().charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#604943]">
                        {review.customer_name}
                      </p>
                      <p className="mt-1 text-[9px] tracking-[.13em] text-[#ad998b]">
                        VE’ LORA CUSTOMER
                      </p>
                    </div>

                    <span
                      className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5ece5] text-sm text-[#b09167]"
                      aria-label="Verified published review"
                      title="Published customer review"
                    >
                      ✓
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Navigation */}
          {reviews.length > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[9px] font-semibold tracking-[.16em] text-[#a18b7d]">
                CUSTOMER STORIES · {reviews.length} FEATURED
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => scrollReviews("left")}
                  aria-label="Previous customer reviews"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ddcabb] text-lg text-[#806b62] transition hover:border-[#604943] hover:bg-[#604943] hover:text-white"
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={() => scrollReviews("right")}
                  aria-label="Next customer reviews"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ddcabb] text-lg text-[#806b62] transition hover:border-[#604943] hover:bg-[#604943] hover:text-white"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Closing note */}
        <div className="mt-12 text-center">
          <p className="font-serif text-xl italic text-[#927367] sm:text-2xl">
            Thank you for making us part of your sweetest moments.
          </p>
          <p className="mt-3 text-[9px] font-semibold tracking-[.2em] text-[#b09167]">
            WITH LOVE, VE’ LORA
          </p>
        </div>
      </div>

      <style jsx>{`
        .vl-review-slider {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .vl-review-slider::-webkit-scrollbar {
          display: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .vl-review-slider {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </section>
  );
}
