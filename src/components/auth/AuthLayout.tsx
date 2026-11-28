import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import PagodaLogo from "@/components/common/PagodaLogo";

type AuthLayoutProps = {
  children: ReactNode;
};

/**
 * Shared split-screen layout for the login and signup pages.
 * Left: Eventra brand panel. Right: the form panel (children).
 * The same layout serves every role (member, admin, super admin).
 */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#16050A] p-4 sm:p-6">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[28px] border border-[#5D2937] shadow-2xl lg:grid-cols-2">
        {/* Brand panel (hidden on small screens) */}
        <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden p-10 text-[#FAF6EE] lg:flex">
          <Image
            src="/images/picture.jpg"
            alt=""
            fill
            priority
            sizes="50vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(160deg,rgba(42,10,19,0.78)_0%,rgba(107,29,47,0.7)_55%,rgba(22,5,10,0.92)_100%)]"
          />

          <Link
            href="/"
            aria-label="Eventra home"
            className="relative w-fit focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light"
          >
            <PagodaLogo variant="dark" size="md" showTagline />
          </Link>

          <div className="relative max-w-sm">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-light">
              Events · Culture · Community
            </p>
            <p className="font-display mt-4 text-3xl italic leading-snug text-[#FAF6EE]">
              Let’s build a more connected and vibrant community together.
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div className="relative flex items-center bg-[radial-gradient(ellipse_at_80%_0%,#4A1424_0%,#2A0A13_60%,#1C0710_100%)] px-6 py-10 sm:px-12">
          <div className="mx-auto w-full max-w-sm">
            <Link
              href="/"
              aria-label="Eventra home"
              className="mb-8 inline-block lg:hidden"
            >
              <PagodaLogo variant="dark" size="md" />
            </Link>

            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
