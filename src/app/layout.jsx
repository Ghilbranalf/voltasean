import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap"
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap"
});

export const metadata = {
  title: "VoltASEAN | Dashboard Transisi Energi & Bauran Kelistrikan ASEAN (2015-2024)",
  description:
    "Dashboard visualisasi data interaktif Transisi Energi dan Bauran Kelistrikan 10 Negara ASEAN (2015-2024) berbasis React, Next.js, dan Chart.js menggunakan data terbuka Our World in Data (Ember & Energy Institute)."
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
