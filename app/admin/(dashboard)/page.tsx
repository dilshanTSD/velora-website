import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  const now = new Date().toISOString();

  const [
    productsResult,
    activeProductsResult,
    categoriesResult,
    offersResult,
    recentProductsResult,
  ] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),

    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    supabase
      .from("offers")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gte.${now}`),

    supabase
      .from("products")
      .select("id, name, created_at, is_active")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const stats = [
    {
      title: "Total Products",
      value: productsResult.count,
      description: "Products in your catalogue",
      icon: "◇",
      href: "/admin/products",
    },
    {
      title: "Active Products",
      value: activeProductsResult.count,
      description: "Currently active products",
      icon: "✦",
      href: "/admin/products",
    },
    {
      title: "Categories",
      value: categoriesResult.count,
      description: "Active product categories",
      icon: "▦",
      href: "/admin/categories",
    },
    {
      title: "Active Offers",
      value: offersResult.count,
      description: "Currently published offers",
      icon: "♧",
      href: "/admin/offers",
    },
  ];

  const quickActions = [
    {
      title: "Add New Product",
      description: "Create a new bakery product.",
      href: "/admin/products/new",
      icon: "+",
    },
    {
      title: "Manage Products",
      description: "Update your product catalogue.",
      href: "/admin/products",
      icon: "◇",
    },
    {
      title: "Manage Categories",
      description: "Organise your collections.",
      href: "/admin/categories",
      icon: "▦",
    },
    {
      title: "Manage Offers",
      description: "Create and update promotions.",
      href: "/admin/offers",
      icon: "♧",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-9">
      {/* Welcome Header */}
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#a68b68]">
            Ve&apos; Lora · Administration
          </p>

          <h1 className="mt-3 font-serif text-3xl text-[#59433f] sm:text-4xl">
            Welcome back, {profile.full_name || "Admin"}!
          </h1>

          <p className="mt-2 text-sm text-[#927e76]">
            Here&apos;s what&apos;s happening in your bakery today.
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd9] bg-white px-5 py-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#ad9576]">
            Account Status
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#80675d]">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Administrator
          </p>
        </div>
      </header>

      {/* Live Statistics */}
      <section>
        <div className="mb-5">
          <h2 className="font-serif text-xl text-[#59433f]">
            Business Overview
          </h2>
          <p className="mt-1 text-xs text-[#a28d83]">
            Live statistics from your Ve&apos; Lora store.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <Link
              key={stat.title}
              href={stat.href}
              className="group rounded-2xl border border-[#eadfd9] bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#80675d]/5"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#907c76]">
                  {stat.title}
                </span>

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f8efed] text-xl text-[#a47c70] transition group-hover:bg-[#8e7067] group-hover:text-white">
                  {stat.icon}
                </span>
              </div>

              <p className="mt-6 font-serif text-4xl text-[#59433f]">
                {stat.value ?? "—"}
              </p>

              <p className="mt-2 text-xs text-[#a28d83]">{stat.description}</p>

              <p className="mt-5 text-xs font-semibold text-[#a47c70]">
                View details →
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Dashboard Content */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Brand Welcome Card */}
        <div className="relative overflow-hidden rounded-3xl bg-[#8e7067] p-8 text-white sm:p-10">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/10" />

          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#f0d9c1]">
            A World of Taste & Delight.
          </p>

          <h2 className="mt-5 max-w-md font-serif text-3xl leading-tight sm:text-4xl">
            Create something delightful today.
          </h2>

          <p className="mt-4 max-w-md text-sm leading-7 text-white/75">
            Manage your products, organise your collections and keep your
            Ve&apos; Lora store looking beautiful.
          </p>

          <Link
            href="/admin/products/new"
            className="mt-7 inline-flex rounded-xl bg-[#f8eee7] px-6 py-3 text-sm font-semibold text-[#795d53] transition hover:bg-white"
          >
            + Add New Product
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="rounded-3xl border border-[#eadfd9] bg-white p-7">
          <h2 className="font-serif text-xl text-[#59433f]">Quick Actions</h2>

          <p className="mt-1 text-xs text-[#a28d83]">
            Shortcuts to your daily tasks.
          </p>

          <div className="mt-6 space-y-3">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="flex items-center gap-4 rounded-xl border border-[#f0e7e2] p-4 transition hover:border-[#d9c2b5] hover:bg-[#fdf9f7]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f8efed] text-lg text-[#a47c70]">
                  {action.icon}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#705951]">
                    {action.title}
                  </span>

                  <span className="mt-1 block text-xs text-[#a28d83]">
                    {action.description}
                  </span>
                </span>

                <span className="text-[#b49a87]">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Products */}
      <section className="rounded-3xl border border-[#eadfd9] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#59433f]">
              Recently Added Products
            </h2>
            <p className="mt-1 text-xs text-[#a28d83]">
              Your latest additions to the catalogue.
            </p>
          </div>

          <Link
            href="/admin/products"
            className="text-xs font-semibold text-[#a47c70] transition hover:text-[#795d53]"
          >
            View All Products →
          </Link>
        </div>

        {recentProductsResult.error ? (
          <p className="mt-6 rounded-xl bg-[#fdf5f2] p-5 text-sm text-[#927e76]">
            Unable to load recent products. Please check your database
            permissions.
          </p>
        ) : recentProductsResult.data?.length ? (
          <div className="mt-6 divide-y divide-[#f0e7e2]">
            {recentProductsResult.data.map((product) => (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#705951]">
                    {product.name}
                  </p>
                  <p className="mt-1 text-xs text-[#a28d83]">
                    Added{" "}
                    {new Date(product.created_at).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                    product.is_active
                      ? "bg-green-50 text-green-700"
                      : "bg-[#f5efec] text-[#927e76]"
                  }`}
                >
                  {product.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-[#fdf9f7] px-5 py-10 text-center">
            <p className="font-serif text-lg text-[#705951]">No products yet</p>
            <p className="mt-2 text-xs text-[#a28d83]">
              Your recently added products will appear here.
            </p>
            <Link
              href="/admin/products/new"
              className="mt-5 inline-flex rounded-xl bg-[#8e7067] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#795d53]"
            >
              Add Your First Product →
            </Link>
          </div>
        )}
      </section>

      <footer className="border-t border-[#eadfd9] pt-5 text-center text-xs text-[#ad9990]">
        Ve&apos; Lora Bakery & Patisserie · Management Portal
      </footer>
    </div>
  );
}
