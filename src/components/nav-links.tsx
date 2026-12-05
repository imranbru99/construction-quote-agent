"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items, className, label }: { items: { href: string; label: string }[]; className: string; label: string }) {
  const pathname = usePathname();
  return (
    <nav className={className} aria-label={label}>
      {items.map((item) => {
        const active = item.href === "/app" || item.href === "/admin" || item.href === "/"
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
