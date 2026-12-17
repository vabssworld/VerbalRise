export function EmptyStateArt({ className = "h-24 w-24" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="46" fill="#F3EFE7" stroke="#E6E0D4" strokeWidth="1.5" />
      <path
        d="M36 74C42 58 53 49 66 49C75 49 82 44 86 37"
        stroke="#1C6E7D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M34 84H86"
        stroke="#D3CAB9"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="86" cy="37" r="5" fill="#E46036" />
      <circle cx="48" cy="59" r="3" fill="#122138" />
    </svg>
  );
}

export function GrowthStepArt({ className = "h-28 w-full max-w-[220px]" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 110"
      fill="none"
      aria-hidden="true"
    >
      <rect x="8" y="76" width="38" height="22" rx="6" fill="#EBE5DA" />
      <rect x="58" y="58" width="38" height="40" rx="6" fill="#C6E2E6" />
      <rect x="108" y="38" width="38" height="60" rx="6" fill="#1C6E7D" />
      <rect x="158" y="18" width="44" height="80" rx="6" fill="#E46036" />
      <path
        d="M26 66C56 54 90 38 176 12"
        stroke="#122138"
        strokeWidth="2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VrPilotConceptArt({ className = "h-36 w-full" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 140"
      fill="none"
      aria-hidden="true"
    >
      <rect x="12" y="16" width="296" height="108" rx="18" fill="#FAF8F4" stroke="#D3CAB9" strokeWidth="1.5" />
      <ellipse cx="160" cy="84" rx="96" ry="22" fill="#EAF4F5" stroke="#1C6E7D" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="110" cy="56" r="10" fill="#EBE5DA" stroke="#4B5A70" strokeWidth="1.5" />
      <circle cx="160" cy="48" r="12" fill="#FDF0EB" stroke="#E46036" strokeWidth="1.8" />
      <circle cx="210" cy="56" r="10" fill="#EBE5DA" stroke="#4B5A70" strokeWidth="1.5" />
      <rect x="128" y="74" width="64" height="18" rx="9" fill="#122138" />
      <path d="M144 83H176" stroke="#FAF8F4" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
