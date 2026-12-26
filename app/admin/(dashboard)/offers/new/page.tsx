import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AddOfferForm from "./add-offer-form";

export default async function NewOfferPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || profile?.role !== "admin") {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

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
          Create New Offer
        </h1>

        <p className="mt-2 text-sm text-[#947d72]">
          Create a promotional campaign for Ve&apos; Lora customers.
        </p>
      </div>

      <AddOfferForm />
    </div>
  );
}
