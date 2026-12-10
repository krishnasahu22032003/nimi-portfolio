import type { Metadata } from "next";
import AboutPage from "../../components/AboutPage";

export const metadata: Metadata = { title: "About — Nimi" };

export default function Page() {
  return <AboutPage />;
}