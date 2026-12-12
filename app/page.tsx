import React from "react";
import { siteConfig } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ScrollCanvas } from "@/components/ScrollCanvas";
import { HighlightsGrid } from "@/components/HighlightsGrid";
import { ShowcaseSection } from "@/components/ShowcaseSection";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <main className="relative min-h-screen bg-background text-foreground">
      <Navbar />
      {siteConfig.features.showStandaloneHero && <Hero />}
      <ScrollCanvas />
      <HighlightsGrid />
      <ShowcaseSection />
      <Footer />
    </main>
  );
}
