import type { MetadataRoute } from "next";
import { appEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  // Hors production (préversions), aucune indexation.
  if (appEnv() !== "production") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/webinaire/*/confirmation"] }] };
}
