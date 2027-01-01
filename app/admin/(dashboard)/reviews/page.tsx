import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import ReviewActions from "./review-actions";
import ReviewDetailsModal from "./review-details-modal";
import InvitationForm from "./invitation-form";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{
    search?: string;
    status?: string;
  }>;
};

type ReviewPhoto = {
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  signedUrl: string | null;
};

type Review = {
  id: string;
  invitation_id: string;
  customer_name: string;
  rating: number;
  review_text: string;
  status: "published" | "unpublished";
  submitted_at: string;
  updated_at: string;
  published_at: string | null;
  customer_review_photos: ReviewPhoto[];
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function RatingStars({ rating }: { rating: number }) {
  const safeRating = Math.min(5, Math.max(0, rating));

  return (
    <span
      className="whitespace-nowrap text-sm tracking-wide text-[#c69b45]"
      aria-label={`${safeRating} out of 5 stars`}
    >
      {"★".repeat(safeRating)}
      <span className="text-[#e9ded4]">{"★".repeat(5 - safeRating)}</span>
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const published = status === "published";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        published
          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
          : "border-orange-100 bg-orange-50 text-orange-700"
      }`}
    >
      {published ? "Published" : "Unpublished"}
    </span>
  );
}

function ReviewPhotoPreview({ photos }: { photos: ReviewPhoto[] }) {
  if (!photos.length) return null;

  const photo = photos[0];

  if (!photo.signedUrl) {
    return (
      <p className="mt-3 text-xs text-orange-600">Photo preview unavailable.</p>
    );
  }

  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#a28d83]">
        Customer Photo
      </p>

      <a
        href={photo.signedUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open customer review photo"
        className="inline-block overflow-hidden rounded-xl border border-[#eadfd9] bg-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.signedUrl}
          alt={photo.alt_text || "Customer review photo"}
          className="h-28 w-28 object-cover transition duration-300 hover:scale-105 sm:h-32 sm:w-32"
          loading="lazy"
        />
      </a>

      <p className="mt-1 text-[11px] text-[#a28d83]">
        Click to view full photo
      </p>
    </div>
  );
}

function ReviewEditButton({ review }: { review: Review }) {
  const photo = review.customer_review_photos[0];

  return (
    <ReviewDetailsModal
      review={{
        id: review.id,
        customer_name: review.customer_name,
        rating: review.rating,
        review_text: review.review_text,
        status: review.status,
        submitted_at: review.submitted_at,
        photoUrl: photo?.signedUrl ?? null,
        photoAlt: photo?.alt_text ?? null,
      }}
    />
  );
}

export default async function ReviewsPage({ searchParams }: Props) {
  const params = await searchParams;

  const search = (params.search ?? "").trim();
  const requestedStatus = params.status ?? "all";

  const selectedStatus = ["all", "published", "unpublished"].includes(
    requestedStatus,
  )
    ? requestedStatus
    : "all";

  // Admin authentication
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/admin/login?error=unauthorized");
  }

  // Load active products for the review invitation form using Supabase.
  const { data: productRows, error: productsLoadError } = await supabase
    .from("products")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (productsLoadError) {
    console.error(
      "Review invitation products loading error:",
      productsLoadError,
    );
    throw new Error("Unable to load products for review invitations.");
  }

  const invitationProducts = (productRows ?? []) as {
    id: string;
    name: string;
  }[];

  // Load reviews and their associated private photos using Supabase.
  let reviews: Review[] = [];
  let loadError: string | null = null;

  try {
    const { data: reviewRows, error: reviewsLoadError } = await supabase
      .from("customer_reviews")
      .select(
        `
        id,
        invitation_id,
        customer_name,
        rating,
        review_text,
        status,
        submitted_at,
        updated_at,
        published_at,
        customer_review_photos (
          storage_path,
          alt_text,
          sort_order
        )
      `,
      )
      .order("submitted_at", { ascending: false })
      .order("sort_order", {
        referencedTable: "customer_review_photos",
        ascending: true,
      });

    if (reviewsLoadError) {
      throw reviewsLoadError;
    }

    type ReviewRow = {
      id: string;
      invitation_id: string;
      customer_name: string;
      rating: number;
      review_text: string;
      status: "published" | "unpublished";
      submitted_at: string;
      updated_at: string;
      published_at: string | null;
      customer_review_photos: {
        storage_path: string;
        alt_text: string | null;
        sort_order: number;
      }[];
    };

    const rows = (reviewRows ?? []) as unknown as ReviewRow[];

    // Private photo signed URLs.
    const adminClient = createAdminClient();

    reviews = await Promise.all(
      rows.map(async (review) => {
        const photos = await Promise.all(
          (review.customer_review_photos ?? []).map(async (photo) => {
            try {
              const { data, error } = await adminClient.storage
                .from("review-photos")
                .createSignedUrl(photo.storage_path, 3600);

              if (error) {
                console.error("Review photo signed URL error:", error);
              }

              return {
                ...photo,
                signedUrl: data?.signedUrl ?? null,
              };
            } catch (error) {
              console.error("Review photo URL generation failed:", error);

              return {
                ...photo,
                signedUrl: null,
              };
            }
          }),
        );

        return {
          id: review.id,
          invitation_id: review.invitation_id,
          customer_name: review.customer_name,
          rating: Number(review.rating),
          review_text: review.review_text,
          status: review.status,
          submitted_at: review.submitted_at,
          updated_at: review.updated_at,
          published_at: review.published_at,
          customer_review_photos: photos,
        };
      }),
    );
  } catch (error) {
    console.error("Admin reviews loading error:", error);

    loadError = "Unable to load customer reviews. Please try again.";
  }

  // Statistics
  const counts = {
    total: reviews.length,

    published: reviews.filter((review) => review.status === "published").length,

    unpublished: reviews.filter((review) => review.status === "unpublished")
      .length,

    average:
      reviews.length > 0
        ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) /
          reviews.length
        : 0,
  };

  // Search and filters
  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      !search ||
      review.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      review.review_text.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      selectedStatus === "all" || review.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Total Reviews",
      value: counts.total,
      icon: "☆",
      color: "bg-[#f8e8ed] text-[#a45f78]",
    },
    {
      label: "Published",
      value: counts.published,
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Unpublished",
      value: counts.unpublished,
      icon: "◷",
      color: "bg-orange-50 text-orange-700",
    },
    {
      label: "Average Rating",
      value: counts.average.toFixed(1),
      icon: "★",
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      {/* Header */}
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
          Customer Experience
        </p>

        <h1 className="mt-2 font-serif text-2xl text-[#59433f] sm:text-3xl">
          Customer Reviews
        </h1>

        <p className="mt-2 text-sm text-[#947d72]">
          View and manage customer feedback for Ve&apos; Lora.
        </p>
      </header>

      {/* CREATE CUSTOMER REVIEW INVITATION */}
      <InvitationForm
        products={invitationProducts.map((product) => ({
          id: product.id,
          name: product.name,
        }))}
      />

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#eadfd9] bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#947d72] sm:text-sm">
                {stat.label}
              </p>

              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${stat.color}`}
              >
                {stat.icon}
              </span>
            </div>

            <p className="mt-3 font-serif text-2xl text-[#59433f] sm:text-3xl">
              {stat.value}
            </p>

            {stat.label === "Average Rating" && (
              <RatingStars rating={Math.round(counts.average)} />
            )}
          </div>
        ))}
      </section>

      {/* Search and Filters */}
      <form
        action="/admin/reviews"
        method="GET"
        className="rounded-2xl border border-[#eadfd9] bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search customer or review..."
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm text-[#59433f] outline-none placeholder:text-[#b19b91] focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed]"
          />

          <select
            name="status"
            defaultValue={selectedStatus}
            className="min-h-12 rounded-xl border border-[#eadfd9] bg-white px-4 text-sm text-[#806f68] outline-none focus:border-[#c58b9c] sm:min-w-44"
          >
            <option value="all">All Reviews</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
          </select>

          <button
            type="submit"
            className="min-h-12 rounded-xl bg-[#8e7067] px-6 text-sm font-semibold text-white transition hover:bg-[#765950]"
          >
            Apply Filters
          </button>

          <Link
            href="/admin/reviews"
            className="flex min-h-12 items-center justify-center rounded-xl px-4 text-sm font-medium text-[#a45f78] transition hover:bg-[#faf1f3]"
          >
            Clear
          </Link>
        </div>
      </form>

      {/* Reviews List */}
      <section className="overflow-hidden rounded-2xl border border-[#eadfd9] bg-white shadow-sm">
        <div className="border-b border-[#f0e7e2] px-5 py-5">
          <h2 className="font-serif text-lg text-[#59433f]">
            Customer Feedback
          </h2>

          <p className="mt-1 text-xs text-[#a28d83]">
            {filteredReviews.length} reviews found
          </p>
        </div>

        {loadError ? (
          <div className="p-8 text-center">
            <p className="font-semibold text-red-600">
              Unable to load reviews.
            </p>

            <p className="mt-2 text-sm text-[#947d72]">{loadError}</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#faf1f3] font-serif text-3xl text-[#a45f78]">
              ☆
            </div>

            <h3 className="mt-5 font-serif text-xl text-[#59433f]">
              No Reviews Found
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#947d72]">
              {search || selectedStatus !== "all"
                ? "Try changing your search or filters."
                : "Customer reviews will appear here once customers submit their feedback."}
            </p>

            {(search || selectedStatus !== "all") && (
              <Link
                href="/admin/reviews"
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#eadfd9] px-5 text-sm font-semibold text-[#80675d]"
              >
                Clear Filters
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#faf7f4] text-xs uppercase tracking-wider text-[#a28d83]">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Rating</th>
                    <th className="px-5 py-4">Review</th>
                    <th className="px-5 py-4">Submitted</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f2eae5]">
                  {filteredReviews.map((review) => (
                    <tr
                      key={review.id}
                      className="align-top transition hover:bg-[#fffdfb]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#59433f]">
                          {review.customer_name}
                        </p>

                        <ReviewPhotoPreview
                          photos={review.customer_review_photos}
                        />
                      </td>

                      <td className="px-5 py-4">
                        <RatingStars rating={review.rating} />

                        <p className="mt-1 text-xs text-[#a28d83]">
                          {review.rating}/5
                        </p>
                      </td>

                      <td className="max-w-md px-5 py-4">
                        <p className="line-clamp-4 whitespace-pre-wrap break-words text-sm leading-6 text-[#806f68]">
                          {review.review_text}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#947d72]">
                        {formatDate(review.submitted_at)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={review.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex min-w-48 flex-col items-end gap-3">
                          <ReviewEditButton review={review} />

                          <ReviewActions
                            reviewId={review.id}
                            status={review.status}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile and Tablet Cards */}
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:hidden">
              {filteredReviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-[#eee3dc] bg-[#fffdfb] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-[#59433f]">
                        {review.customer_name}
                      </h3>

                      <p className="mt-1 text-xs text-[#a28d83]">
                        {formatDate(review.submitted_at)}
                      </p>
                    </div>

                    <StatusBadge status={review.status} />
                  </div>

                  <div className="mt-4">
                    <RatingStars rating={review.rating} />

                    <span className="ml-2 text-xs text-[#a28d83]">
                      {review.rating}/5
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[#806f68]">
                    {review.review_text}
                  </p>

                  <ReviewPhotoPreview photos={review.customer_review_photos} />

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e7e2] pt-3">
                    <ReviewEditButton review={review} />

                    <ReviewActions
                      reviewId={review.id}
                      status={review.status}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
