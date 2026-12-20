import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE, contact } from "@/lib/data";

const description =
  "Bishal (@27_bishal) — AI researcher, content creator and motion designer. 6.1M impressions in 90 days, 62.2K bookmarks, 1.5K verified followers. Motion graphics and launches for AI products.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Bishal27 — I catch what others miss.", template: "%s — Bishal27" },
  description,
  alternates: { canonical: "/" },
  icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    url: SITE,
    siteName: "Bishal27",
    title: "Bishal27 — I catch what others miss.",
    description: "6.1M impressions in 90 days. 1.5K verified followers. Dive in.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Bishal fishing a cursor out of the water." }],
  },
  twitter: {
    card: "summary_large_image",
    site: contact.x.handle,
    creator: contact.x.handle,
    title: "Bishal27 — I catch what others miss.",
    description: "6.1M impressions in 90 days. 1.5K verified followers. Dive in.",
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ece7dc" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1017" },
  ],
};

/* Runs before first paint: the saved theme choice (light / system / dark), so nobody sees a flash. */
const themeScript = `(function(d){d.classList.add("js");var p="light";try{p=localStorage.getItem("b-theme")||"light"}catch(e){}d.dataset.pref=p;d.dataset.theme=p=="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p})(document.documentElement);`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Bishal",
  alternateName: "Bishal27",
  url: SITE,
  jobTitle: "AI Researcher, Content Creator & Motion Designer",
  sameAs: [contact.x.url, contact.telegram.url],
  email: `mailto:${contact.email}`,
  image: `${SITE}/pfp.png`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className="flat" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
