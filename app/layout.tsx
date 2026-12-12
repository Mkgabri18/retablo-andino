import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/config/site";
import { DevSetupWizard } from "@/components/DevSetupWizard";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: siteConfig.seo.title,
  description: siteConfig.seo.description,
  keywords: [...siteConfig.seo.keywords],
  authors: [{ name: siteConfig.seo.author }],
  openGraph: {
    title: siteConfig.seo.openGraph.title,
    description: siteConfig.seo.openGraph.description,
    type: "website",
    locale: siteConfig.seo.openGraph.locale,
  },
};

export const viewport: Viewport = {
  themeColor: siteConfig.theme.themeColor,
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={siteConfig.seo.lang} className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={siteConfig.theme.googleFontsUrl} rel="stylesheet" />
      </head>
      <body className="bg-background text-foreground/90 antialiased selection:bg-accent/30 selection:text-foreground font-sans">
        {children}
        {process.env.NODE_ENV === "development" && <DevSetupWizard />}
      </body>
    </html>
  );
}
