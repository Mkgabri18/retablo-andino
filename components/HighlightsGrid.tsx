"use client";

import React from "react";
import { motion } from "framer-motion";
import { siteConfig } from "@/config/site";
import { ICON_MAP } from "./Icons";

export const HighlightsGrid: React.FC = () => {
  const { highlights } = siteConfig;

  return (
    <section
      id={highlights.sectionId}
      className="relative w-full py-32 px-6 md:px-16 bg-background text-foreground border-t border-foreground/5"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-20">
          <span className="text-xs font-mono tracking-[0.3em] uppercase text-accent mb-3">
            {highlights.eyebrow}
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light text-foreground/95 tracking-tight mb-6">
            {highlights.title}
          </h2>
          <p className="text-sm sm:text-base text-foreground/70 font-light leading-relaxed">
            {highlights.description}
          </p>
        </div>

        {/* 4 Highlight Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.items.map((item, idx) => {
            const Icon = ICON_MAP[item.icon];
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="glass-panel p-8 rounded-2xl border border-foreground/10 hover:border-accent/40 transition-all duration-300 flex flex-col justify-between group hover:shadow-[0_10px_30px_rgb(var(--color-accent)/0.15)]"
              >
                <div>
                  <div className="w-full flex items-center justify-between mb-6">
                    <span className="text-2xl font-serif text-accent font-normal">
                      {item.metric}
                    </span>
                    <div className="w-10 h-10 rounded-full border border-foreground/10 flex items-center justify-center text-foreground/60 group-hover:text-accent group-hover:border-accent/50 transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <span className="text-[10px] font-mono tracking-widest uppercase text-foreground/40 block mb-1">
                    {item.subtitle}
                  </span>
                  <h3 className="font-serif text-xl font-light text-foreground/95 mb-4 group-hover:text-foreground transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-xs text-foreground/60 leading-relaxed mb-6 font-light">
                    {item.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-foreground/5">
                  <span className="text-[9px] font-mono tracking-widest uppercase text-accent block mb-2">
                    {highlights.tagsLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-foreground/5 border border-foreground/5 text-foreground/70"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Editorial Quote Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-20 p-8 md:p-14 rounded-3xl glass-panel border border-accent/20 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 blur-[100px] pointer-events-none" />
          <div className="max-w-3xl">
            <span className="text-xs font-mono uppercase tracking-[0.3em] text-accent mb-4 block">
              {highlights.quoteBanner.eyebrow}
            </span>
            <blockquote className="font-serif text-2xl sm:text-3xl md:text-4xl font-light text-foreground/95 leading-snug mb-6">
              &ldquo;{highlights.quoteBanner.quote}&rdquo;
            </blockquote>
            <p className="text-xs sm:text-sm font-mono text-foreground/50 tracking-wider">
              {highlights.quoteBanner.attribution}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
