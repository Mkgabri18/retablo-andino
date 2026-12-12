"use client";

import React, { useState } from "react";
import { siteConfig } from "@/config/site";
import { ArrowUpRight, Check, Award, Mail, Phone, MapPin } from "./Icons";

export const Footer: React.FC = () => {
  const { footer, brand, features } = siteConfig;
  const [emailSubmitted, setEmailSubmitted] = useState(false);
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setEmailSubmitted(true);
      setTimeout(() => setEmailSubmitted(false), 4000);
      setEmail("");
    }
  };

  return (
    <footer
      id={footer.sectionId}
      className="relative w-full bg-background text-foreground pt-24 pb-16 px-6 md:px-16 border-t border-foreground/5 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        {/* Top CTA & Newsletter Card */}
        <div className="glass-panel p-8 md:p-16 rounded-3xl border border-accent/20 mb-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-accent/10 blur-[90px] pointer-events-none" />

          <div
            className={`grid grid-cols-1 ${
              features.enableNewsletter ? "lg:grid-cols-2" : ""
            } gap-12 items-center`}
          >
            <div>
              <span className="text-xs font-mono uppercase tracking-[0.3em] text-accent mb-3 block">
                {footer.eyebrow}
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-light text-foreground/95 leading-tight mb-6">
                {footer.headline}
              </h2>
              <p className="text-sm text-foreground/70 font-light leading-relaxed mb-6">
                {footer.description}
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href={footer.primaryCta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-accent text-background hover:bg-accent-light font-mono text-xs uppercase tracking-widest font-semibold transition-all shadow-[0_0_20px_rgb(var(--color-accent)/0.4)]"
                >
                  <span>{footer.primaryCta.label}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {features.enableNewsletter && (
              <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-foreground/10">
                <h3 className="font-serif text-lg font-light text-foreground/90 mb-2">
                  {footer.newsletter.title}
                </h3>
                <p className="text-xs text-foreground/60 font-light mb-4">
                  {footer.newsletter.description}
                </p>
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={footer.newsletter.placeholder}
                      required
                      className="w-full px-4 py-3 rounded-xl bg-foreground/5 border border-foreground/10 focus:border-accent focus:outline-none text-xs text-foreground placeholder-foreground/30 font-mono transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl border border-accent/40 bg-accent/10 hover:bg-accent hover:text-background text-xs font-mono uppercase tracking-widest text-accent font-medium transition-all flex items-center justify-center gap-2"
                  >
                    {emailSubmitted ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>{footer.newsletter.subscribedLabel}</span>
                      </>
                    ) : (
                      <span>{footer.newsletter.buttonLabel}</span>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Practical Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-16 border-b border-foreground/5 text-xs">
          <div>
            <div className="font-serif text-xl tracking-widest uppercase font-light text-foreground/95 mb-4">
              {brand.name}
            </div>
            <p className="text-foreground/60 font-light leading-relaxed mb-4">
              {footer.aboutDescription}
            </p>
            <div className="flex items-center gap-2 text-accent font-mono">
              <Award className="w-4 h-4" />
              <span>{footer.aboutBadge}</span>
            </div>
          </div>

          <div>
            <span className="font-mono text-[10px] tracking-widest uppercase text-foreground/40 block mb-4">
              {footer.location.heading}
            </span>
            <p className="text-foreground/80 font-light leading-relaxed mb-2 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <span>
                {footer.location.line1}
                <br />
                {footer.location.line2}
              </span>
            </p>
            <span className="font-mono text-[10px] text-foreground/40 block">
              {footer.location.coordinates}
            </span>
          </div>

          <div>
            <span className="font-mono text-[10px] tracking-widest uppercase text-foreground/40 block mb-4">
              {footer.hours.heading}
            </span>
            {footer.hours.slots.map((slot, idx) => (
              <p
                key={slot.label}
                className={`text-foreground/80 font-light leading-relaxed ${
                  idx < footer.hours.slots.length - 1 ? "mb-2" : ""
                }`}
              >
                <strong className="text-foreground/95">{slot.label}</strong> {slot.schedule}
                <br />
                {slot.time}
              </p>
            ))}
          </div>

          <div>
            <span className="font-mono text-[10px] tracking-widest uppercase text-foreground/40 block mb-4">
              {footer.communications.heading}
            </span>
            <p className="text-foreground/80 font-light leading-relaxed mb-2 flex items-center gap-2">
              <Mail className="w-4 h-4 text-accent" />
              <span>{footer.communications.email}</span>
            </p>
            <p className="text-foreground/80 font-light leading-relaxed flex items-center gap-2">
              <Phone className="w-4 h-4 text-accent" />
              <span>{footer.communications.phone}</span>
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono text-foreground/40 uppercase tracking-widest">
          <div>
            © {new Date().getFullYear()} {brand.copyrightHolder}. ALL RIGHTS RESERVED.
          </div>
          <div className="flex items-center gap-6">
            {footer.secondaryLinks.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
