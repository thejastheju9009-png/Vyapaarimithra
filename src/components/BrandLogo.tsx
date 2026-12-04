export function BrandLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="VyaapaarMitra AI logo"
      className="shrink-0"
    >
      <rect width="44" height="44" rx="12" fill="#102A43" />
      {/* Kirana shop awning & storefront base */}
      <path
        d="M9 17.5L12.5 11H31.5L35 17.5H9Z"
        fill="#E8F7EF"
      />
      <path
        d="M11 17.5V33H33V17.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Upward growth arrow */}
      <path
        d="M15 28L20.5 22.5L24.5 25.5L30 19.5"
        stroke="#16A36A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 19.5H30V23.5"
        stroke="#16A36A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* AI neural node */}
      <circle cx="33" cy="11" r="4" fill="#16A36A" stroke="#102A43" strokeWidth="1.5" />
    </svg>
  );
}
