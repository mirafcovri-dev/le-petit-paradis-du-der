import type { Metadata, Viewport } from "next";
import { Alegreya, Figtree } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { SITE } from "@/config/site";
import { env } from "@/lib/env";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
const alegreya = Alegreya({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-alegreya", display: "swap" });

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(env.appUrl),
    title: { default: SITE.title, template: `%s | ${SITE.name}` },
    description: SITE.description,
    applicationName: SITE.name,
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: SITE.name,
      images: [{ url: "/images/site/partage.jpg", width: 1200, height: 630, alt: "Le mobil-home et sa terrasse en bois au milieu des arbres, à Larzicourt, au Lac du Der" }],
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#fcf8f0", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Rendu à la demande : indispensable pour que la CSP attribue un nonce à chaque page.
  await headers();
  return (
    <html lang="fr" className={`${figtree.variable} ${alegreya.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
