import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CategoryActions from "./category-actions";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export default async function CategoriesPage() {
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

  const { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, slug, description, image_url, is_active, sort_order, created_at",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Unable to load categories.");
  }

  const categories = (data ?? []) as Category[];

  const totalCategories = categories.length;
  const activeCategories = categories.filter((item) => item.is_active).length;
  const inactiveCategories = totalCategories - activeCategories;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Page Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium tracking-wide text-[#b58b78]">
            CATALOGUE MANAGEMENT
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#49372f]">
            Categories
          </h1>

          <p className="mt-2 text-sm text-[#9a8378]">
            Organise your bakery products into beautiful collections.
          </p>
        </div>

        <Link
          href="/admin/categories/new"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a77b68] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#8f6655] sm:w-auto"
        >
          <span className="text-lg">+</span>
          Add New Category
        </Link>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Categories"
          value={totalCategories}
          icon="▦"
          description="All created categories"
        />

        <StatCard
          title="Active Categories"
          value={activeCategories}
          icon="✓"
          description="Visible on your website"
        />

        <StatCard
          title="Inactive Categories"
          value={inactiveCategories}
          icon="◷"
          description="Currently hidden"
        />
      </div>

      {/* Categories */}
      <section className="overflow-hidden rounded-2xl border border-[#eee2dc] bg-white shadow-sm">
        <div className="border-b border-[#f1e8e3] px-5 py-5 sm:px-7">
          <h2 className="text-lg font-semibold text-[#49372f]">
            Category Collection
          </h2>

          <p className="mt-1 text-sm text-[#a08b80]">
            Manage the categories displayed in your product catalogue.
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="px-5 py-16 text-center sm:px-7">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#faf1ed] text-3xl text-[#a77b68]">
              ▦
            </div>

            <h3 className="mt-5 text-lg font-semibold text-[#49372f]">
              No Categories Yet
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#a08b80]">
              Start organising your bakery products by creating your first
              category.
            </p>

            <Link
              href="/admin/categories/new"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#a77b68] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f6655]"
            >
              Create First Category
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile & Tablet Cards */}
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:hidden">
              {categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left">
                <thead className="bg-[#fcf8f6] text-xs uppercase tracking-wider text-[#a08b80]">
                  <tr>
                    <th className="px-7 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Slug</th>
                    <th className="px-5 py-4 font-semibold">Sort Order</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-7 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f3ebe7]">
                  {categories.map((category) => (
                    <tr
                      key={category.id}
                      className="transition hover:bg-[#fdfaf8]"
                    >
                      <td className="px-7 py-5">
                        <div className="flex items-center gap-4">
                          <CategoryImage category={category} />

                          <div>
                            <p className="font-semibold text-[#49372f]">
                              {category.name}
                            </p>

                            <p className="mt-1 max-w-xs truncate text-xs text-[#a08b80]">
                              {category.description || "No description"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-5 text-sm text-[#8e776c]">
                        {category.slug}
                      </td>

                      <td className="px-5 py-5 text-sm text-[#8e776c]">
                        {category.sort_order}
                      </td>

                      <td className="px-5 py-5">
                        <StatusBadge active={category.is_active} />
                      </td>

                      <td className="px-7 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/categories/${category.id}/edit`}
                            className="inline-flex min-h-10 items-center rounded-lg border border-[#eadbd3] px-4 py-2 text-sm font-medium text-[#8f6655] transition hover:bg-[#faf1ed]"
                          >
                            Edit
                          </Link>

                          <CategoryActions
                            categoryId={category.id}
                            categoryName={category.name}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {categories.length > 0 && (
          <div className="border-t border-[#f1e8e3] px-5 py-4 text-xs text-[#a08b80] sm:px-7">
            Showing {categories.length}{" "}
            {categories.length === 1 ? "category" : "categories"}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#eee2dc] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[#9a8378]">{title}</p>
          <p className="mt-3 text-3xl font-semibold text-[#49372f]">{value}</p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#faf1ed] text-xl text-[#a77b68]">
          {icon}
        </div>
      </div>

      <p className="mt-3 text-xs text-[#b19d92]">{description}</p>
    </div>
  );
}

function CategoryImage({ category }: { category: Category }) {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#faf1ed]">
      {category.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={category.image_url}
          alt={category.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-2xl text-[#bd9988]">✿</span>
      )}
    </div>
  );
}

function CategoryCard({ category }: { category: Category }) {
  return (
    <article className="rounded-xl border border-[#f0e5df] bg-white p-4">
      <div className="flex items-start gap-3">
        <CategoryImage category={category} />

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-[#49372f]">
            {category.name}
          </h3>

          <p className="mt-1 truncate text-xs text-[#a08b80]">
            {category.slug}
          </p>

          <div className="mt-3">
            <StatusBadge active={category.is_active} />
          </div>
        </div>
      </div>

      <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-[#9a8378]">
        {category.description || "No description added."}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#f3ebe7] pt-3">
        <span className="text-xs text-[#a08b80]">
          Sort Order: {category.sort_order}
        </span>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href={`/admin/categories/${category.id}/edit`}
            className="inline-flex min-h-10 items-center rounded-lg border border-[#eadbd3] px-4 py-2 text-sm font-medium text-[#8f6655] hover:bg-[#faf1ed]"
          >
            Edit
          </Link>

          <CategoryActions
            categoryId={category.id}
            categoryName={category.name}
          />
        </div>
      </div>
    </article>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
        active ? "bg-[#eaf5ed] text-[#548263]" : "bg-[#f5eeee] text-[#a16d6d]"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
