import type { MetadataRoute } from "next";
import { PROJECT_SLUGS } from "@/data/projects";

const SITE_URL = "https://www.nimidesai.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/projects", "/about", "/contact", ...PROJECT_SLUGS.map((s) => `/projects/${s}`)];
  return paths.map((p) => ({ url: `${SITE_URL}${p}` }));
}
