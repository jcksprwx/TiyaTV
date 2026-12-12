import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface LoadingScreenProps {
  message?: string;
  submessage?: string;
  fullScreen?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Tiya TV',
  submessage = 'Tuning in live channels & program guide...',
  fullScreen = true,
}) => {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-base px-6 text-center select-none ${
        fullScreen ? 'min-h-screen w-full fixed inset-0 z-50' : 'min-h-[60vh] w-full rounded-3xl'
      }`}
    >
      {/* Orbiting Ambient Aurora Orbs */}
      <motion.div
        aria-hidden="true"
        animate={{
          scale: [1, 1.2, 1],
          x: [-20, 20, -20],
          y: [-10, 15, -10],
          opacity: [0.35, 0.6, 0.35],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute h-96 w-96 rounded-full bg-accent-purple/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{
          scale: [1.1, 0.95, 1.1],
          x: [25, -25, 25],
          y: [15, -15, 15],
          opacity: [0.25, 0.5, 0.25],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-accent-blue/25 blur-3xl"
      />

      {/* Rotating Halo Rings + Floating Transparent Logo */}
      <div className="relative flex h-40 w-40 items-center justify-center">
        {/* Outer dashed rotating ring */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border border-dashed border-accent-purple/40"
        />

        {/* Inner counter-rotating gradient ring */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: -360 }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-3 rounded-full border-2 border-transparent border-t-accent-purple border-r-accent-blue/70"
        />

        {/* Expanding pulse wave */}
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.85, 1.45], opacity: [0.5, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
          className="absolute h-28 w-28 rounded-full border border-accent-purple/45"
        />

        {/* Soft radial spotlight behind transparent logo */}
        <div
          aria-hidden="true"
          className="absolute h-28 w-28 rounded-full bg-gradient-to-br from-accent-purple/20 to-accent-blue/20 blur-md"
        />

        {/* Floating Transparent Logo */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{
            scale: [1, 1.04, 1],
            y: [0, -5, 0],
            opacity: imgLoaded ? 1 : 0.9,
          }}
          transition={{
            scale: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
            opacity: { duration: 0.4 },
          }}
          className="relative z-10 flex h-28 w-28 items-center justify-center"
        >
          <img
            src="/logo.png"
            alt="Tiya TV Logo"
            loading="eager"
            decoding="sync"
            onLoad={() => setImgLoaded(true)}
            className="h-full w-full object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
          />
        </motion.div>
      </div>

      {/* Brand Title & Status */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.15 }}
        className="relative mt-6 space-y-2"
      >
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-accent-purple via-accent-blue to-accent-purple bg-clip-text text-transparent">
          {message}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">{submessage}</p>
      </motion.div>

      {/* Equalizer Signal Bars */}
      <div className="relative mt-6 flex items-end gap-1.5 h-6" aria-hidden="true">
        {[0, 0.25, 0.5, 0.75, 0.35, 0.6].map((delay, idx) => (
          <motion.span
            key={idx}
            animate={{ height: ['22%', '100%', '35%', '90%', '22%'] }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
            className="w-1.5 rounded-full bg-gradient-to-t from-accent-purple to-accent-blue"
          />
        ))}
      </div>

      {/* Shimmer Progress Track */}
      <div className="relative mt-6 h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
        <motion.div
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-accent-purple to-accent-blue"
        />
      </div>
    </div>
  );
};
