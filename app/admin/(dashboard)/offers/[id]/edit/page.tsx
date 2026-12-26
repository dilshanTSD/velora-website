import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import EditOfferForm from "./edit-offer-form";

type EditOfferPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditOfferPage({ params }: EditOfferPageProps) {
  const { id } = await params;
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

  const { data: offer, error } = await supabase
    .from("offers")
    .select(
      `
      id,
      title,
      slug,
      subtitle,
      description,
      campaign_name,
      offer_type,
      status,
      starts_at,
      ends_at,
      banner_image_url,
      mobile_banner_image_url,
      terms_conditions,
      show_on_homepage,
      show_on_offers_page,
      show_popup,
      priority
    `,
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !offer) notFound();

  const [
    { data: products, error: productsError },
    { data: categories, error: categoriesError },
    { data: offerItems, error: itemsError },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, price, category_id, is_active, is_available")
      .order("name", { ascending: true }),

    supabase
      .from("categories")
      .select("id, name, is_active")
      .order("sort_order", { ascending: true }),

    supabase
      .from("offer_items")
      .select("id, product_id, discount_type, discount_value")
      .eq("offer_id", id),
  ]);

  if (productsError || categoriesError || itemsError) {
    throw new Error("Unable to load offer products and categories.");
  }

  const offerItemIds = (offerItems ?? []).map((item) => item.id);

  let priceTiers: {
    id: string;
    offer_item_id: string;
    label: string;
    weight_grams: number | null;
    original_price: number | null;
    offer_price: number;
    sort_order: number;
  }[] = [];

  if (offerItemIds.length > 0) {
    const { data: tiers, error: tiersError } = await supabase
      .from("offer_price_tiers")
      .select(
        `
        id,
        offer_item_id,
        label,
        weight_grams,
        original_price,
        offer_price,
        sort_order
      `,
      )
      .in("offer_item_id", offerItemIds)
      .order("sort_order", { ascending: true });

    if (tiersError) {
      throw new Error("Unable to load offer pricing tiers.");
    }

    priceTiers = tiers ?? [];
  }

  const initialItems = (offerItems ?? [])
    .filter((item) => item.product_id !== null)
    .map((item) => ({
      id: item.id,
      product_id: item.product_id as string,
      discount_type: item.discount_type as
        | "percentage"
        | "fixed"
        | "special_price"
        | null,
      discount_value: item.discount_value,
      tiers: priceTiers
        .filter((tier) => tier.offer_item_id === item.id)
        .map((tier) => ({
          id: tier.id,
          label: tier.label,
          weight_grams: tier.weight_grams,
          original_price: tier.original_price,
          offer_price: tier.offer_price,
          sort_order: tier.sort_order,
        })),
    }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href="/admin/offers"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#a45f78] hover:text-[#8f4d66]"
        >
          ← Back to Offers
        </Link>

        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#b58b78]">
          Marketing & Promotions
        </p>

        <h1 className="mt-2 text-2xl font-semibold text-[#49372f] sm:text-3xl">
          Edit Offer
        </h1>

        <p className="mt-2 text-sm text-[#947d72]">
          Update your promotional campaign details and settings.
        </p>
      </div>

      <EditOfferForm
        offer={offer}
        products={products ?? []}
        categories={categories ?? []}
        initialItems={initialItems}
      />
    </div>
  );
}
