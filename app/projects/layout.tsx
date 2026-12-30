import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Projects", template: "%s | Nimi Desai" },
  description: "Selected furniture, object and experience design projects by Nimi Desai.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
