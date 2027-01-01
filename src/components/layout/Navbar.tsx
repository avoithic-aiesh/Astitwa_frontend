"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";
import PagodaLogo from "@/components/common/PagodaLogo";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { KanbanSquare, ShieldCheck } from "lucide-react";
import { hasTaskBoard, isEmployee, isOrganizationAdmin, isSuperAdmin } from "@/lib/roles";
import UserAvatar from "@/components/profile/UserAvatar";

const emptySubscribe = () => () => { };

export default function Navbar() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const isAdmin = isOrganizationAdmin(user);
  const isPlatformAdmin = isSuperAdmin(user);
  const showTaskBoard = hasTaskBoard(user);

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    router.push("/");
  }

  // On the home page the bar floats transparent over the hero and fills in
  // once the page is scrolled.
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close open menus whenever the route changes.
  useEffect(() => {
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

  // Style for the "My Events" link shown to members.
  const navLinkClass = (href: string) =>
    `text-sm font-medium transition-colors hover:text-soft-white ${isActive(href) ? "font-semibold text-soft-white" : "text-soft-white/70"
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
        className="flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-red-600 text-sm font-bold text-white ring-2 ring-white/30 transition-all hover:bg-red-500 hover:ring-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {user.avatarUrl ? (
          <UserAvatar user={user} size="sm" />
        ) : (
          (user.fullName?.trim()?.[0] ?? user.email?.[0] ?? "U").toUpperCase()
        )}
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

            {isPlatformAdmin && (
              <Link
                href="/platform"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-rose-soft hover:text-primary"
              >
                <ShieldCheck size={16} aria-hidden="true" />
                Platform Console
              </Link>
            )}

            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-rose-soft hover:text-primary"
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
                    <rect x="3" y="3" width="7" height="9" />
                    <rect x="14" y="3" width="7" height="5" />
                    <rect x="14" y="12" width="7" height="9" />
                    <rect x="3" y="16" width="7" height="5" />
                  </svg>
                  Admin Dashboard
                </Link>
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
              </>
            )}

            {showTaskBoard && (
              <Link
                href="/employee"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-rose-soft hover:text-primary"
              >
                <KanbanSquare size={16} aria-hidden="true" />
                My Tasks
              </Link>
            )}

            <Link
              href="/notifications"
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
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              Notifications
            </Link>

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

  // Hidden in the admin dashboard, platform console and task board, which have their own chrome.
  if (["/admin", "/platform", "/employee"].some((area) => pathname.startsWith(area))) {
    return null;
  }

  return (
    <header
      className={`top-0 z-40 border-b transition-colors duration-300 ${
        isHome ? "fixed inset-x-0" : "sticky"
      } ${
        isHome && !scrolled
          ? "border-transparent bg-transparent"
          : "border-white/10 bg-primary/95 backdrop-blur-md"
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:gap-8 md:px-8">
        <Link
          href="/"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-soft-white"
          aria-label="Eventra home"
        >
          <PagodaLogo variant="dark" size="md" />
        </Link>

        <div className="flex shrink-0 items-center gap-3 md:gap-4">
          {!mounted || loading ? null : user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin/events/create"
                  aria-label="Add Event"
                  className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-soft-white/60 bg-soft-white/15 px-3.5 py-2 text-sm font-semibold text-soft-white transition-colors hover:bg-soft-white hover:text-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-soft-white"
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
                <Link href="/my-events" className={navLinkClass("/my-events")}>
                  My Events
                </Link>
              )}
              {isEmployee(user) && (
                <Link href="/employee" className={navLinkClass("/employee")}>
                  My Tasks
                </Link>
              )}
              {userMenu}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-lg border border-soft-white/70 px-4 py-2 text-sm font-semibold text-soft-white transition-colors hover:bg-soft-white/10"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="whitespace-nowrap rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
