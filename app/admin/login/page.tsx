import Image from "next/image";
import Link from "next/link";
import { signInAdmin } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

const errorMessages: Record<string, string> = {
  "missing-fields": "Please enter your email and password.",
  "invalid-credentials": "Invalid email or password. Please try again.",
  unauthorized: "You do not have administrator access.",
};

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#faf5f2] px-5 py-12">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#efd7dc]/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#e9dfc9]/50 blur-3xl" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" aria-label="Ve' Lora home">
            <Image
              src="/images/Removal-397.png"
              alt="Ve' Lora"
              width={112}
              height={112}
              priority
              className="mb-5 h-28 w-28 object-contain"
            />
          </Link>

          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[#a68b68]">
            Bakery & Patisserie
          </p>

          <h1 className="mt-3 font-serif text-4xl text-[#59433f]">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-[#907c76]">
            Sign in to your Ve&apos; Lora administration
          </p>
        </div>

        <div className="rounded-[28px] border border-[#eadfd9] bg-white/90 p-7 shadow-[0_20px_70px_rgba(91,63,55,0.10)] sm:p-9">
          <div className="mb-7">
            <h2 className="font-serif text-2xl text-[#59433f]">Admin Login</h2>
            <p className="mt-1 text-sm text-[#9b8982]">
              Access your management dashboard.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorMessages[error] ?? "Unable to sign in. Please try again."}
            </div>
          )}

          <form action={signInAdmin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[#66504a]"
              >
                Email Address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-[#e9ddd6] bg-[#fdfaf8] px-4 py-3.5 text-sm text-[#59433f] outline-none transition placeholder:text-[#b8a9a3] focus:border-[#b99b75] focus:ring-2 focus:ring-[#b99b75]/15"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[#66504a]"
              >
                Password
              </label>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#e9ddd6] bg-[#fdfaf8] px-4 py-3.5 text-sm text-[#59433f] outline-none transition placeholder:text-[#b8a9a3] focus:border-[#b99b75] focus:ring-2 focus:ring-[#b99b75]/15"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#9b7969] px-5 py-4 text-sm font-semibold tracking-wide text-white shadow-lg shadow-[#9b7969]/20 transition hover:bg-[#806052] focus:outline-none focus:ring-2 focus:ring-[#9b7969] focus:ring-offset-2"
            >
              Sign In to Dashboard
            </button>
          </form>

          <div className="mt-7 border-t border-[#f0e7e2] pt-5 text-center">
            <Link
              href="/"
              className="text-sm text-[#927c73] transition hover:text-[#a68b68]"
            >
              ← Back to Ve&apos; Lora Website
            </Link>
          </div>
        </div>

        <p className="mt-7 text-center text-xs tracking-wide text-[#ad9990]">
          © {new Date().getFullYear()} Ve&apos; Lora. All rights reserved.
        </p>
      </div>
    </main>
  );
}
