"use client";

import React from "react";
import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";
import { ArrowDown, Award, Globe, Compass } from "./Icons";

export const Hero: React.FC = () => {
  const { hero } = siteConfig;

  return (
    <section
      id="hero"
      className="relative min-h-screen w-full flex flex-col justify-between items-center px-6 md:px-16 pt-32 pb-16 bg-background text-foreground overflow-hidden"
    >
      {/* Background Ambience & Radial Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-accent/10 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute inset-0 bg-grain pointer-events-none opacity-40" />

      {/* Top Pre-Title & Badge */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left"
      >
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/30 bg-accent/10 text-xs font-mono tracking-widest text-accent uppercase">
          <Award className="w-3.5 h-3.5" />
          <span>{hero.badge}</span>
        </div>
        <span className="hidden sm:inline text-foreground/30 text-xs">•</span>
        <span className="text-xs font-mono tracking-widest text-foreground/50 uppercase">
          {hero.secondaryBadge}
        </span>
      </motion.div>

      {/* Main Headline */}
      <div className="flex flex-col items-center text-center max-w-4xl my-auto py-12">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-xs sm:text-sm font-mono tracking-[0.35em] uppercase text-foreground/60 mb-6 flex items-center gap-3"
        >
          <span className="w-8 h-[1px] bg-foreground/20" />
          <span>{hero.eyebrow}</span>
          <span className="w-8 h-[1px] bg-foreground/20" />
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
          className="font-serif text-6xl sm:text-8xl md:text-9xl font-light tracking-tight text-foreground/95 mb-8"
        >
          {hero.headline}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-base sm:text-lg md:text-xl text-foreground/70 font-light max-w-2xl leading-relaxed mb-10"
        >
          {hero.description}
        </motion.p>

        {/* CTA Cluster */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col sm:flex-row items-center gap-4"
        >
          <a
            href={hero.primaryCta.href}
            className="group flex items-center gap-3 px-8 py-4 rounded-full bg-accent text-background hover:bg-accent-light font-mono text-xs uppercase tracking-widest font-semibold transition-all duration-300 shadow-[0_0_25px_rgb(var(--color-accent)/0.4)] hover:shadow-[0_0_35px_rgb(var(--color-accent)/0.7)]"
          >
            <span>{hero.primaryCta.label}</span>
            <ArrowDown className="w-4 h-4 group-hover:translate-y-1 transition-transform" />
          </a>

          <a
            href={hero.secondaryCta.href}
            className="flex items-center gap-2 px-8 py-4 rounded-full border border-foreground/20 hover:border-foreground/50 text-foreground/80 hover:text-foreground font-mono text-xs uppercase tracking-widest transition-all"
          >
            <Compass className="w-3.5 h-3.5 text-accent" />
            <span>{hero.secondaryCta.label}</span>
          </a>
        </motion.div>
      </div>

      {/* Bottom Coordinates & Scroll Prompt */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.8 }}
        className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono text-foreground/40 tracking-widest uppercase border-t border-foreground/5 pt-6"
      >
        <div className="flex items-center gap-2">
          <Globe className="w-3.5 h-3.5 text-accent" />
          <span>{hero.locationLabel}</span>
        </div>
        <div className="flex items-center gap-2 text-foreground/60 animate-pulse">
          <span>{hero.scrollPrompt}</span>
        </div>
        <div>
          <span>{hero.coordinates}</span>
        </div>
      </motion.div>
    </section>
  );
};
