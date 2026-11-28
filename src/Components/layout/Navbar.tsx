"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/Components/auth/AuthContext";
import PagodaLogo from "@/Components/common/PagodaLogo";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => { };

const links = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
];

export default function Navbar() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const isLanding = pathname === "/";

  // Only guests get the inline link list (Home / Events + mobile menu).
  // Members and admins get the minimal Facebook-style bar instead:
  // members → Events link + avatar, admins → Add Event button + avatar.
  const hasNavLinks = !user;
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  async function handleLogout() {
    setMobileOpen(false);
    setMenuOpen(false);
    await logout();
    router.push("/");
  }

  // Close open menus whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  // Close the profile dropdown on clicks outside of it.
  useEffect(() => {
    if (!menuOpen) return;
    function handleDocumentMouseDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => document.removeEventListener("mousedown", handleDocumentMouseDown);
  }, [menuOpen]);

  // Homepage: sticky nav bar with the logo (left) and Login / Logout (right).
  // Sticky + solid background so it stays readable as content scrolls under it.
  if (isLanding) {
    return (
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-primary/95 px-5 py-4 backdrop-blur-md md:px-10 md:py-5">
        <Link
          href="/"
          aria-label="Eventra home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light"
        >
          <PagodaLogo variant="dark" size="md" />
        </Link>

        {!mounted || loading ? null : user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-11 cursor-pointer whitespace-nowrap rounded-full border border-gold-light/80 bg-[#1A080E]/60 px-6 text-sm font-semibold text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-white/10"
          >
            Logout
          </button>
        ) : (
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-gold-light/85 bg-[#1A080E]/55 px-6 text-sm font-semibold text-[#FAF6EE] backdrop-blur-sm transition-colors hover:bg-white/10"
          >
            Login
          </Link>
        )}
      </header>
    );
  }

  // Only guests render the inline link list (see hasNavLinks above).
  const navLinkClass = (href: string) =>
    `text-sm font-medium transition-colors hover:text-gold-light ${isActive(href) ? "font-semibold text-gold-light" : "text-white/85"
    }`;

  const userMenu = user && (
    <div
      ref={menuRef}
      className="relative"
      onMouseEnter={() => setMenuOpen(true)}
      onMouseLeave={() => setMenuOpen(false)}
    >
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label="Open profile menu"
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-gold-light text-sm font-bold text-burgundy-deep ring-2 ring-gold-light/40 transition-all hover:ring-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
      >
        {(user.fullName?.trim()?.[0] ?? user.email?.[0] ?? "U").toUpperCase()}
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 pt-3"
        >
          <div className="w-52 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 shadow-xl">
            <div className="px-4 py-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.fullName ?? "User"}
              </p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>

            <div className="mx-4 my-1 border-t border-border" />

            {isAdmin && (
              <Link
                href="/my-events"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-rose-soft hover:text-primary"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                My Events
              </Link>
            )}

            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-rose-soft hover:text-primary"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              More Settings
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-sm text-secondary transition-colors hover:bg-rose-tint"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-primary/95 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:gap-8 md:px-8">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light"
          aria-label="Eventra home"
        >
          <PagodaLogo variant="dark" size="md" />
        </Link>

        {hasNavLinks && (
          <nav className="hidden gap-7 md:flex" aria-label="Main navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={navLinkClass(link.href)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-3 md:gap-4">
          {!mounted || loading ? null : user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin/events/new"
                  aria-label="Add Event"
                  className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-gold-light/60 bg-gold-light/15 px-3.5 py-2 text-sm font-semibold text-gold-light transition-colors hover:bg-gold-light hover:text-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span className="hidden sm:inline">Add Event</span>
                </Link>
              )}
              {user.role === "MEMBER" && (
                <Link href="/events" className={navLinkClass("/events")}>
                  Events
                </Link>
              )}
              {userMenu}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-full border border-white/50 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="whitespace-nowrap rounded-full bg-gold-light px-4 py-2 text-sm font-semibold text-burgundy-deep transition-colors hover:bg-gold"
              >
                Sign Up
              </Link>
            </>
          )}

          {hasNavLinks && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="cursor-pointer rounded-lg border border-white/40 p-2 text-white md:hidden"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileOpen ? (
                  <>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </>
                ) : (
                  <>
                    <path d="M4 6h16" />
                    <path d="M4 12h16" />
                    <path d="M4 18h16" />
                  </>
                )}
              </svg>
            </button>
          )}
        </div>
      </div>

      {mobileOpen && hasNavLinks && (
        <nav
          className="absolute left-0 right-0 top-full z-50 flex flex-col gap-1 border-b border-white/10 bg-primary px-4 py-3 shadow-lg md:hidden"
          aria-label="Mobile navigation"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`rounded-lg px-4 py-3 text-sm transition-colors hover:bg-white/10 hover:text-gold-light ${isActive(link.href) ? "font-semibold text-gold-light" : "text-white/85"
                }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
