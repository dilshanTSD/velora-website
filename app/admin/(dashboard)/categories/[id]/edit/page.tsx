import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditCategoryForm from "./edit-category-form";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: Props) {
  const { id } = await params;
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

  const { data: category, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, is_active, sort_order")
    .eq("id", id)
    .single();

  if (error || !category) {
    notFound();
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
          Edit Category
        </h1>

        <p className="mt-2 text-sm text-[#9a8378]">
          Update your category information and appearance.
        </p>
      </div>

      <EditCategoryForm category={category} />
    </div>
  );
}
