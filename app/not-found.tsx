import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-[#fffaf7] px-5 py-20 text-[#493b37]">
      {/* SOFT LUXURY BACKGROUND */}
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#f2dedd]/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-[#ead9c4]/40 blur-3xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 blur-3xl" />

      <div className="relative mx-auto w-full max-w-3xl text-center">
        {/* BRAND MARK */}
        <Link href="/" className="inline-block">
          <Image
            src="/images/Seconder.png"
            alt="Ve' Lora Bakery & Patisserie"
            width={260}
            height={100}
            priority
            className="mx-auto h-auto w-48 object-contain sm:w-60"
          />
        </Link>

        <div className="mx-auto mt-10 flex h-28 w-28 items-center justify-center rounded-full border border-[#eadbd5] bg-white shadow-[0_12px_40px_rgba(121,93,88,0.08)]">
          <span className="font-serif text-5xl text-[#bd9295]">✿</span>
        </div>

        {/* ERROR MESSAGE */}
        <p className="mt-9 text-[10px] tracking-[0.4em] text-[#b49470]">
          A LITTLE MIX-UP IN OUR KITCHEN
        </p>

        <h1 className="mt-5 font-serif text-6xl leading-none text-[#795d58] sm:text-8xl">
          404
        </h1>

        <h2 className="mt-5 font-serif text-3xl leading-tight text-[#795d58] sm:text-5xl">
          Oops! This Treat
          <span className="mt-2 block italic text-[#b18475]">
            Went Missing!
          </span>
        </h2>

        <div className="gold-divider my-8" />

        <p className="mx-auto max-w-lg text-sm leading-8 text-[#927c73] sm:text-base">
          Looks like the page you&apos;re searching for has wandered off the
          menu. It may have moved, or perhaps the link isn&apos;t quite right.
          Don&apos;t worry — there&apos;s plenty of sweetness waiting for you!
        </p>

        <p className="mt-5 font-serif text-lg italic text-[#a98279]">
          Let&apos;s find something delicious instead.
        </p>

        {/* NAVIGATION BUTTONS */}
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#806b62] px-9 py-4 text-[10px] tracking-[0.2em] text-white shadow-md transition duration-300 hover:-translate-y-1 hover:bg-[#c6a46a] hover:shadow-xl"
          >
            BACK TO HOME →
          </Link>

          <Link
            href="/products"
            className="inline-flex items-center justify-center rounded-full border border-[#d9c2b8] bg-white px-9 py-4 text-[10px] tracking-[0.2em] text-[#795d58] transition duration-300 hover:-translate-y-1 hover:bg-[#f8eeeb]"
          >
            EXPLORE OUR TREATS
          </Link>
        </div>

        <Link
          href="/offers"
          className="mt-8 inline-block text-[10px] tracking-widest text-[#a98279] transition hover:text-[#795d58]"
        >
          DISCOVER OUR SPECIAL OFFERS
        </Link>

        <div className="mx-auto mt-12 h-px w-24 bg-gradient-to-r from-transparent via-[#c6a46a] to-transparent" />

        <p className="mt-7 font-serif text-xl italic text-[#a98279]">
          A World of Taste & Delight.
        </p>

        <p className="mt-3 text-[8px] tracking-[0.3em] text-[#bda69b]">
          VE&apos; LORA BAKERY & PATISSERIE
        </p>
      </div>
    </main>
  );
}
