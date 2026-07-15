import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Display — industrial-editorial grotesque with stamped, slightly irregular
// letterforms; reads like equipment signage on a dispatch panel, not the
// default SaaS Space Grotesk.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

// Body — a warmer humanist grotesque, deliberately not Inter.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

// Mono — kept on purpose: the ticket and console readouts should read like
// telex / teletype output, the analog ancestor of what Vox does.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Vox — every voicemail becomes a ticket",
  description:
    "Vox transcribes, classifies, and prioritizes your business voicemails automatically, then confirms back to the caller with a generated voice callback.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${hanken.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
