"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/hooks/useAuth";

export function NavBar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/programs", label: t("programs") },
    { href: "/compare", label: t("compare") },
    { href: "/chat", label: t("chat") },
    { href: "/dashboard", label: t("dashboard") },
  ];

  const changeLocale = (newLocale: string) => {
    const parts = pathname.split("/");
    parts[1] = newLocale; // locale is always first segment
    router.push(parts.join("/"));
  };

  return (
    <header className="bg-white dark:bg-surface-800 shadow-sm border-b border-surface-200 dark:border-surface-700">
      <nav className="max-w-7xl mx-auto flex items-center justify-between p-4">
        <Link href="/" className="text-xl font-bold text-surface-900 dark:text-surface-100">
          Orientation
        </Link>
        <div className="hidden md:flex items-center space-x-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-sm font-medium",
                pathname.startsWith(link.href)
                  ? "text-brand-600 dark:text-brand-400"
                  : "text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100"
              )}
            >
              {link.label}
            </Link>
          ))}
          {/* Locale switch */}
          <select
            value={locale}
            onChange={(e) => changeLocale(e.target.value)}
            className="rounded-md border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 text-sm text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
          {user ? (
            <Button variant="ghost" size="sm" onClick={logout}>
              {t("logout")}
            </Button>
          ) : (
            <Link href="/login" className="text-sm font-medium text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100">
              {t("login")}
            </Link>
          )}
        </div>
        {/* Mobile menu */}
        <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setOpen(!open)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </nav>
      {open && (
        <div className="md:hidden bg-white dark:bg-surface-800 border-t border-surface-200 dark:border-surface-700 p-4 space-y-3">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="block text-base font-medium text-surface-700 dark:text-surface-200">
              {link.label}
            </Link>
          ))}
          <select
            value={locale}
            onChange={(e) => changeLocale(e.target.value)}
            className="w-full rounded-md border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 text-sm text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
          {user ? (
            <Button variant="ghost" size="sm" onClick={logout} className="w-full text-left">
              {t("logout")}
            </Button>
          ) : (
            <Link href="/login" className="block text-base font-medium text-surface-700 dark:text-surface-200">
              {t("login")}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}