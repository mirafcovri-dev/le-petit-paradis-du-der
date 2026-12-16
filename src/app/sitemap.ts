import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/reservation", "/galerie", "/lac-du-der", "/mentions-legales", "/confidentialite", "/conditions"].map((path) => ({ url: `${env.appUrl}${path || "/"}` }));
}
