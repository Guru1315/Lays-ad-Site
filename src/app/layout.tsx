import type { Metadata, Viewport } from "next";
import { Archivo, Inter, JetBrains_Mono, Pacifico } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

const pacifico = Pacifico({
  variable: "--font-pacifico",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Crunch Lab — Lay's Crunch Experience (fan concept)",
  description:
    "A scroll-driven 3D flavor showcase: cinematic preloader, 3D bag carousel, story chapters, flavor wall, Build-a-Box and The Rack. Fan concept, not affiliated with Lay's.",
  applicationName: "Crunch Lab",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Crunch Lab",
  },
  icons: {
    icon: [
      { url: "/crunch-lab-app-icon-192.jpg", sizes: "192x192", type: "image/jpeg" },
      { url: "/crunch-lab-app-icon-512.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
    apple: [{ url: "/crunch-lab-app-icon-192.jpg", sizes: "192x192", type: "image/jpeg" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#c8102e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${inter.variable} ${jetbrains.variable} ${pacifico.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
