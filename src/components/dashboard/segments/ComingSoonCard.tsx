import { PagodaIcon } from "@/components/common/PagodaLogo";

export function ComingSoonCard() {
  return (
    <div className="flex min-h-[calc(100vh-230px)] flex-col items-center justify-center rounded-2xl border border-[#E8E1D7] bg-white px-8 py-16 text-center shadow-xs">
      <div className="mb-6 flex justify-center">
        <PagodaIcon variant="light" size={72} />
      </div>
      <h2 className="font-serif text-2xl font-bold text-[#702832] sm:text-3xl">
        Coming Soon
      </h2>
      <p className="mt-3 text-sm text-[#78716C] sm:text-base">
        This section is being prepared. Stay tuned.
      </p>
    </div>
  );
}
