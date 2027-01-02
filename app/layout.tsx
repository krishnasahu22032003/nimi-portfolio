import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Header from "@/components/Header";
import "./globals.css";
import "./mobile-pages.css";

const familjen = localFont({
  src: [
    {
      path: "../public/fonts/FamiljenGrotesk-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/FamiljenGrotesk-Medium.ttf",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-familjen",
  display: "swap",
});

/* ---------- SEO ---------- */
const SITE_URL = "https://www.nimidesai.com";
const SITE_NAME = "Nimi Desai";
const TITLE = "Nimi Desai | Industrial Designer";
const DESCRIPTION =
  "Nimi Desai is an industrial designer exploring furniture, objects and experiences through curiosity, storytelling and playful interactions. Explore her design portfolio and selected projects.";
/* paste ONLY the code from Google Search Console's "HTML tag" option, then redeploy */
const GOOGLE_VERIFICATION = "eZ8-4AX5mvPdow8LqxbafcDYPlhegPdBJXWyjmjONrE";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
  ...(GOOGLE_VERIFICATION ? { verification: { google: GOOGLE_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

/* tells Google the site's name and who it is about */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: "nimidesai.com",
      description: DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      jobTitle: "Industrial Designer",
      sameAs: ["https://www.linkedin.com/in/nimidesai/", "https://www.instagram.com/nimi.desaii"],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${familjen.variable} m-0 bg-white text-[#555252] antialiased`}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}