import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "About Nimi Desai, an industrial designer specialising in furniture design, working across furniture, objects and experiences.",
  alternates: { canonical: "/about" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
