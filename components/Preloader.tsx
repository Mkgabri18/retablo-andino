"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { siteConfig } from "@/config/site";

interface PreloaderProps {
  progress: number;
  isLoaded: boolean;
  totalFrames: number;
  loadedFrames: number;
}

export const Preloader: React.FC<PreloaderProps> = ({
  progress,
  isLoaded,
  totalFrames,
  loadedFrames,
}) => {
  const { preloader, brand } = siteConfig;

  return (
    <AnimatePresence>
      {!isLoaded && (
        <motion.div
          key="preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.02,
            transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-background px-6 py-12 md:px-16 md:py-16 text-foreground select-none"
        >
          {/* Top Brand Marker */}
          <div className="w-full flex justify-between items-center text-xs tracking-widest uppercase text-foreground/50 font-mono">
            <span className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-accent animate-pulse" />
              {preloader.topLeft}
            </span>
            <span className="hidden sm:inline">{preloader.topCenter}</span>
            <span className="text-accent">{preloader.topRight}</span>
          </div>

          {/* Centerpiece: Editorial Title & Progress */}
          <div className="flex flex-col items-center text-center max-w-2xl">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-xs uppercase tracking-[0.3em] text-accent font-mono mb-3"
            >
              {preloader.eyebrow}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="font-serif text-4xl sm:text-6xl md:text-7xl font-light tracking-tight text-foreground/95 mb-6"
            >
              {brand.spacedName}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-sm sm:text-base text-foreground/60 font-light italic max-w-md mb-12"
            >
              &ldquo;{preloader.quote}&rdquo;
            </motion.p>

            {/* Linear Progress Bar */}
            <div className="w-full max-w-md flex flex-col items-center gap-3">
              <div className="w-full h-[2px] bg-foreground/10 rounded-full overflow-hidden relative">
                <motion.div
                  className="h-full bg-accent shadow-[0_0_12px_rgb(var(--color-accent))]"
                  style={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut", duration: 0.15 }}
                />
              </div>

              <div className="w-full flex justify-between items-center text-xs font-mono text-foreground/50">
                <span className="tracking-widest">
                  {preloader.progressLabel} [{loadedFrames}/{totalFrames}]
                </span>
                <span className="text-accent font-semibold tracking-wider">
                  {Math.round(progress)}%
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Footnote */}
          <div className="w-full flex justify-between items-center text-[10px] tracking-widest uppercase text-foreground/40 font-mono">
            <span>{preloader.footerLeft}</span>
            <span>{preloader.footerRight}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
