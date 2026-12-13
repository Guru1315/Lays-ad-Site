import type { Metadata } from "next";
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
