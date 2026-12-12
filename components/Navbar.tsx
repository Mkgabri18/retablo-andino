"use client";

import React, { useState, useEffect } from "react";
import { siteConfig } from "@/config/site";
import { Volume2, VolumeX, Menu, X, Sparkles } from "./Icons";

export const Navbar: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [soundActive, setSoundActive] = useState(false);
  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Subtle ambient harmonic synthesizer using Web Audio API
  const toggleAmbientSound = () => {
    if (!soundActive) {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = audioCtx || new AudioContextClass();
        if (ctx.state === "suspended") {
          ctx.resume();
        }

        if (!audioCtx) {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gainNode = ctx.createGain();
          const filter = ctx.createBiquadFilter();

          filter.type = "lowpass";
          filter.frequency.setValueAtTime(320, ctx.currentTime);

          osc1.type = "sine";
          osc1.frequency.setValueAtTime(108, ctx.currentTime);
          osc2.type = "triangle";
          osc2.frequency.setValueAtTime(162, ctx.currentTime);

          gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 3);

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gainNode);
          gainNode.connect(ctx.destination);

          osc1.start();
          osc2.start();

          setAudioCtx(ctx);
        }

        setSoundActive(true);
      } catch (e) {
        console.warn("Web Audio not allowed or failed:", e);
      }
    } else {
      if (audioCtx) {
        audioCtx.suspend();
      }
      setSoundActive(false);
    }
  };

  const homeHref = siteConfig.features.showStandaloneHero
    ? "#hero"
    : siteConfig.navigation.homeHref;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        scrolled
          ? "bg-background/85 backdrop-blur-md border-b border-foreground/5 shadow-[0_4px_30px_rgba(0,0,0,0.4)]"
          : "bg-transparent"
      }`}
    >
      <div
        className={`max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between transition-all duration-500 ${
          scrolled ? "h-16" : "h-20"
        }`}
      >
        {/* Brand */}
        <a href={homeHref} className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-full border border-foreground/20 flex items-center justify-center group-hover:border-accent transition-colors">
            <span className="font-serif text-sm font-light text-foreground/90">
              {siteConfig.brand.monogram}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-lg tracking-[0.2em] uppercase font-light text-foreground/95">
              {siteConfig.brand.name}
            </span>
            <span className="text-[9px] font-mono tracking-widest text-accent uppercase">
              {siteConfig.brand.subtitle}
            </span>
          </div>
        </a>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-[0.2em] text-foreground/70">
          {siteConfig.navigation.links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1px] after:bg-accent hover:after:w-full after:transition-all"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-4">
          {siteConfig.features.enableAmbientAudio && (
            <button
              onClick={toggleAmbientSound}
              aria-label="Toggle ambient atmosphere audio"
              className="relative p-2.5 rounded-full border border-foreground/10 hover:border-accent/50 bg-foreground/5 hover:bg-accent/10 text-foreground/80 transition-all flex items-center justify-center text-xs"
              title={soundActive ? "Mute ambient audio" : "Play subtle ambient soundscape"}
            >
              {soundActive ? (
                <Volume2 className="w-4 h-4 text-accent animate-pulse" />
              ) : (
                <VolumeX className="w-4 h-4 text-foreground/50" />
              )}
            </button>
          )}

          <a
            href={siteConfig.navigation.cta.href}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-accent/40 bg-accent/10 hover:bg-accent hover:text-background text-xs font-mono uppercase tracking-[0.2em] text-accent font-medium transition-all duration-300 shadow-[0_0_15px_rgb(var(--color-accent)/0.15)] hover:shadow-[0_0_25px_rgb(var(--color-accent)/0.5)]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{siteConfig.navigation.cta.label}</span>
          </a>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-foreground/80 hover:text-foreground focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-background/95 backdrop-blur-xl border-b border-foreground/10 px-6 py-8 flex flex-col gap-6 text-sm font-mono uppercase tracking-widest text-foreground/80">
          {siteConfig.navigation.links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`hover:text-accent transition-colors ${
                item.accent ? "text-accent" : ""
              }`}
            >
              {item.mobileLabel}
            </a>
          ))}
        </div>
      )}
    </header>
  );
};
