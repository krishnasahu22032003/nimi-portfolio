import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Nimi Desai for projects, collaborations or just a chat.",
  alternates: { canonical: "/contact" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
