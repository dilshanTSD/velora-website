"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOutAdmin } from "../actions";

const navigation = [
  { label: "Overview", href: "/admin", icon: "⌂" },
  { label: "Products", href: "/admin/products", icon: "◇" },
  { label: "Categories", href: "/admin/categories", icon: "▦" },
  { label: "Offers", href: "/admin/offers", icon: "✧" },
  // { label: "Orders", href: "/admin/orders", icon: "▤" },
  { label: "Reviews", href: "/admin/reviews", icon: "☆" },
  // { label: "Media Library", href: "/admin/media", icon: "▧" },
  // { label: "Settings", href: "/admin/settings", icon: "⚙" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#eadfd9] bg-white px-4 shadow-sm md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#faf1f3] text-2xl text-[#a45f78]"
        >
          ☰
        </button>

        <Image
          src="/images/Seconder.png"
          alt="Ve' Lora"
          width={140}
          height={48}
          priority
          className="h-auto w-32 object-contain"
        />

        <div className="w-10" />
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col overflow-y-auto border-r border-[#eadfd9] bg-white px-4 py-7 shadow-xl transition-all duration-300 md:sticky md:top-0 md:z-20 md:min-h-screen md:shadow-none ${
          collapsed ? "md:w-24" : "md:w-72"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg bg-[#faf1f3] text-lg text-[#a45f78] md:hidden"
        >
          ✕
        </button>

        {/* Desktop Collapse Button */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          className="absolute -right-3 top-10 z-20 hidden h-7 w-7 items-center justify-center rounded-full border border-[#eadfd9] bg-white text-sm text-[#8d665e] shadow-sm transition hover:bg-[#f8e8ed] md:flex"
        >
          {collapsed ? "→" : "←"}
        </button>

        {/* Logo */}
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className={`mb-10 mt-7 flex flex-col items-center md:mt-0 ${
            collapsed ? "px-0" : "px-2"
          }`}
        >
          <Image
            src="/images/Seconder.png"
            alt="Ve' Lora Bakery & Patisserie"
            width={190}
            height={65}
            priority
            className={`h-auto object-contain transition-all duration-300 ${
              collapsed ? "w-14" : "w-48"
            }`}
          />

          {!collapsed && (
            <span className="mt-2 text-[9px] font-semibold uppercase tracking-[0.3em] text-[#ad9576]">
              Administration
            </span>
          )}
        </Link>

        {!collapsed && (
          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#b19b91]">
            Workspace
          </p>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-2">
          {navigation.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center rounded-xl py-3.5 text-sm transition-all duration-200 ${
                  collapsed ? "justify-center px-2" : "gap-4 px-4"
                } ${
                  active
                    ? "bg-[#f8e8ed] font-semibold text-[#a45f78] shadow-sm shadow-[#a45f78]/5"
                    : "text-[#806f68] hover:bg-[#faf1f3] hover:text-[#a45f78]"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg transition ${
                    active
                      ? "bg-[#f1d6df] text-[#a45f78]"
                      : "bg-[#f8f0ec] text-[#987e72] group-hover:bg-[#f5e5e9] group-hover:text-[#a45f78]"
                  }`}
                >
                  {item.icon}
                </span>

                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="border-t border-[#f0e7e2] pt-5">
          {!collapsed && (
            <div className="mb-4 rounded-xl bg-[#faf5f2] p-4">
              <p className="text-xs font-semibold text-[#745b51]">
                Ve&apos; Lora Admin
              </p>
              <p className="mt-1 text-[11px] text-[#a28d83]">
                Management Portal
              </p>
            </div>
          )}

          <form action={signOutAdmin}>
            <button
              type="submit"
              title={collapsed ? "Sign Out" : undefined}
              className={`flex w-full items-center rounded-xl py-3 text-sm font-medium text-[#a16d65] transition hover:bg-[#fbefed] ${
                collapsed ? "justify-center px-2" : "px-4"
              }`}
            >
              <span className="text-lg">↪</span>
              {!collapsed && <span className="ml-3">Sign Out</span>}
            </button>
          </form>

          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            title={collapsed ? "View Website" : undefined}
            className={`mt-2 flex items-center rounded-xl py-3 text-xs text-[#a28d83] transition hover:bg-[#faf5f2] hover:text-[#8d665e] ${
              collapsed ? "justify-center px-2" : "px-4"
            }`}
          >
            <span className="text-base">←</span>
            {!collapsed && <span className="ml-3">View Website</span>}
          </Link>
        </div>
      </aside>
    </>
  );
}
