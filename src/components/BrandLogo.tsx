import { useEffect, useState } from 'react';
import { isSafeUrlValue } from '../data/defaults';

interface BrandLogoProps {
  logoUrl?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
};

function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^(yayasan|lembaga|pondok)$/i.test(w));
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'BI';
}

export function BrandLogo({ logoUrl, name, size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const cleaned = (logoUrl ?? '').trim();

  useEffect(() => {
    setFailed(false);
  }, [cleaned]);

  const sizeClass = SIZE_CLASSES[size];

  if (cleaned && isSafeUrlValue(cleaned, true) && !failed) {
    return (
      <img
        src={cleaned}
        alt={`Logo ${name}`}
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 object-contain bg-white border border-[#DFE4E0] p-0.5 ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} shrink-0 inline-flex items-center justify-center bg-[#14532D] text-white font-serif font-semibold tracking-tight select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
