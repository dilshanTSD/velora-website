import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastProvider } from "./components/toast-provider";
import SiteChrome from "./components/site-chrome";
import Snowfall from "./components/snowfall";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://velorabakes.lk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "Ve' Lora | Bakery & Patisserie in Thambutthegama",
    template: "%s | Ve' Lora",
  },

  description:
    "Discover Ve' Lora Bakery & Patisserie in Thambutthegama, Sri Lanka. Explore beautiful cakes, desserts, pastries, cookies and savoury bakery creations. Contact us for orders and enquiries.",

  applicationName: "Ve' Lora",

  keywords: [
    "Ve' Lora",
    "Ve' Lora Bakes",
    "Ve' Lora Thambutthegama",
    "Bakery in Thambutthegama",
    "Patisserie in Thambutthegama",
    "Cakes in Thambutthegama",
    "Custom Cakes Sri Lanka",
    "Celebration Cakes",
    "Desserts",
    "Pastries",
    "Cookies",
    "Bakery and Patisserie Sri Lanka",
  ],

  authors: [{ name: "Ve' Lora Bakery & Patisserie" }],
  creator: "Ve' Lora Bakery & Patisserie",
  publisher: "Ve' Lora Bakery & Patisserie",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Ve' Lora",
    title: "Ve' Lora | Bakery & Patisserie in Thambutthegama",
    description:
      "A World of Taste & Delight. Discover beautiful cakes, pastries, desserts and delightful bakery creations from Ve' Lora in Thambutthegama, Sri Lanka.",
    images: [
      {
        url: "/images/Seconder.png",
        alt: "Ve' Lora Bakery & Patisserie - A World of Taste & Delight",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Ve' Lora | Bakery & Patisserie in Thambutthegama",
    description:
      "Discover beautiful cakes, pastries, desserts and bakery creations from Ve' Lora in Thambutthegama, Sri Lanka.",
    images: ["/images/Seconder.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const bakeryStructuredData = {
  "@context": "https://schema.org",
  "@type": "Bakery",

  "@id": `${siteUrl}/#bakery`,

  name: "Ve' Lora Bakes - Thambutthegama",
  alternateName: ["Ve' Lora", "Ve' Lora Bakery & Patisserie"],

  url: siteUrl,

  logo: `${siteUrl}/images/Seconder.png`,
  image: `${siteUrl}/images/Seconder.png`,

  description:
    "Ve' Lora Bakery & Patisserie in Thambutthegama, Sri Lanka, offering beautiful cakes, desserts, pastries, cookies and savoury bakery creations.",

  telephone: "+94764470582",
  email: "velorabakes.lk@gmail.com",

  address: {
    "@type": "PostalAddress",
    streetAddress: "No.203, 1st Lane, Nallacchiya",
    addressLocality: "Thambutthegama",
    addressCountry: "LK",
  },

  areaServed: {
    "@type": "City",
    name: "Thambutthegama",
  },

  sameAs: [
    "https://www.facebook.com/profile.php?id=61598068468924",
    "https://share.google/ItpGKloH81xqRwfJV",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(bakeryStructuredData).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />

        <ToastProvider>
          <SiteChrome>{children}</SiteChrome>
          <Snowfall />
        </ToastProvider>
      </body>
    </html>
  );
}
