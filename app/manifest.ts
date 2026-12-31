import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nimi Desai",
    short_name: "Nimi Desai",
    description: "Design portfolio of Nimi Desai, industrial designer.",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
 icons: [
  { src: "/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
  { src: "/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
],
  };
}
