import Link from "next/link";
import { PagodaIcon } from "@/components/common/PagodaLogo";

type Props = {
  title: string;
  description?: string;
};

export default function ComingSoon({ title, description }: Props) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-20">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface px-8 py-12 text-center shadow-sm">
        <span className="inline-flex rounded-full border border-gold-light/50 bg-rose-soft px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-secondary">
          Coming Soon
        </span>

        <div className="mt-6 flex justify-center">
          <PagodaIcon variant="light" size={54} />
        </div>

        <h1 className="font-display mt-4 text-3xl font-bold text-foreground">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {description ??
            "We're crafting this page right now. Check back soon!"}
        </p>

        <Link
          href="/"
          className="mt-7 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}
