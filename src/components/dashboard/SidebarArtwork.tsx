export function SidebarArtwork() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none w-full select-none text-[#DFBA73]"
    >
      {/* Traditional Newari carved wooden frieze border at the bottom */}
      <div className="border-t border-[#DFBA73]/30 pt-1.5 opacity-60">
        <svg
          viewBox="0 0 250 20"
          className="h-5 w-full object-cover"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Repeating floral & geometric arch pattern */}
          <path
            d="
              M 0 10 Q 12.5 0 25 10 Q 37.5 20 50 10 Q 62.5 0 75 10 Q 87.5 20 100 10
              Q 112.5 0 125 10 Q 137.5 20 150 10 Q 162.5 0 175 10 Q 187.5 20 200 10
              Q 212.5 0 225 10 Q 237.5 20 250 10
            "
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="
              M 0 14 Q 12.5 4 25 14 Q 37.5 24 50 14 Q 62.5 4 75 14 Q 87.5 24 100 14
              Q 112.5 4 125 14 Q 137.5 24 150 14 Q 162.5 4 175 14 Q 187.5 24 200 14
              Q 212.5 4 225 14 Q 237.5 24 250 14
            "
            stroke="currentColor"
            strokeWidth="0.8"
            opacity="0.7"
          />
          {/* Micro dots */}
          <circle cx="25" cy="5" r="1.5" fill="currentColor" />
          <circle cx="75" cy="5" r="1.5" fill="currentColor" />
          <circle cx="125" cy="5" r="1.5" fill="currentColor" />
          <circle cx="175" cy="5" r="1.5" fill="currentColor" />
          <circle cx="225" cy="5" r="1.5" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
}
