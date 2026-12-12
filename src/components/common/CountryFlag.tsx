import React, { useState } from 'react';
import { Globe, Tv } from 'lucide-react';
import { getCountryFlag, normalizeCountryCode } from '@/utils/countryLanguage';

interface CountryFlagProps {
  code: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CountryFlag: React.FC<CountryFlagProps> = ({
  code,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const norm = normalizeCountryCode(code);

  const sizeClasses =
    size === 'sm'
      ? 'h-3.5 w-5 rounded-[3px]'
      : size === 'lg'
        ? 'h-7 w-10 rounded-md'
        : 'h-5 w-7 rounded';

  if (norm === 'INTL') {
    return (
      <span
        className={`inline-flex items-center justify-center bg-accent-blue/15 text-accent-blue shrink-0 ${sizeClasses} ${className}`}
        aria-label="International"
      >
        <Globe className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} />
      </span>
    );
  }

  if (!/^[A-Z]{2}$/.test(norm) || failed) {
    if (!/^[A-Z]{2}$/.test(norm)) {
      return (
        <span
          className={`inline-flex items-center justify-center bg-white/10 text-zinc-400 shrink-0 ${sizeClasses} ${className}`}
          aria-label="Unknown region"
        >
          <Tv className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} />
        </span>
      );
    }
    return <span className={`shrink-0 ${className}`}>{getCountryFlag(norm)}</span>;
  }

  return (
    <img
      src={`https://flagcdn.com/w80/${norm.toLowerCase()}.png`}
      srcSet={`https://flagcdn.com/w160/${norm.toLowerCase()}.png 2x`}
      alt={norm}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`inline-block object-cover border border-white/10 shadow-sm shrink-0 ${sizeClasses} ${className}`}
    />
  );
};
