import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditProductForm from "./edit-product-form";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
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

  const { data: product, error: productError } = await supabase
    .from("products")
    .select(
      "id, name, slug, description, category_id, price, pricing_mode, image_url, is_available, is_featured, is_active",
    )
    .eq("id", id)
    .single();

  if (productError || !product) {
    notFound();
  }

  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (categoryError) {
    throw new Error("Unable to load product categories.");
  }

  const { data: pricingTiers, error: tiersError } = await supabase
    .from("product_price_tiers")
    .select("id, label, weight_grams, price, sort_order")
    .eq("product_id", id)
    .order("sort_order", { ascending: true });

  if (tiersError) {
    throw new Error("Unable to load product pricing tiers.");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <Link
          href="/admin/products"
          className="text-sm text-[#a68b68] hover:text-[#80675d]"
        >
          ← Back to Products
        </Link>

        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#a68b68]">
          Ve&apos; Lora · Catalogue
        </p>

        <h1 className="mt-3 font-serif text-3xl text-[#59433f] sm:text-4xl">
          Edit Product
        </h1>

        <p className="mt-2 text-sm text-[#927e76]">
          Update your product information and settings.
        </p>
      </header>

      <EditProductForm
        product={{
          ...product,
          pricing_mode: product.pricing_mode,
        }}
        categories={categories ?? []}
        pricingTiers={pricingTiers ?? []}
      />
    </div>
  );
}
