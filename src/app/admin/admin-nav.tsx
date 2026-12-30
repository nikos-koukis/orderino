"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { el } from "@/i18n/el";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: el.admin.orders },
  { href: "/admin/products", label: el.admin.products },
  { href: "/admin/clients", label: el.admin.clients },
] as const;

/** Pages under a menu item keep it marked. Every address starts with "/admin", so that one is compared in full. */
function isInSection(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === href || pathname === "/admin/history";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label={el.admin.navLabel} className="-mb-0.5 flex w-full gap-6 sm:ml-auto sm:w-auto">
      {links.map(({ href, label }) => {
        const isCurrent = isInSection(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : isCurrent ? "true" : undefined}
            className={cn(
              "border-b-4 border-transparent py-2.5 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring",
              isCurrent ? "border-primary text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
