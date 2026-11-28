import { useId } from "react";

export function DueDayLogo({ size = 32, className, muted = false }: { size?: number; className?: string; muted?: boolean }) {
  const id = `dd-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label="DueDay" className={className} style={muted ? { filter: "grayscale(1)", opacity: 0.45 } : undefined}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3B63E0" /><stop offset="1" stopColor="#1E3A9E" /></linearGradient></defs>
      <rect width="48" height="48" rx="12" fill={`url(#${id})`} />
      <rect x="11" y="13" width="26" height="24" rx="4" fill="none" stroke="#fff" strokeWidth="2.5" />
      <path d="M11 20h26" stroke="#fff" strokeWidth="2.5" />
      <path d="M18 10v6M30 10v6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18.5 28.5l4 4 7.5-8" fill="none" stroke="#FFB38A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SupplierMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label="Shree Packaging Works" className={className}>
      <rect width="48" height="48" rx="12" fill="#111827" />
      <path d="M24 9l12 6.5v13L24 35l-12-6.5v-13z" fill="none" stroke="#FFB38A" strokeWidth="1.6" strokeLinejoin="round" opacity=".9" />
      <text x="24" y="27.5" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="13" fontWeight="800" fill="#fff">SP</text>
    </svg>
  );
}

export function Wordmark({ inverted = false, className = "" }: { inverted?: boolean; className?: string }) {
  return (
    <span className={`font-extrabold tracking-[-0.02em] ${inverted ? "text-primary-foreground" : "text-ink"} ${className}`}>
      Due<span className={inverted ? "" : "text-brand"}>Day</span>
    </span>
  );
}

export const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="dd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B63E0"/><stop offset="1" stop-color="#1E3A9E"/></linearGradient></defs><rect width="48" height="48" rx="12" fill="url(#dd)"/><rect x="11" y="13" width="26" height="24" rx="4" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M11 20h26" stroke="#fff" stroke-width="2.5"/><path d="M18 10v6M30 10v6" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M18.5 28.5l4 4 7.5-8" fill="none" stroke="#FFB38A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')}`;
