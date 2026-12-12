import type { IconName } from "@/components/Icons";

export interface NavItem {
  label: string;
  mobileLabel: string;
  href: string;
  accent?: boolean;
}

export interface ScrollChapter {
  range: [number, number];
  badge: string;
  tagline: string;
  headline: string;
  subtext: string;
  description: string;
  metric: string;
  highlight: string;
  icon: IconName;
}

export interface HighlightItem {
  metric: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  icon: IconName;
}

export interface ShowcaseCard {
  badge: string;
  meta: string;
  title: string;
  description: string;
  footerLeft: string;
  footerRight: string;
}

export interface StatItem {
  value: string;
  label: string;
}

export const siteConfig = {
  brand: {
    name: "retablo andino",
    spacedName: "R E T A B L O   A N D I N O",
    monogram: "R",
    subtitle: "City, Country • Edition",
    tagline: "Interactive Scrollytelling Studio",
    copyrightHolder: "retablo andino",
  },

  seo: {
    lang: "en",
    title: "retablo andino | Interactive Scrollytelling Experience",
    description:
      "A white-label, scroll-driven visual experience built with Next.js static export, HTML5 Canvas, and Framer Motion.",
    keywords: [
      "Scrollytelling",
      "Interactive Experience",
      "Next.js Static Export",
      "GitHub Pages",
      "Visual Narrative",
    ],
    author: "retablo andino",
    openGraph: {
      title: "retablo andino | Interactive Scrollytelling",
      description:
        "Explore a high-performance 60fps scroll-linked canvas sequence and modular editorial sections.",
      locale: "en_US",
    },
  },

  theme: {
    themeColor: "#e6dcc8",
    canvasBackground: "#e6dcc8",
    googleFontsUrl:
      "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap",
  },

  features: {
    showStandaloneHero: false,
    enableAmbientAudio: true,
    enableDebugHud: process.env.NEXT_PUBLIC_DEBUG_SCROLL === "true",
    enableNewsletter: true,
  },

  navigation: {
    homeHref: "#journey",
    links: [
      {
        label: "Overview",
        mobileLabel: "01. Overview (Scroll Experience)",
        href: "#journey",
      },
      {
        label: "Highlights",
        mobileLabel: "02. Highlights & Philosophy",
        href: "#highlights",
      },
      {
        label: "Showcase",
        mobileLabel: "03. Showcase & Details",
        href: "#showcase",
      },
      {
        label: "Contact",
        mobileLabel: "04. Contact & Inquiries",
        href: "#contact",
        accent: true,
      },
    ] as NavItem[],
    cta: {
      label: "Get Started",
      href: "#contact",
    },
  },

  hero: {
    badge: "FEATURED INTERACTIVE EXPERIENCE",
    secondaryBadge: "SCROLL-DRIVEN EDITION",
    eyebrow: "CITY, COUNTRY • VISUAL STORY",
    headline: "retablo andino",
    description:
      "Replace this placeholder copy with your brand narrative. This standalone hero section can be toggled on or off in config/site.ts.",
    primaryCta: {
      label: "Begin Visual Journey",
      href: "#journey",
    },
    secondaryCta: {
      label: "Explore Highlights",
      href: "#highlights",
    },
    locationLabel: "123 MAIN STREET, CITY — COUNTRY",
    scrollPrompt: "SCROLL DOWN TO START THE SEQUENCE",
    coordinates: "00°00'00.0\"N 00°00'00.0\"E",
  },

  preloader: {
    topLeft: "STUDIO EDITION",
    topCenter: "CITY, COUNTRY • 00°00'00.0\"N 00°00'00.0\"E",
    topRight: "INTERACTIVE EXPERIENCE",
    eyebrow: "The Scrollytelling Experience",
    quote: "A placeholder quote that sets the tone while your visual sequence prepares.",
    progressLabel: "LOADING FRAMES",
    footerLeft: "OFF-MAIN-THREAD IMAGE PIPELINE",
    footerRight: "60 FPS SCROLL-LINKED ENGINE",
  },

  scrollCanvas: {
    sectionId: "journey",
    totalFrames: 300,
    readyThreshold: 12,
    concurrentDownloadLimit: 8,
    frameDirectory: "/frames",
    framePrefix: "retablo_andino_",
    frameExtension: "webp",
    framePadLength: 4,
    scrollHeightVh: 500,
    topHudTitle: "VISUAL EXPERIENCE",
    topHudSubtitle: "INTERACTIVE SEQUENCE ENGINE",
    metricLabel: "ACTIVE STAGE",
    overlayHero: {
      badge: "WHITE-LABEL TEMPLATE • SCROLL ENGINE",
      headline: "retablo andino",
      description:
        "An immersive scroll-driven canvas sequence ready to be customized with your own video frames, palette, and story.",
      scrollCtaDesktop: "SCROLL DOWN TO EXPLORE THE SEQUENCE",
      scrollCtaMobile: "SCROLL TO EXPLORE",
    },
    bottomScrollHint: "SCROLL TO ADVANCE SEQUENCE",
    elementsLabel: "KEY DETAILS:",
    chapters: [
      {
        range: [0.0, 0.22],
        badge: "STAGE 01 • OPENING",
        tagline: "CHAPTER ONE",
        headline: "Opening Frame & Visual Introduction",
        subtext: "Setting the Scene",
        description:
          "Introduce your product, space, or story as the user begins scrolling through the canvas sequence.",
        metric: "Stage 01 • Opening",
        highlight: "Detail A • Detail B • Detail C",
        icon: "compass",
      },
      {
        range: [0.25, 0.48],
        badge: "STAGE 02 • STRUCTURE",
        tagline: "CHAPTER TWO",
        headline: "Spatial Depth & Key Craftsmanship",
        subtext: "Form Meets Function",
        description:
          "Highlight the core architecture, materials, or value proposition synchronized with mid-sequence frames.",
        metric: "Stage 02 • Structure",
        highlight: "Materiality • Precision • Balance",
        icon: "eye",
      },
      {
        range: [0.52, 0.74],
        badge: "STAGE 03 • PERSPECTIVE",
        tagline: "CHAPTER THREE",
        headline: "Dynamic Transition & Closer Detail",
        subtext: "Interactive Storytelling",
        description:
          "Guide visitors through the defining moment of the visual narrative with smooth 60fps interpolation.",
        metric: "Stage 03 • Perspective",
        highlight: "Motion • Clarity • Depth",
        icon: "layers",
      },
      {
        range: [0.78, 1.0],
        badge: "STAGE 04 • FINALE",
        tagline: "CHAPTER FOUR",
        headline: "Culmination & Call to Action",
        subtext: "Ready for Next Steps",
        description:
          "Conclude the visual journey and transition smoothly into your editorial sections and conversion block.",
        metric: "Stage 04 • Finale",
        highlight: "Experience • Impact • Action",
        icon: "users",
      },
    ] as ScrollChapter[],
  },

  highlights: {
    sectionId: "highlights",
    eyebrow: "02 • HIGHLIGHTS & PILLARS",
    title: "Core Pillars",
    description:
      "Use this four-column grid to present the core pillars, features, or chapters behind your brand or product.",
    tagsLabel: "KEY ATTRIBUTES:",
    items: [
      {
        metric: "01",
        title: "First Pillar",
        subtitle: "Category Label",
        description:
          "Short editorial description explaining the first key differentiator or dimension of your offering.",
        tags: ["Attribute A", "Attribute B", "Attribute C"],
        icon: "waves",
      },
      {
        metric: "02",
        title: "Second Pillar",
        subtitle: "Category Label",
        description:
          "Short editorial description explaining the second key differentiator or dimension of your offering.",
        tags: ["Attribute D", "Attribute E", "Attribute F"],
        icon: "compass",
      },
      {
        metric: "03",
        title: "Third Pillar",
        subtitle: "Category Label",
        description:
          "Short editorial description explaining the third key differentiator or dimension of your offering.",
        tags: ["Attribute G", "Attribute H", "Attribute I"],
        icon: "trees",
      },
      {
        metric: "04",
        title: "Fourth Pillar",
        subtitle: "Category Label",
        description:
          "Short editorial description explaining the fourth key differentiator or dimension of your offering.",
        tags: ["Attribute J", "Attribute K", "Attribute L"],
        icon: "mountain",
      },
    ] as HighlightItem[],
    quoteBanner: {
      eyebrow: "FOUNDER OR STUDIO STATEMENT",
      quote:
        "Replace this editorial quote with a memorable manifesto, customer testimonial, or guiding principle.",
      attribution: "STUDIO NAME • CITY & COUNTRY",
    },
  },

  showcase: {
    sectionId: "showcase",
    eyebrow: "03 • SHOWCASE & OVERVIEW",
    title: "Crafted for Clarity & Performance",
    paragraphs: [
      "Present a deeper story about your space, product, or methodology in this two-column layout. Keep paragraphs concise so the typography breathes.",
      "Pair the narrative with key metrics below and featured offerings on the right to guide visitors toward your main conversion goal.",
    ],
    stats: [
      { value: "60fps", label: "SMOOTH PLAYBACK" },
      { value: "100%", label: "STATIC EXPORT" },
      { value: "1 File", label: "BRAND CONFIG" },
    ] as StatItem[],
    cards: [
      {
        badge: "FEATURED OPTION",
        meta: "TIER 01",
        title: "Primary Offering Title",
        description:
          "Describe your flagship experience, package, or product edition with clear benefits and expectations.",
        footerLeft: "DETAIL: STANDARD",
        footerRight: "AVAILABLE NOW",
      },
      {
        badge: "SPECIAL EDITION",
        meta: "TIER 02",
        title: "Secondary Offering Title",
        description:
          "Describe a complementary offering, bespoke service, or curated alternative tailored for specific audiences.",
        footerLeft: "DETAIL: BESPOKE",
        footerRight: "BY INQUIRY",
      },
    ] as ShowcaseCard[],
  },

  footer: {
    sectionId: "contact",
    eyebrow: "04 • CONTACT & INQUIRIES",
    headline: "Start Your Next Experience",
    description:
      "Invite visitors to book, inquire, or explore your official platform. Replace the button URL and contact details in config/site.ts.",
    primaryCta: {
      label: "Visit Official Platform",
      href: "https://example.com",
    },
    newsletter: {
      title: "Priority Updates",
      description:
        "Receive early updates when new releases, openings, or seasonal editions become available.",
      placeholder: "Enter your email address",
      buttonLabel: "Subscribe",
      subscribedLabel: "Subscribed",
    },
    aboutDescription:
      "Short brand summary for the footer column. Mention accreditations, partnerships, or mission in one or two sentences.",
    aboutBadge: "OFFICIAL EDITION",
    location: {
      heading: "LOCATION",
      line1: "123 Main Street,",
      line2: "00000 City, Country",
      coordinates: "00°00'00.0\"N 00°00'00.0\"E",
    },
    hours: {
      heading: "HOURS",
      slots: [
        { label: "Weekdays:", schedule: "Monday – Friday", time: "09:00 to 18:00" },
        { label: "Weekends:", schedule: "Saturday", time: "10:00 to 14:00" },
      ],
    },
    communications: {
      heading: "COMMUNICATIONS",
      email: "hello@example.com",
      phone: "+00 000 000 0000",
    },
    secondaryLinks: ["ABOUT", "PRIVACY", "TERMS"],
  },
} as const;
