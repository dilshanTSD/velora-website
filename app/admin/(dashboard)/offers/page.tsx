import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OfferActions from "./offer-actions";

type Props = {
  searchParams: Promise<{
    search?: string;
    status?: string;
  }>;
};

type Offer = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  campaign_name: string | null;
  offer_type: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  banner_image_url: string | null;
  mobile_banner_image_url: string | null;
  terms_conditions: string | null;
  show_on_homepage: boolean;
  show_on_offers_page: boolean;
  show_popup: boolean;
  priority: number;
};

function getOfferStatus(offer: Offer) {
  if (offer.status === "draft") return "Draft";
  if (offer.status === "archived") return "Archived";

  const now = Date.now();
  const start = offer.starts_at ? new Date(offer.starts_at).getTime() : null;
  const end = offer.ends_at ? new Date(offer.ends_at).getTime() : null;

  if (start !== null && start > now) return "Scheduled";
  if (end !== null && end <= now) return "Expired";

  return "Active";
}

function formatDate(value: string | null) {
  if (!value) return "Not set";

  return new Intl.DateTimeFormat("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Active: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Scheduled: "bg-blue-50 text-blue-700 border-blue-100",
    Expired: "bg-orange-50 text-orange-700 border-orange-100",
    Draft: "bg-gray-100 text-gray-600 border-gray-200",
    Archived: "bg-[#f4eaf0] text-[#98748b] border-[#ead8e3]",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        styles[status] ?? styles.Draft
      }`}
    >
      {status}
    </span>
  );
}

export default async function OffersPage({ searchParams }: Props) {
  const params = await searchParams;
  const search = (params.search ?? "").trim();
  const selectedStatus = params.status ?? "all";

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  let query = supabase
    .from("offers")
    .select(
      "id, title, slug, subtitle, description, campaign_name, offer_type, status, starts_at, ends_at, banner_image_url, mobile_banner_image_url, terms_conditions, show_on_homepage, show_on_offers_page, show_popup, priority",
    )
    .order("created_at", { ascending: false });

  if (search) {
    const safeSearch = search.replace(/[,%()]/g, "");
    if (safeSearch) {
      query = query.or(
        `title.ilike.%${safeSearch}%,campaign_name.ilike.%${safeSearch}%`,
      );
    }
  }

  const { data: offers, error } = await query;

  const offerList = (offers ?? []) as Offer[];

  const counts = {
    total: offerList.length,
    active: offerList.filter((o) => getOfferStatus(o) === "Active").length,
    scheduled: offerList.filter((o) => getOfferStatus(o) === "Scheduled")
      .length,
    expired: offerList.filter((o) => getOfferStatus(o) === "Expired").length,
    draft: offerList.filter((o) => getOfferStatus(o) === "Draft").length,
  };

  const filteredOffers =
    selectedStatus === "all"
      ? offerList
      : offerList.filter(
          (offer) =>
            getOfferStatus(offer).toLowerCase() ===
            selectedStatus.toLowerCase(),
        );

  const stats = [
    {
      label: "Total Offers",
      value: counts.total,
      icon: "✧",
      color: "bg-[#f8e8ed] text-[#a45f78]",
    },
    {
      label: "Active Offers",
      value: counts.active,
      icon: "✓",
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Scheduled",
      value: counts.scheduled,
      icon: "◷",
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Expired",
      value: counts.expired,
      icon: "⌁",
      color: "bg-orange-50 text-orange-700",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
            Marketing & Promotions
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[#49372f] sm:text-3xl">
            Offers & Promotions
          </h1>
          <p className="mt-2 text-sm text-[#947d72]">
            Create and manage your Ve&apos; Lora promotional campaigns.
          </p>
        </div>

        <Link
          href="/admin/offers/new"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#b96f7f] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a45f78]"
        >
          <span className="text-lg">+</span>
          Create New Offer
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#eee3dc] bg-white p-4 shadow-sm sm:p-5"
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
            <p className="mt-3 text-2xl font-semibold tabular-nums text-[#49372f] sm:text-3xl">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <form
        action="/admin/offers"
        method="GET"
        className="rounded-2xl border border-[#eee3dc] bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search offers or campaigns..."
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm text-[#49372f] outline-none transition placeholder:text-[#b19b91] focus:border-[#c58b9c] focus:ring-2 focus:ring-[#f8e8ed]"
          />

          <select
            name="status"
            defaultValue={selectedStatus}
            className="min-h-12 rounded-xl border border-[#eadfd9] bg-[#fffdfb] px-4 text-sm text-[#806f68] outline-none focus:border-[#c58b9c] sm:min-w-48"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="scheduled">Scheduled</option>
            <option value="expired">Expired</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <button
            type="submit"
            className="min-h-12 rounded-xl border border-[#eadfd9] bg-[#faf5f2] px-6 text-sm font-semibold text-[#80675d] transition hover:bg-[#f8e8ed]"
          >
            Apply Filters
          </button>

          <Link
            href="/admin/offers"
            className="flex min-h-12 items-center justify-center rounded-xl px-4 text-sm font-medium text-[#a45f78] transition hover:bg-[#faf1f3]"
          >
            Clear
          </Link>
        </div>
      </form>

      {/* Offers List */}
      <section className="overflow-hidden rounded-2xl border border-[#eee3dc] bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-[#f0e7e2] px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-[#49372f]">
              Promotional Campaigns
            </h2>
            <p className="mt-1 text-xs text-[#a28d83]">
              {filteredOffers.length} offers found
            </p>
          </div>
          <p className="text-xs text-[#a28d83]">{counts.draft} drafts</p>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="font-semibold text-red-600">Unable to load offers.</p>
            <p className="mt-2 text-sm text-[#947d72]">{error.message}</p>
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#faf1f3] text-3xl text-[#a45f78]">
              ✧
            </div>
            <h3 className="mt-5 font-semibold text-[#49372f]">
              No Offers Found
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#947d72]">
              {search || selectedStatus !== "all"
                ? "Try changing your search or filters."
                : "Your promotional campaigns will appear here once you create your first offer."}
            </p>
            {!search && selectedStatus === "all" && (
              <Link
                href="/admin/offers/new"
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#b96f7f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#a45f78]"
              >
                Create Your First Offer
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
                    <th className="px-5 py-4 font-semibold">Offer</th>
                    <th className="px-5 py-4 font-semibold">Campaign</th>
                    <th className="px-5 py-4 font-semibold">Schedule</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Homepage</th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2eae5]">
                  {filteredOffers.map((offer) => {
                    const status = getOfferStatus(offer);

                    return (
                      <tr
                        key={offer.id}
                        className="transition hover:bg-[#fffdfb]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex min-w-56 items-center gap-3">
                            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-[#eee3dc] bg-[#faf5f2]">
                              {offer.banner_image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={offer.banner_image_url}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-xl text-[#c49a9e]">
                                  ✧
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#49372f]">
                                {offer.title}
                              </p>
                              <p className="mt-1 truncate text-xs text-[#a28d83]">
                                {offer.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-[#806f68]">
                          {offer.campaign_name || "—"}
                        </td>
                        <td className="px-5 py-4 text-xs leading-5 text-[#947d72]">
                          <p>Start: {formatDate(offer.starts_at)}</p>
                          <p>End: {formatDate(offer.ends_at)}</p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={status} />
                        </td>
                        <td className="px-5 py-4">
                          {offer.show_on_homepage ? (
                            <span className="text-xs font-semibold text-emerald-700">
                              Yes
                            </span>
                          ) : (
                            <span className="text-xs text-[#a28d83]">No</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <OfferActions offer={offer} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile and Tablet Cards */}
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:hidden">
              {filteredOffers.map((offer) => {
                const status = getOfferStatus(offer);

                return (
                  <article
                    key={offer.id}
                    className="overflow-hidden rounded-2xl border border-[#eee3dc] bg-[#fffdfb]"
                  >
                    <div className="flex gap-3 p-4">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#eee3dc] bg-[#faf5f2]">
                        {offer.banner_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={offer.banner_image_url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-2xl text-[#c49a9e]">
                            ✧
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-[#49372f]">
                          {offer.title}
                        </p>
                        <p className="mt-1 break-words text-xs text-[#a28d83]">
                          {offer.campaign_name || "No campaign"}
                        </p>
                        <div className="mt-3">
                          <StatusBadge status={status} />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#f0e7e2] px-4 py-3">
                      <div className="flex flex-wrap justify-between gap-2 text-xs text-[#947d72]">
                        <span>Start: {formatDate(offer.starts_at)}</span>
                        <span>End: {formatDate(offer.ends_at)}</span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-[#a28d83]">
                          {offer.show_on_homepage
                            ? "Homepage Featured"
                            : "Not Featured"}
                        </span>
                        <OfferActions offer={offer} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
