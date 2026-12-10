import type { Metadata } from "next";
import ContactPage from "../../components/ContactPage";

export const metadata: Metadata = { title: "Contact — Nimi" };

export default function Page() {
  return <ContactPage />;
}