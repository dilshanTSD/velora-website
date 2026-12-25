import Image from "next/image";

const whatsapp = "94764470582";

const collections = [
  {
    number: "01",
    title: "Celebration Cakes",
    description: "Beautifully crafted cakes for your unforgettable moments.",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&q=85",
  },
  {
    number: "02",
    title: "Desserts & Sweets",
    description: "Little indulgences that make every day sweeter.",
    image:
      "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&q=85",
  },
  {
    number: "03",
    title: "Pastries & Bakery",
    description: "Freshly prepared favourites with delightful flavours.",
    image:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900&q=85",
  },
  {
    number: "04",
    title: "Savoury Delights",
    description: "Delicious savoury bites to make every moment extra tasty.",
    image:
      "https://images.unsplash.com/photo-1547592180-85f173990554?w=900&q=85",
  },
];

const features = [
  [
    "01",
    "Made with Love",
    "Every creation is prepared with care and attention.",
  ],
  [
    "02",
    "Beautiful Creations",
    "Thoughtful details that make every moment special.",
  ],
  ["03", "Memorable Flavours", "Delightful tastes worth coming back for."],
];

function Photo({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 768px) 100vw, 50vw"
      className={className || "object-cover"}
    />
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fffaf7] text-[#493b37]">
      {/* ANNOUNCEMENT BAR */}
      <div className="bg-[#493b37] px-4 py-3 text-center">
        <p className="text-[9px] tracking-[0.2em] text-[#e6c9c4] sm:text-[10px]">
          ✦ OUR NEXT-LEVEL OFFICIAL WEBSITE IS COMING SOON ✦
        </p>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#eadbd5] bg-[#fffaf7]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
          <a href="#home" aria-label="Ve' Lora Home">
            <Image
              src="/images/Seconder.png"
              alt="Ve' Lora Bakery & Patisserie"
              width={220}
              height={90}
              priority
              className="h-auto w-[145px] object-contain sm:w-[180px]"
            />
          </a>

          <nav className="hidden items-center gap-7 text-[10px] tracking-[0.16em] text-[#806b62] lg:flex">
            <a href="#home" className="hover:text-[#c6a46a]">
              HOME
            </a>
            <a href="#about" className="hover:text-[#c6a46a]">
              OUR STORY
            </a>
            <a href="#collections" className="hover:text-[#c6a46a]">
              COLLECTIONS
            </a>
            <a href="#contact" className="hover:text-[#c6a46a]">
              CONTACT
            </a>
          </nav>

          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Ve' Lora! I'd like to make an enquiry.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[#806b62] px-5 py-3 text-[9px] tracking-[0.14em] text-white transition hover:bg-[#c6a46a]"
          >
            ORDER ON WHATSAPP
          </a>
        </div>
      </header>

      {/* HERO */}
      <section id="home" className="relative overflow-hidden bg-[#f8eeeb]">
        <div className="mx-auto grid min-h-[570px] max-w-7xl items-center gap-10 px-6 py-14 md:grid-cols-2 lg:px-10">
          <div className="order-2 text-center md:order-1 md:text-left">
            <p className="mb-5 text-[10px] tracking-[0.35em] text-[#aa896c]">
              BAKERY & PATISSERIE
            </p>

            <h1 className="font-serif text-5xl leading-[1.12] text-[#795d58] sm:text-6xl lg:text-7xl">
              A World of
              <span className="mt-2 block italic text-[#bd9295]">
                Taste & Delight.
              </span>
            </h1>

            <div className="gold-divider my-7 md:mx-0" />

            <p className="mx-auto max-w-md text-sm leading-8 text-[#927c73] md:mx-0">
              Discover delightful creations, beautiful cakes and irresistible
              treats. Thoughtfully made to bring a little more sweetness to
              life's special moments.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
              <a href="#collections" className="luxury-button">
                EXPLORE COLLECTIONS
              </a>

              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Ve' Lora! I'd like to place an order.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full bg-[#806b62] px-6 py-4 text-[10px] tracking-widest text-white hover:bg-[#c6a46a]"
              >
                ORDER NOW
              </a>
            </div>

            <div className="mt-10 flex justify-center gap-8 md:justify-start">
              <div>
                <p className="font-serif text-2xl text-[#a98279]">Love</p>
                <p className="mt-1 text-[9px] tracking-widest text-[#927c73]">
                  IN EVERY CREATION
                </p>
              </div>

              <div className="h-10 w-px bg-[#ddc7bf]" />

              <div>
                <p className="font-serif text-2xl text-[#a98279]">Delight</p>
                <p className="mt-1 text-[9px] tracking-widest text-[#927c73]">
                  IN EVERY BITE
                </p>
              </div>
            </div>
          </div>

          <div className="relative order-1 mx-auto w-full max-w-[480px] md:order-2">
            <div className="relative h-[370px] overflow-hidden rounded-[48%_48%_15px_15px] border-[7px] border-white shadow-xl sm:h-[470px]">
              <Photo
                src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1100&q=90"
                alt="Beautiful celebration cake"
              />
            </div>

            <div className="absolute -bottom-5 -left-2 rounded-2xl bg-white px-5 py-4 shadow-lg sm:-left-7">
              <p className="font-serif text-xl italic text-[#a98279]">
                Made with love
              </p>
              <p className="mt-1 text-[9px] tracking-widest text-[#927c73]">
                ALWAYS & FOREVER
              </p>
            </div>

            <div className="absolute -right-2 top-6 rounded-full border-4 border-white bg-white p-2 shadow-lg sm:-right-5">
              <Image
                src="/images/Removal-397.png"
                alt="Ve' Lora emblem"
                width={70}
                height={70}
                className="h-[65px] w-[65px] object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* BRAND STRIP */}
      <section className="border-y border-[#eadbd5] bg-[#fffaf2] px-5 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-10 gap-y-4 text-center">
          {[
            "BEAUTIFULLY CRAFTED",
            "MADE WITH LOVE",
            "SWEETEN YOUR MOMENTS",
            "A WORLD OF DELIGHT",
          ].map((item) => (
            <p
              key={item}
              className="text-[9px] tracking-[0.18em] text-[#987d70]"
            >
              <span className="mr-2 text-[#c6a46a]">✦</span>
              {item}
            </p>
          ))}
        </div>
      </section>

      {/* COLLECTIONS */}
      <section id="collections" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-3 text-[10px] tracking-[0.3em] text-[#b49470]">
                A TASTE OF HAPPINESS
              </p>
              <h2 className="font-serif text-4xl text-[#795d58] sm:text-5xl">
                Explore Our Collections
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-[#927c73]">
              From beautiful celebration cakes to delightful everyday treats,
              discover something to fall in love with.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {collections.map((item) => (
              <article
                key={item.number}
                className="luxury-hover group overflow-hidden rounded-2xl border border-[#eadbd5] bg-white"
              >
                <div className="relative h-[230px] overflow-hidden bg-[#f5e5e3]">
                  <Photo src={item.image} alt={item.title} />

                  <span className="absolute left-4 top-4 rounded-full bg-[#fffaf2]/90 px-3 py-1.5 text-[9px] tracking-widest text-[#927c73]">
                    {item.number}
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="font-serif text-2xl text-[#795d58]">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-xs leading-6 text-[#927c73]">
                    {item.description}
                  </p>

                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello Ve' Lora! I'm interested in ${item.title}.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-block text-[9px] tracking-[0.2em] text-[#a98279] hover:text-[#c6a46a]"
                  >
                    ENQUIRE NOW →
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="bg-[#f8eeeb] px-5 py-20 sm:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <div className="relative mx-auto w-full max-w-[470px]">
            <div className="absolute -left-3 -top-3 h-full w-full rounded-2xl border border-[#c6a46a]/50" />

            <div className="relative h-[340px] overflow-hidden rounded-2xl sm:h-[420px]">
              <Photo
                src="https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1000&q=85"
                alt="Fresh bakery pastries"
              />
            </div>
          </div>

          <div className="md:pl-8">
            <p className="mb-4 text-[10px] tracking-[0.3em] text-[#b49470]">
              A LITTLE ABOUT US
            </p>

            <h2 className="font-serif text-4xl leading-tight text-[#795d58] sm:text-5xl">
              Sweet Moments,
              <span className="block italic text-[#bd9295]">
                Beautiful Memories.
              </span>
            </h2>

            <div className="gold-divider my-7 md:mx-0" />

            <p className="text-sm leading-8 text-[#927c73]">
              At Ve' Lora, we believe that life's sweetest moments deserve
              something special. Our world is filled with beautiful creations,
              delightful flavours and thoughtful details.
            </p>

            <p className="mt-4 text-sm leading-8 text-[#927c73]">
              Whether you are celebrating a milestone, sharing a treat with
              loved ones or simply making an ordinary day special, we want every
              Ve' Lora experience to leave you with a smile.
            </p>

            <p className="mt-7 font-serif text-2xl italic text-[#a98279]">
              With love, Ve' Lora.
            </p>
          </div>
        </div>
      </section>

      {/* WHY VE LORA */}
      <section id="why-us" className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="mb-3 text-[10px] tracking-[0.3em] text-[#b49470]">
              THE LITTLE THINGS MATTER
            </p>

            <h2 className="font-serif text-4xl text-[#795d58] sm:text-5xl">
              The Ve' Lora Difference
            </h2>

            <div className="gold-divider mt-6" />
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {features.map(([number, title, description]) => (
              <div
                key={number}
                className="luxury-hover rounded-2xl border border-[#eadbd5] bg-[#fffaf7] px-7 py-9 text-center"
              >
                <span className="font-serif text-3xl italic text-[#c6a46a]">
                  {number}
                </span>

                <h3 className="mt-5 font-serif text-2xl text-[#795d58]">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#927c73]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SWEET LITTLE ANNOUNCEMENT */}
      <section className="relative overflow-hidden bg-[#f8eeeb] px-5 py-16 sm:py-20">
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/60 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[#e8c9c8]/50 blur-3xl" />

        <div className="relative mx-auto max-w-4xl rounded-[30px] border border-[#eadbd5] bg-[#fffaf7]/80 px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e7d3c5] bg-white px-5 py-2">
            <span className="text-[#c6a46a]">✦</span>
            <span className="text-[9px] tracking-[0.2em] text-[#927c73]">
              A LITTLE SOMETHING IS BAKING
            </span>
            <span className="text-[#c6a46a]">✦</span>
          </div>

          <p className="mb-4 text-[10px] tracking-[0.3em] text-[#b49470]">
            OUR DIGITAL KITCHEN IS GETTING A MAKEOVER
          </p>

          <h2 className="font-serif text-4xl leading-tight text-[#795d58] sm:text-6xl">
            Something
            <span className="block italic text-[#bd9295]">
              Delicious Is Brewing!
            </span>
          </h2>

          <div className="gold-divider my-7" />

          <p className="mx-auto max-w-2xl text-sm leading-8 text-[#927c73] sm:text-base">
            This is just a little taste of what's to come! We're busy baking up
            a brand-new Ve' Lora online experience, filled with beautiful
            creations, tempting collections and exciting new features.
          </p>

          <p className="mt-5 font-serif text-xl italic text-[#a98279] sm:text-2xl">
            Our brand-new official website is coming soon!
          </p>

          <div className="my-8 flex flex-wrap justify-center gap-3">
            {[
              "More Sweet Creations",
              "Fresh New Features",
              "A Whole Lot of Delight",
            ].map((item) => (
              <span
                key={item}
                className="rounded-full border border-[#eadbd5] bg-white px-4 py-2 text-[9px] tracking-wide text-[#927c73]"
              >
                ✧ {item}
              </span>
            ))}
          </div>

          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Ve' Lora! I'd love to know more.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="luxury-button"
          >
            LET'S CHAT & SHARE SOME SWEETNESS
          </a>

          <p className="mt-7 text-[10px] tracking-wide text-[#a99489]">
            Until then, stay sweet and stay connected! ♡
          </p>

          <div className="mt-5 text-xl tracking-[0.5em] text-[#c6a46a]">
            ✦ ♡ ✦
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="bg-[#fffaf2] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="mb-3 text-[10px] tracking-[0.3em] text-[#b49470]">
              WE'D LOVE TO HEAR FROM YOU
            </p>

            <h2 className="font-serif text-4xl text-[#795d58] sm:text-5xl">
              Let's Get in Touch
            </h2>

            <div className="gold-divider mt-6" />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="luxury-hover rounded-2xl border border-[#eadbd5] bg-white p-6 text-center"
            >
              <span className="text-2xl">☏</span>
              <h3 className="mt-3 font-serif text-xl text-[#795d58]">
                WhatsApp
              </h3>
              <p className="mt-2 text-xs text-[#927c73]">076 447 0582</p>
              <p className="mt-3 text-[9px] tracking-widest text-[#a98279]">
                CHAT WITH US →
              </p>
            </a>

            <a
              href="tel:+94764470582"
              className="luxury-hover rounded-2xl border border-[#eadbd5] bg-white p-6 text-center"
            >
              <span className="text-2xl">☎</span>
              <h3 className="mt-3 font-serif text-xl text-[#795d58]">
                Call Us
              </h3>
              <p className="mt-2 text-xs text-[#927c73]">076 447 0582</p>
              <p className="mt-3 text-[9px] tracking-widest text-[#a98279]">
                GIVE US A CALL →
              </p>
            </a>

            <a
              href="mailto:velorabakes.lk@gmail.com"
              className="luxury-hover rounded-2xl border border-[#eadbd5] bg-white p-6 text-center"
            >
              <span className="text-2xl">✉</span>
              <h3 className="mt-3 font-serif text-xl text-[#795d58]">Email</h3>
              <p className="mt-2 break-all text-xs text-[#927c73]">
                velorabakes.lk@gmail.com
              </p>
              <p className="mt-3 text-[9px] tracking-widest text-[#a98279]">
                SEND AN EMAIL →
              </p>
            </a>

            <a
              href="https://www.google.com/maps/search/?api=1&query=No.203%2C+1st+Lane%2C+Nallacchiya%2C+Thambutthegama%2C+Sri+Lanka"
              target="_blank"
              rel="noopener noreferrer"
              className="luxury-hover rounded-2xl border border-[#eadbd5] bg-white p-6 text-center"
            >
              <span className="text-2xl">⌖</span>
              <h3 className="mt-3 font-serif text-xl text-[#795d58]">
                Visit Us
              </h3>
              <p className="mt-2 text-xs leading-6 text-[#927c73]">
                No.203, 1st Lane, Nallacchiya, Thambutthegama
              </p>
              <p className="mt-3 text-[9px] tracking-widest text-[#a98279]">
                GET DIRECTIONS →
              </p>
            </a>
          </div>

          <div className="mt-10 rounded-2xl bg-[#f8eeeb] p-7 text-center">
            <h3 className="font-serif text-2xl text-[#795d58]">
              Follow Our Sweet Journey
            </h3>

            <p className="mt-3 text-sm text-[#927c73]">
              Find Ve' Lora Bakes on Facebook and Instagram.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href="https://www.facebook.com/search/top?q=Ve%27%20Lora%20Bakes"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#c6a46a] px-6 py-3 text-[10px] tracking-widest text-[#806b62] hover:bg-[#c6a46a] hover:text-white"
              >
                FACEBOOK
              </a>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#c6a46a] px-6 py-3 text-[10px] tracking-widest text-[#806b62] hover:bg-[#c6a46a] hover:text-white"
              >
                INSTAGRAM
              </a>
            </div>

            <p className="mt-4 text-xs text-[#927c73]">
              Facebook / Instagram name: Ve' Lora Bakes
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#493b37] px-5 pb-8 pt-14 text-[#fffaf2]">
        <div className="mx-auto grid max-w-7xl gap-10 border-b border-white/15 pb-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Image
              src="/images/Seconder.png"
              alt="Ve' Lora Bakery & Patisserie"
              width={220}
              height={90}
              className="mb-5 h-auto w-[180px] object-contain"
            />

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
              QUICK LINKS
            </h3>

            <div className="flex flex-col gap-3 text-xs text-[#d7c4bc]">
              <a href="#home">Home</a>
              <a href="#about">Our Story</a>
              <a href="#collections">Collections</a>
              <a href="#contact">Contact</a>
            </div>
          </div>

          <div>
            <h3 className="mb-5 text-[10px] tracking-[0.2em] text-[#e6c9c4]">
              CONTACT DETAILS
            </h3>

            <div className="flex flex-col gap-3 text-xs leading-6 text-[#d7c4bc]">
              <a href="tel:+94764470582">076 447 0582</a>
              <a href="mailto:velorabakes.lk@gmail.com">
                velorabakes.lk@gmail.com
              </a>
              <p>No.203, 1st Lane, Nallacchiya, Thambutthegama.</p>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 pt-7 text-center sm:flex-row">
          <p className="text-[10px] text-[#d7c4bc]">
            © 2026 Ve' Lora. All Rights Reserved.
          </p>

          <p className="text-[9px] tracking-[0.18em] text-[#e6c9c4]">
            BAKERY & PATISSERIE · MADE WITH LOVE
          </p>
        </div>
      </footer>

      {/* FLOATING WHATSAPP BUTTON */}
      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello Ve' Lora! I'd like to make an enquiry.")}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Ve' Lora on WhatsApp"
        className="fixed bottom-5 right-5 z-[100] flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-white shadow-xl transition hover:-translate-y-1 hover:bg-[#1fb85a] sm:bottom-7 sm:right-7"
      >
        <svg
          viewBox="0 0 32 32"
          className="h-6 w-6"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16 .5A15.5 15.5 0 0 0 2.7 24l-2 7.2 7.4-1.9A15.5 15.5 0 1 0 16 .5Zm0 28.2a12.6 12.6 0 0 1-6.4-1.7l-.5-.3-4.4 1.1 1.2-4.3-.3-.5A12.7 12.7 0 1 1 16 28.7Zm7-9.5c-.4-.2-2.1-1-2.4-1.1-.3-.1-.6-.2-.8.2-.3.4-.9 1.1-1.1 1.3-.2.2-.4.3-.8.1-.4-.2-1.5-.6-2.9-1.8-1.1-1-1.8-2.1-2-2.5-.2-.4 0-.6.2-.8l.6-.7.4-.6c.1-.2.1-.5 0-.7l-1.1-2.7c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.5 1.5 3.8c.2.2 2.6 4 6.3 5.6 3.7 1.5 3.7 1 4.4.9.7-.1 2.1-.9 2.4-1.8.3-.9.3-1.7.2-1.8-.1-.2-.3-.3-.7-.5Z" />
        </svg>

        <span className="text-[10px] font-semibold tracking-wider">
          WHATSAPP
        </span>
      </a>
    </main>
  );
}
