import Image from "next/image";
import Link from "next/link";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "Collections", href: "/collections" },
  { label: "Our Creations", href: "/products" },
  { label: "Special Offers", href: "/offers" },
  { label: "Our Story", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#493b37] px-5 pb-8 pt-14 text-[#fffaf2]">
      <div className="mx-auto grid max-w-7xl gap-10 border-b border-white/15 pb-10 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Link href="/" aria-label="Ve' Lora Home">
            <Image
              src="/images/Seconder.png"
              alt="Ve' Lora Bakery & Patisserie"
              width={220}
              height={90}
              className="mb-5 h-auto w-[180px] object-contain"
            />
          </Link>

          <p className="font-serif text-xl italic text-[#e6c9c4]">
            A World of Taste & Delight.
          </p>

          <p className="mt-4 max-w-sm text-xs leading-7 text-[#d7c4bc]">
            Beautiful creations, delightful flavours and sweet moments, made
            with love.
          </p>
        </div>

        <div>
          <h3 className="mb-5 text-[10px] tracking-[0.2em] text-[#e6c9c4]">
            EXPLORE VE&apos; LORA
          </h3>

          <div className="flex flex-col gap-3 text-xs text-[#d7c4bc]">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="w-fit hover:text-[#e6c9c4]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-5 text-[10px] tracking-[0.2em] text-[#e6c9c4]">
            GET IN TOUCH
          </h3>

          <div className="flex flex-col gap-3 text-xs leading-6 text-[#d7c4bc]">
            <a href="tel:+94764470582" className="hover:text-[#e6c9c4]">
              076 447 0582
            </a>

            <a
              href="mailto:velorabakes.lk@gmail.com"
              className="break-all hover:text-[#e6c9c4]"
            >
              velorabakes.lk@gmail.com
            </a>

            <a
              href="https://www.google.com/maps/search/?api=1&query=No.203%2C+1st+Lane%2C+Nallacchiya%2C+Thambutthegama%2C+Sri+Lanka"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#e6c9c4]"
            >
              No.203, 1st Lane, Nallacchiya, Thambutthegama.
            </a>

            <a
              href="https://wa.me/94764470582"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex w-fit rounded-full border border-[#c6a46a] px-5 py-3 text-[9px] tracking-widest text-[#e6c9c4] hover:bg-[#c6a46a] hover:text-white"
            >
              CHAT WITH US
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 pt-7 text-center sm:flex-row">
        <p className="text-[10px] text-[#d7c4bc]">
          © 2026 Ve&apos; Lora. All Rights Reserved.
        </p>

        <p className="text-[9px] tracking-[0.18em] text-[#e6c9c4]">
          BAKERY & PATISSERIE · MADE WITH LOVE
        </p>
      </div>
    </footer>
  );
}
