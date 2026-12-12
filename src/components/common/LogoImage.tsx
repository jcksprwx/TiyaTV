import React, { useState } from 'react';

interface LogoImageProps {
  src?: string;
  name: string;
  className?: string;
}

export const LogoImage: React.FC<LogoImageProps> = ({ src, name, className = '' }) => {
  const [failed, setFailed] = useState(false);

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'TV';

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-accent-purple/25 to-accent-blue/20 text-zinc-200 font-bold tracking-wider select-none ${className}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-contain ${className}`}
    />
  );
};
