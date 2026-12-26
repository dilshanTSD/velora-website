import Image from "next/image";
import Link from "next/link";

const whatsapp = "94764470582";

const navLinks = [
  { label: "HOME", href: "/" },
  { label: "COLLECTIONS", href: "/collections" },
  { label: "OUR CREATIONS", href: "/products" },
  { label: "SPECIAL OFFERS", href: "/offers" },
  { label: "OUR STORY", href: "/#about" },
  { label: "CONTACT", href: "/#contact" },
];

export default function SiteHeader() {
  const orderLink = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    "Hello Ve' Lora! I'd like to make an enquiry.",
  )}`;

  return (
    <>
      <div className="bg-[#493b37] px-4 py-3 text-center">
        <p className="text-[9px] tracking-[0.2em] text-[#e6c9c4] sm:text-[10px]">
          ✦ A WORLD OF TASTE & DELIGHT ✦
        </p>
      </div>

      <header className="sticky top-0 z-50 border-b border-[#eadbd5] bg-[#fffaf7]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link href="/" aria-label="Ve' Lora Home" className="shrink-0">
            <Image
              src="/images/Seconder.png"
              alt="Ve' Lora Bakery & Patisserie"
              width={220}
              height={90}
              priority
              className="h-auto w-[135px] object-contain sm:w-[170px]"
            />
          </Link>

          <nav className="hidden items-center gap-5 text-[9px] tracking-[0.13em] text-[#806b62] xl:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap hover:text-[#c6a46a]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <a
            href={orderLink}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-full bg-[#806b62] px-5 py-3 text-[9px] tracking-[0.12em] text-white hover:bg-[#c6a46a] sm:inline-flex"
          >
            ORDER ON WHATSAPP
          </a>

          <details className="relative xl:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-[#eadbd5] px-4 py-3 text-[10px] tracking-widest text-[#806b62]">
              MENU
              <span className="text-base">☰</span>
            </summary>

            <nav className="absolute right-0 top-[calc(100%+14px)] z-50 flex w-[260px] flex-col rounded-2xl border border-[#eadbd5] bg-[#fffaf7] p-4 shadow-xl">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="border-b border-[#eadbd5] px-3 py-4 text-[10px] tracking-[0.15em] text-[#806b62] last:border-0 hover:bg-[#f8eeeb] hover:text-[#c6a46a]"
                >
                  {link.label}
                </Link>
              ))}

              <a
                href={orderLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 rounded-full bg-[#806b62] px-4 py-3 text-center text-[9px] tracking-widest text-white hover:bg-[#c6a46a]"
              >
                ORDER ON WHATSAPP
              </a>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
