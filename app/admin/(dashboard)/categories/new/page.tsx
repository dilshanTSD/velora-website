import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddCategoryForm from "./add-category-form";

export default async function NewCategoryPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/admin/login?error=unauthorized");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <Link
          href="/admin/categories"
          className="text-sm font-medium text-[#a77b68] hover:text-[#8f6655]"
        >
          ← Back to Categories
        </Link>

        <p className="mt-6 text-sm font-medium tracking-wide text-[#b58b78]">
          CATALOGUE MANAGEMENT
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-[#49372f]">
          Add New Category
        </h1>

        <p className="mt-2 text-sm text-[#9a8378]">
          Create a new collection for your bakery products.
        </p>
      </div>

      <AddCategoryForm />
    </div>
  );
}
