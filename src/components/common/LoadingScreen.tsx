import React from 'react';
import { motion } from 'framer-motion';
import { Radio } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  submessage?: string;
  fullScreen?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Tiya TV',
  submessage = 'Loading live channels & program guide...',
  fullScreen = true,
}) => {
  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-base px-6 text-center ${
        fullScreen ? 'min-h-screen w-full fixed inset-0 z-50' : 'min-h-[60vh] w-full rounded-3xl'
      }`}
    >
      {/* Ambient Animated Background Glow */}
      <motion.div
        aria-hidden="true"
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.35, 0.55, 0.35],
        }}
        transition={{
          duration: 3.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-gradient-to-tr from-accent-purple/30 to-accent-blue/25 blur-3xl"
      />

      {/* Pulsing Signal Rings + Logo */}
      <div className="relative flex items-center justify-center">
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.75], opacity: [0.5, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          className="absolute h-20 w-20 rounded-3xl border border-accent-purple/50"
        />
        <motion.span
          aria-hidden="true"
          animate={{ scale: [1, 1.45], opacity: [0.6, 0] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            ease: 'easeOut',
            delay: 0.45,
          }}
          className="absolute h-20 w-20 rounded-3xl border border-accent-blue/50"
        />

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-accent-purple to-accent-blue shadow-glow"
        >
          <Radio className="h-9 w-9 text-white keep-white" />
        </motion.div>
      </div>

      {/* Brand & Status */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="relative mt-7 space-y-2"
      >
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {message}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">{submessage}</p>
      </motion.div>

      {/* Equalizer Signal Bars */}
      <div className="relative mt-6 flex items-end gap-1.5 h-5" aria-hidden="true">
        {[0, 0.15, 0.3, 0.45, 0.2].map((delay, idx) => (
          <motion.span
            key={idx}
            animate={{ height: ['25%', '100%', '35%', '85%', '25%'] }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
            className="w-1 rounded-full bg-gradient-to-t from-accent-purple to-accent-blue"
          />
        ))}
      </div>

      {/* Shimmer Progress Track */}
      <div className="relative mt-6 h-1 w-48 overflow-hidden rounded-full bg-white/10">
        <motion.div
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-accent-purple to-accent-blue"
        />
      </div>
    </div>
  );
};
