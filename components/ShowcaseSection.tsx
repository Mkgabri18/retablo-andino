"use client";

import React from "react";
import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";

export const ShowcaseSection: React.FC = () => {
  const { showcase } = siteConfig;

  return (
    <section
      id={showcase.sectionId}
      className="relative w-full py-32 px-6 md:px-16 bg-background text-foreground border-t border-foreground/5"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left Column: Narrative & Stats */}
          <div>
            <span className="text-xs font-mono tracking-[0.3em] uppercase text-accent mb-3 block">
              {showcase.eyebrow}
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl font-light text-foreground/95 tracking-tight leading-tight mb-8">
              {showcase.title}
            </h2>
            {showcase.paragraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={`text-sm sm:text-base text-foreground/70 font-light leading-relaxed ${
                  idx === showcase.paragraphs.length - 1 ? "mb-8" : "mb-6"
                }`}
              >
                {paragraph}
              </p>
            ))}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-foreground/10">
              {showcase.stats.map((stat) => (
                <div key={stat.label}>
                  <span className="font-serif text-3xl font-light text-accent block mb-1">
                    {stat.value}
                  </span>
                  <span className="text-[10px] font-mono tracking-widest uppercase text-foreground/50">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Featured Cards */}
          <div className="flex flex-col gap-6">
            {showcase.cards.map((card) => (
              <motion.div
                key={card.title}
                whileHover={{ y: -4 }}
                className="glass-panel p-8 rounded-2xl border border-foreground/10 hover:border-accent/50 transition-all relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono uppercase tracking-[0.2em] text-accent">
                    {card.badge}
                  </span>
                  <span className="text-xs font-mono text-foreground/40">{card.meta}</span>
                </div>
                <h3 className="font-serif text-2xl font-light text-foreground/95 mb-2">
                  {card.title}
                </h3>
                <p className="text-xs text-foreground/60 font-light leading-relaxed mb-4">
                  {card.description}
                </p>
                <div className="flex items-center justify-between text-[11px] font-mono text-foreground/40 pt-4 border-t border-foreground/5">
                  <span>{card.footerLeft}</span>
                  <span className="text-accent">{card.footerRight}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
