import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddProductForm from "./add-product-form";

export default async function NewProductPage() {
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

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error("Unable to load product categories.");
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
          Add New Product
        </h1>

        <p className="mt-2 text-sm text-[#927e76]">
          Add a new delightful creation to your bakery catalogue.
        </p>
      </header>

      <AddProductForm categories={categories ?? []} />
    </div>
  );
}
