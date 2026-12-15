import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Crunch Lab — Lay's Crunch Experience",
    short_name: "Crunch Lab",
    description: "Explore flavors, design a bag and play the Crunch Lab.",
    start_url: "/?source=installed-app",
    scope: "/",
    display: "standalone",
    background_color: "#f6f0e4",
    theme_color: "#c8102e",
    orientation: "any",
    categories: ["entertainment", "food"],
    icons: [
      { src: "/crunch-lab-app-icon-192.jpg", sizes: "192x192", type: "image/jpeg", purpose: "any" },
      { src: "/crunch-lab-app-icon-512.jpg", sizes: "512x512", type: "image/jpeg", purpose: "any" },
      { src: "/crunch-lab-app-icon-512.jpg", sizes: "512x512", type: "image/jpeg", purpose: "maskable" },
    ],
  };
}
