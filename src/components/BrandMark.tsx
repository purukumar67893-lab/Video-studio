interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-6 h-6' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="8" fill="var(--studio-action)" />
      <rect x="6.5" y="11" width="2.4" height="6" rx="1.2" fill="#FFFFFF" />
      <rect x="10.8" y="7" width="2.4" height="14" rx="1.2" fill="#FFFFFF" />
      <rect x="15.1" y="9.5" width="2.4" height="9" rx="1.2" fill="#FFFFFF" />
      <rect x="19.4" y="12" width="2.4" height="4" rx="1.2" fill="#FFFFFF" />
    </svg>
  );
}
