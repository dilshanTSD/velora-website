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

export const metadata: Metadata = {
  title: "Ve' Lora | Bakery & Patisserie",
  description:
    "A World of Taste & Delight. Discover beautiful cakes, desserts, pastries, cookies and savoury delights from Ve' Lora.",
  applicationName: "Ve' Lora",
  keywords: [
    "Ve' Lora",
    "Bakery",
    "Patisserie",
    "Custom Cakes",
    "Desserts",
    "Pastries",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ToastProvider>
          <SiteChrome>{children}</SiteChrome>
          <Snowfall />
        </ToastProvider>
      </body>
    </html>
  );
}
